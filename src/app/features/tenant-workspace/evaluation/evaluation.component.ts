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
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import {
  StatusBadgeComponent,
  type StatusTone,
} from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { downloadCsv } from '../indicators/indicator-csv';
import { EvaluationStore } from './evaluation.store';
import {
  CRITERIA,
  EVALUATION_STATUSES,
  EVALUATION_TRANSITIONS,
  EVALUATION_TYPES,
  PRIORITIES,
  RECOMMENDATION_STATUSES,
  isRecommendationLate,
  type EvaluationStatus,
  type EvaluationType,
  type Priority,
  type ProjectEvaluation,
  type Recommendation,
  type RecommendationStatus,
} from './evaluation.model';
const text = (max: number, mandatory = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
const normalize = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
@Component({
  selector: 'binov-evaluation',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzPaginationModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
  ],
  templateUrl: './evaluation.component.html',
  styleUrls: ['./evaluation.scss', './evaluation-detail.scss'],
})
export class EvaluationComponent {
  readonly store = inject(EvaluationStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly types = EVALUATION_TYPES;
  readonly statuses = EVALUATION_STATUSES;
  readonly priorities = PRIORITIES;
  readonly recStatuses = RECOMMENDATION_STATUSES;
  readonly typeOptions = Object.entries(EVALUATION_TYPES);
  readonly statusOptions = Object.entries(EVALUATION_STATUSES);
  readonly priorityOptions = Object.entries(PRIORITIES);
  readonly recStatusOptions = Object.entries(RECOMMENDATION_STATUSES);
  readonly criteria = Object.entries(CRITERIA);
  readonly mode = signal<'list' | 'detail' | 'form' | 'assess'>('list');
  readonly selectedId = signal('');
  readonly recEdit = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly status = new FormControl('', { nonNullable: true });
  readonly type = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly statusFilter = toSignal(this.status.valueChanges, { initialValue: '' });
  private readonly typeFilter = toSignal(this.type.valueChanges, { initialValue: '' });
  readonly selected = computed(
    () => this.store.evaluations().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly filtered = computed(() =>
    this.store
      .evaluations()
      .filter(
        (item) =>
          normalize(`${item.title} ${this.person(item.evaluatorId)}`).includes(
            normalize(this.term()),
          ) &&
          (!this.statusFilter() || item.status === this.statusFilter()) &&
          (!this.typeFilter() || item.type === this.typeFilter()),
      )
      .sort((a, b) => b.periodStart.localeCompare(a.periodStart)),
  );
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / 10))),
  );
  readonly rows = computed(() =>
    this.filtered().slice((this.shownPage() - 1) * 10, this.shownPage() * 10),
  );
  readonly lateCount = computed(() =>
    this.store
      .evaluations()
      .reduce(
        (sum, item) => sum + item.recommendations.filter((rec) => isRecommendationLate(rec)).length,
        0,
      ),
  );
  readonly planForm = new FormGroup({
    title: text(180, true),
    type: new FormControl<EvaluationType>('final', { nonNullable: true }),
    periodStart: text(10, true),
    periodEnd: text(10, true),
    evaluatorId: text(100, true),
    questions: text(8000),
    methodology: text(3000),
    reason: text(1000),
  });
  readonly assessForm = new FormGroup({
    relevance: text(3000),
    effectiveness: text(3000),
    efficiency: text(3000),
    sustainability: text(3000),
    impact: text(3000),
    conclusions: text(5000),
  });
  readonly recForm = new FormGroup({
    text: text(1000, true),
    priority: new FormControl<Priority>('medium', { nonNullable: true }),
    responsibleId: text(100, true),
    dueDate: text(10, true),
    status: new FormControl<RecommendationStatus>('todo', { nonNullable: true }),
    comment: text(1000),
  });
  readonly statusComment = text(1000);
  readonly today = new Date().toISOString().slice(0, 10);
  private editorKey = '';
  private bound: ProjectEvaluation | null = null;
  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.search.reset();
        this.status.reset();
        this.type.reset();
        this.page.set(1);
        this.clearMessages();
      });
    });
  }
  person(id: string): string {
    return this.store.people().find((person) => person.id === id)?.name ?? 'Non renseigné';
  }
  activePeople(current = '') {
    return this.store
      .people()
      .filter((person) => person.status === 'active' || person.id === current);
  }
  tone(status: EvaluationStatus): StatusTone {
    return status === 'closed'
      ? 'success'
      : status === 'report_delivered'
        ? 'info'
        : status === 'in_progress'
          ? 'warning'
          : 'neutral';
  }
  recTone(status: RecommendationStatus): StatusTone {
    return status === 'implemented'
      ? 'success'
      : status === 'in_progress'
        ? 'info'
        : status === 'abandoned'
          ? 'danger'
          : 'neutral';
  }
  isLate(item: Recommendation): boolean {
    return isRecommendationLate(item);
  }
  countOf(item: ProjectEvaluation, status: RecommendationStatus): number {
    return item.recommendations.filter((rec) => rec.status === status).length;
  }
  lateIn(item: ProjectEvaluation): number {
    return item.recommendations.filter((rec) => this.isLate(rec)).length;
  }
  counts(item: ProjectEvaluation) {
    return this.recStatusOptions.map(([key, label]) => ({
      key,
      label,
      count: item.recommendations.filter((rec) => rec.status === key).length,
    }));
  }
  finding(item: ProjectEvaluation, key: string): string {
    return item.findings[key as keyof typeof CRITERIA];
  }
  nextStatuses(item: ProjectEvaluation): readonly EvaluationStatus[] {
    return EVALUATION_TRANSITIONS[item.status].filter((next) =>
      this.store.can(next === 'closed' ? 'validate' : 'update'),
    );
  }
  hasUnsavedChanges(): boolean {
    return (
      this.planForm.dirty || this.assessForm.dirty || this.recForm.dirty || this.statusComment.dirty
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
  private fail(error: unknown, fallback: string): void {
    this.error.set(error instanceof Error ? error.message : fallback);
  }
  private reset(): void {
    this.mode.set('list');
    this.selectedId.set('');
    this.recEdit.set('');
    this.bound = null;
    this.planForm.reset({ type: 'final' });
    this.assessForm.reset();
    this.recForm.reset({ priority: 'medium', status: 'todo' });
    this.statusComment.reset('');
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
  detail(item: ProjectEvaluation): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.selectedId.set(item.id);
    this.mode.set('detail');
    this.clearMessages();
  }
  private backToDetail(id: string): void {
    this.reset();
    this.selectedId.set(id);
    this.mode.set('detail');
  }
  editPlan(item?: ProjectEvaluation): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.bound = item ?? null;
    this.selectedId.set(item?.id ?? '');
    this.editorKey = this.store.key();
    if (item) this.planForm.reset({ ...item, questions: item.questions.join('\n'), reason: '' });
    else {
      const project = this.store.context.activeProject();
      this.planForm.reset({
        type: 'final',
        periodStart: project?.startDate ?? '',
        periodEnd: project?.endDate ?? '',
        evaluatorId: this.store.context.user()?.id ?? '',
      });
    }
    this.planForm.markAsPristine();
    this.mode.set('form');
  }
  editAssessment(item: ProjectEvaluation): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.bound = item;
    this.selectedId.set(item.id);
    this.editorKey = this.store.key();
    this.assessForm.reset({ ...item.findings, conclusions: item.conclusions });
    this.mode.set('assess');
  }
  savePlan(): void {
    this.error.set('');
    this.planForm.markAllAsTouched();
    if (this.planForm.invalid) {
      this.error.set('Vérifiez le titre, la période et l’évaluateur.');
      return;
    }
    if (this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez le formulaire.');
      return;
    }
    try {
      const { reason, questions, ...rest } = this.planForm.getRawValue();
      const result = this.store.savePlan(
        this.bound?.id ?? null,
        this.bound?.revision ?? 0,
        { ...rest, questions: questions.split('\n') },
        reason,
      );
      this.backToDetail(result.id);
      this.success.set('L’évaluation a été enregistrée.');
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  saveAssessment(): void {
    this.error.set('');
    if (!this.bound || this.assessForm.invalid || this.editorKey !== this.store.key()) {
      this.error.set('Vérifiez les champs et le contexte de l’évaluation.');
      return;
    }
    try {
      const { conclusions, ...findings } = this.assessForm.getRawValue();
      const id = this.bound.id;
      this.store.saveAssessment(this.bound, { findings, conclusions });
      this.backToDetail(id);
      this.success.set('Les constats et conclusions ont été enregistrés.');
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  changeStatus(next: EvaluationStatus): void {
    const item = this.selected();
    this.clearMessages();
    if (!item) return;
    if (
      next === 'closed' &&
      !globalThis.confirm('Clôturer cette évaluation ? Son contenu ne sera plus modifiable.')
    )
      return;
    try {
      this.store.changeStatus(item, next, this.statusComment.value);
      this.statusComment.reset('');
      this.success.set(`Statut : ${EVALUATION_STATUSES[next]}.`);
    } catch (error: unknown) {
      this.fail(error, 'Changement de statut impossible.');
    }
  }
  editRecommendation(rec?: Recommendation): void {
    if (this.recForm.dirty && !this.confirmDiscard()) return;
    this.clearMessages();
    this.recForm.reset(
      rec
        ? { ...rec }
        : {
            priority: 'medium',
            status: 'todo',
            responsibleId: this.store.context.user()?.id ?? '',
          },
    );
    this.recEdit.set(rec?.id ?? 'new');
  }
  cancelRecommendation(): void {
    if (!this.confirmDiscard()) return;
    this.recForm.reset({ priority: 'medium', status: 'todo' });
    this.recEdit.set('');
  }
  saveRecommendation(): void {
    const item = this.selected();
    this.clearMessages();
    this.recForm.markAllAsTouched();
    if (!item || this.recForm.invalid) {
      this.error.set('Renseignez la recommandation, le responsable et l’échéance.');
      return;
    }
    try {
      this.store.saveRecommendation(item, {
        ...this.recForm.getRawValue(),
        id: this.recEdit() === 'new' ? '' : this.recEdit(),
      });
      this.recForm.reset({ priority: 'medium', status: 'todo' });
      this.recEdit.set('');
      this.success.set('La recommandation a été enregistrée.');
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  removeRecommendation(id: string): void {
    const item = this.selected();
    this.clearMessages();
    if (!item || !globalThis.confirm('Retirer cette recommandation ?')) return;
    try {
      this.store.removeRecommendation(item, id);
    } catch (error: unknown) {
      this.fail(error, 'Suppression impossible.');
    }
  }
  exportCsv(): void {
    this.clearMessages();
    if (!this.store.can('export')) {
      this.error.set('Vous ne disposez pas du droit d’exporter ces évaluations.');
      return;
    }
    downloadCsv(`evaluations-${this.store.context.activeProject()?.id ?? 'projet'}.csv`, [
      [
        'Titre',
        'Type',
        'Début',
        'Fin',
        'Évaluateur',
        'Statut',
        'Recommandations',
        'À faire',
        'En cours',
        'Mises en œuvre',
        'Abandonnées',
        'Échéance dépassée',
      ],
      ...this.filtered().map((item) => [
        item.title,
        this.types[item.type],
        item.periodStart,
        item.periodEnd,
        this.person(item.evaluatorId),
        this.statuses[item.status],
        String(item.recommendations.length),
        ...this.counts(item).map((entry) => String(entry.count)),
        String(this.lateIn(item)),
      ]),
    ]);
  }
  exportRecommendations(): void {
    const item = this.selected();
    this.clearMessages();
    if (!item || !this.store.can('export')) {
      this.error.set('Vous ne disposez pas du droit d’exporter ces recommandations.');
      return;
    }
    downloadCsv(`recommandations-${item.id.slice(0, 8)}.csv`, [
      [
        'Recommandation',
        'Priorité',
        'Responsable',
        'Échéance',
        'Statut',
        'Échéance dépassée',
        'Commentaire',
      ],
      ...item.recommendations.map((rec) => [
        rec.text,
        this.priorities[rec.priority],
        this.person(rec.responsibleId),
        rec.dueDate,
        this.recStatuses[rec.status],
        this.isLate(rec) ? 'Oui' : 'Non',
        rec.comment,
      ]),
    ]);
  }
}
