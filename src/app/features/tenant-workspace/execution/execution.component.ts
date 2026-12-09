import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import {
  structureDescendantIds,
  structureLabel,
  structureOrdered,
  structurePath,
} from '../projects/project-structure';
import { downloadCsv } from '../indicators/indicator-csv';
import { ExecutionGanttComponent } from './execution-gantt.component';
import { ExecutionStore } from './execution.store';
import { FINANCE_REPOSITORY } from '../finance/finance.repository';
import {
  ACTIVITY_STATUSES,
  MILESTONE_KINDS,
  VALIDATION_STATES,
  type ActivityStatus,
  type ExecutionActivity,
  type MilestoneKind,
} from './execution.model';
const text = (max: number, mandatory = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
@Component({
  selector: 'binov-execution',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzPaginationModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
    ExecutionGanttComponent,
  ],
  templateUrl: './execution.component.html',
  styleUrls: ['./execution.scss', './execution-editor.scss'],
})
export class ExecutionComponent {
  readonly store = inject(ExecutionStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly finance = inject(FINANCE_REPOSITORY, { optional: true });
  /** Dépenses non rejetées enregistrées dans Budget et finances ; vide sans droit ou sans projet. */
  private readonly booked = computed(() => {
    this.store.key();
    try {
      return this.finance?.read().expenses.filter((item) => item.status !== 'rejected') ?? [];
    } catch {
      return [];
    }
  });
  recorded(item: ExecutionActivity): { total: number; validated: number; pending: number } | null {
    const own = this.booked().filter(
      (expense) => expense.activityId === item.id && expense.currency === item.currency,
    );
    if (!own.length) return null;
    const validated = own
      .filter((expense) => expense.status === 'validated')
      .reduce((total, expense) => total + expense.amount, 0);
    const pending = own
      .filter((expense) => expense.status === 'recorded')
      .reduce((total, expense) => total + expense.amount, 0);
    return { total: validated + pending, validated, pending };
  }
  readonly statuses = ACTIVITY_STATUSES;
  readonly milestoneKinds = Object.entries(MILESTONE_KINDS);
  readonly milestoneForm = new FormGroup({
    kind: new FormControl<MilestoneKind>('deliverable', { nonNullable: true }),
    title: text(160, true),
    dueDate: text(10, true),
  });
  readonly validationStates = VALIDATION_STATES;
  readonly validationComment = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(1000)],
  });
  readonly statusOptions = Object.entries(ACTIVITY_STATUSES);
  readonly view = signal<'activities' | 'deadlines' | 'gantt'>('activities');
  readonly mode = signal<'list' | 'detail' | 'plan' | 'tracking'>('list');
  readonly selectedId = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly status = new FormControl('', { nonNullable: true });
  readonly structureFilter = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly filter = toSignal(this.status.valueChanges, { initialValue: '' });
  private readonly structureTerm = toSignal(this.structureFilter.valueChanges, {
    initialValue: '',
  });
  readonly structure = computed(() => this.store.context.activeProject()?.structure ?? []);
  readonly structureOptions = computed(() =>
    structureOrdered(this.structure()).map(({ node, depth }) => ({
      id: node.id,
      label: `${'\u00A0\u00A0\u00A0'.repeat(depth)}${node.code} · ${node.title}`,
    })),
  );
  readonly selected = computed(
    () => this.store.activities().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly filtered = computed(() => {
    const scope = this.structureTerm()
      ? new Set(structureDescendantIds(this.structure(), this.structureTerm()))
      : null;
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('fr')
        .trim();
    return this.store
      .activities()
      .filter(
        (item) =>
          normalize(`${item.code} ${item.name} ${this.person(item.responsibleId)}`).includes(
            normalize(this.term()),
          ) &&
          (!scope || (!!item.structureId && scope.has(item.structureId))) &&
          (!this.filter() ||
            (this.filter() === 'late' ? this.isLate(item) : item.status === this.filter())),
      )
      .sort((a, b) => a.endDate.localeCompare(b.endDate));
  });
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / 12))),
  );
  readonly rows = computed(() =>
    this.filtered().slice((this.shownPage() - 1) * 12, this.shownPage() * 12),
  );
  readonly completed = computed(
    () => this.store.activities().filter((item) => item.status === 'completed').length,
  );
  readonly late = computed(
    () => this.store.activities().filter((item) => this.isLate(item)).length,
  );
  readonly finances = computed(() => {
    const totals = new Map<string, { currency: string; budget: number; spent: number }>();
    for (const item of this.store.activities()) {
      const total = totals.get(item.currency) ?? { currency: item.currency, budget: 0, spent: 0 };
      total.budget += item.budget;
      total.spent += item.spent;
      totals.set(item.currency, total);
    }
    return [...totals.values()];
  });
  readonly planForm = new FormGroup({
    code: text(30, true),
    name: text(180, true),
    description: text(3000),
    responsibleId: text(100, true),
    startDate: text(10, true),
    endDate: text(10, true),
    budget: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0), Validators.max(1e15)],
    }),
    currency: new FormControl('XOF', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Z]{3}$/)],
    }),
    frameworkNodeId: text(100),
    structureId: text(100),
    reason: text(1000),
  });
  readonly trackingForm = new FormGroup({
    status: new FormControl<ActivityStatus>('planned', { nonNullable: true }),
    progress: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0), Validators.max(100)],
    }),
    spent: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0), Validators.max(1e15)],
    }),
    actualStart: text(10),
    actualEnd: text(10),
    correctiveAction: text(2000),
    notes: text(3000),
    evidenceUrl: text(1500),
  });
  private editorKey = '';
  private boundActivity: ExecutionActivity | null = null;
  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.search.reset();
        this.status.reset();
        this.structureFilter.reset();
        this.page.set(1);
        this.clearMessages();
      });
    });
  }
  readonly frameworkActivities = computed(() => {
    this.store.key();
    return this.store.frameworkActivities();
  });
  structureText(id: string | undefined): string {
    return structureLabel(this.structure(), id) || 'Non rattachée';
  }
  structureWay(id: string | undefined): string {
    const node = this.structure().find((item) => item.id === id);
    return node ? `${structurePath(this.structure(), id)} · ${node.title}` : 'Non rattachée';
  }
  structureCode(id: string | undefined): string {
    return this.structure().find((item) => item.id === id)?.code ?? '';
  }
  frameworkTitle(id: string): string {
    return this.frameworkActivities().find((item) => item.id === id)?.title ?? '';
  }
  readonly today = new Date().toISOString().slice(0, 10);
  milestoneLabel(kind: MilestoneKind): string {
    return MILESTONE_KINDS[kind];
  }
  person(id: string): string {
    return (
      this.store.projects.admin.executionPeople().find((person) => person.id === id)?.name ??
      'Non renseigné'
    );
  }
  people() {
    return this.store.projects.admin
      .executionPeople()
      .filter(
        (person) =>
          person.status === 'active' || person.id === this.planForm.controls.responsibleId.value,
      );
  }
  isLate(item: ExecutionActivity): boolean {
    return item.status !== 'completed' && item.endDate < new Date().toISOString().slice(0, 10);
  }
  hasUnsavedChanges(): boolean {
    return (
      this.planForm.dirty ||
      this.trackingForm.dirty ||
      this.milestoneForm.dirty ||
      this.validationComment.dirty
    );
  }
  private confirmDiscard(): boolean {
    return (
      !this.hasUnsavedChanges() ||
      globalThis.confirm('Quitter cette saisie sans enregistrer les modifications ?')
    );
  }
  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }
  private reset(): void {
    this.mode.set('list');
    this.selectedId.set('');
    this.boundActivity = null;
    this.planForm.reset({ budget: 0, currency: 'XOF' });
    this.trackingForm.reset({ status: 'planned', progress: 0, spent: 0 });
    this.validationComment.reset('');
    this.milestoneForm.reset({ kind: 'deliverable' });
  }
  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.store.context.selectProject(select.value))
      select.value = this.store.context.activeProject()?.id ?? '';
  }
  back(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
  }
  detail(item: ExecutionActivity): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.selectedId.set(item.id);
    this.mode.set('detail');
    this.clearMessages();
  }
  editPlan(item?: ExecutionActivity): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.boundActivity = item ?? null;
    this.selectedId.set(item?.id ?? '');
    this.editorKey = this.store.key();
    if (item) this.planForm.reset({ ...item, reason: '' });
    else {
      let count = 1;
      while (
        this.store
          .activities()
          .some((item) => item.code === `ACT-${String(count).padStart(3, '0')}`)
      )
        count++;
      const project = this.store.context.activeProject();
      const full = this.store.projects.projects().find((item) => item.id === project?.id);
      this.planForm.reset({
        code: `ACT-${String(count).padStart(3, '0')}`,
        responsibleId: this.store.context.user()?.id ?? '',
        startDate: project?.startDate ?? '',
        endDate: project?.endDate ?? '',
        budget: 0,
        currency: full?.currency ?? 'XOF',
      });
    }
    this.planForm.markAsPristine();
    this.mode.set('plan');
  }
  editTracking(item: ExecutionActivity): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.boundActivity = item;
    this.editorKey = this.store.key();
    this.selectedId.set(item.id);
    this.trackingForm.reset(item);
    this.mode.set('tracking');
  }
  savePlan(): void {
    this.error.set('');
    this.planForm.markAllAsTouched();
    if (this.planForm.invalid) {
      this.error.set('Vérifiez l’intitulé, le responsable, la période et le budget.');
      return;
    }
    if (this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez le formulaire.');
      return;
    }
    if (
      this.structure().length &&
      !this.planForm.controls.structureId.value &&
      !this.boundActivity
    ) {
      this.error.set('Choisissez le rattachement budgétaire de l’activité.');
      return;
    }
    try {
      const { reason, ...input } = this.planForm.getRawValue();
      const result = this.store.savePlan(
        this.boundActivity?.id ?? null,
        this.boundActivity?.revision ?? 0,
        input,
        reason,
      );
      this.reset();
      this.selectedId.set(result.id);
      this.mode.set('detail');
      this.success.set('Le planning a été enregistré.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Enregistrement impossible.');
    }
  }
  saveTracking(): void {
    this.error.set('');
    this.trackingForm.markAllAsTouched();
    if (!this.boundActivity || this.trackingForm.invalid || this.editorKey !== this.store.key()) {
      this.error.set('Vérifiez les champs et le contexte de l’activité.');
      return;
    }
    try {
      const id = this.boundActivity.id;
      this.store.saveTracking(this.boundActivity, this.trackingForm.getRawValue());
      this.reset();
      this.selectedId.set(id);
      this.mode.set('detail');
      this.success.set('Le suivi a été mis à jour.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Mise à jour impossible.');
    }
  }
  validate(decision: 'validated' | 'rejected'): void {
    const item = this.selected();
    this.clearMessages();
    if (!item) return;
    try {
      this.store.validate(item, decision, this.validationComment.value);
      this.validationComment.reset('');
      this.success.set(
        decision === 'validated'
          ? 'La réalisation a été validée.'
          : 'La réalisation a été renvoyée pour correction.',
      );
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Validation impossible.');
    }
  }
  exportCsv(): void {
    this.clearMessages();
    if (!this.store.can('export')) {
      this.error.set('Vous ne disposez pas du droit d’exporter ces activités.');
      return;
    }
    const project = this.store.context.activeProject();
    const state = (item: ExecutionActivity) => this.statuses[item.status];
    downloadCsv(`activites-${project?.id ?? 'projet'}.csv`, [
      [
        'Code',
        'Activité',
        'Responsable',
        'Début initial',
        'Fin initiale',
        'Début prévu',
        'Fin prévue',
        'Début réel',
        'Fin réelle',
        'État',
        'Avancement déclaré (%)',
        'Rattachement',
        'Budget',
        'Dépenses déclarées',
        'Devise',
        'En retard',
        'Validation',
        'Validé par',
        'Actions correctives',
      ],
      ...this.filtered().map((item) => [
        item.code,
        item.name,
        this.person(item.responsibleId),
        item.initialStart,
        item.initialEnd,
        item.startDate,
        item.endDate,
        item.actualStart,
        item.actualEnd,
        state(item),
        String(item.progress),
        structurePath(this.structure(), item.structureId) || 'Non rattachée',
        String(item.budget),
        String(item.spent),
        item.currency,
        this.isLate(item) ? 'Oui' : 'Non',
        this.validationStates[item.validation.state],
        item.validation.by,
        item.correctiveAction,
      ]),
    ]);
  }
  addMilestone(): void {
    const item = this.selected();
    this.clearMessages();
    this.milestoneForm.markAllAsTouched();
    if (!item || this.milestoneForm.invalid) {
      this.error.set('Renseignez le type, l’intitulé et l’échéance.');
      return;
    }
    try {
      this.store.saveMilestones(item, [
        ...item.milestones,
        { id: '', doneDate: '', ...this.milestoneForm.getRawValue() },
      ]);
      this.milestoneForm.reset({ kind: 'deliverable' });
      this.success.set('Ajouté à l’activité.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Ajout impossible.');
    }
  }
  toggleMilestone(id: string): void {
    const item = this.selected();
    this.clearMessages();
    if (!item) return;
    const today = new Date().toISOString().slice(0, 10);
    try {
      this.store.saveMilestones(
        item,
        item.milestones.map((value) =>
          value.id === id ? { ...value, doneDate: value.doneDate ? '' : today } : value,
        ),
      );
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Mise à jour impossible.');
    }
  }
  removeMilestone(id: string): void {
    const item = this.selected();
    this.clearMessages();
    if (!item || !globalThis.confirm('Retirer cet élément ?')) return;
    try {
      this.store.saveMilestones(
        item,
        item.milestones.filter((value) => value.id !== id),
      );
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Suppression impossible.');
    }
  }
}
