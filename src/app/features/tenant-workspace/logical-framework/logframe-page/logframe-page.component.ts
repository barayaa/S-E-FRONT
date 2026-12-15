import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { TenantAdministrationStore } from '../../administration/tenant-administration.store';
import { LogframeInspectorComponent } from '../logframe-inspector/logframe-inspector.component';
import {
  submissionChecks,
  HISTORY_LABELS,
  LEVELS,
  STATUS_LABELS,
  buildTree,
  type Logframe,
  type LogframeEvent,
  type LogframeLevel,
  type LogframeResult,
  type LogframeSummary,
  type ProjectObjective,
} from '../logframe.model';
import { LogframeService } from '../logframe.service';

type Tab = 'chain' | 'theory' | 'objectives' | 'history';

/** Inspecteur ouvert : un résultat existant, ou la création d'un enfant. */
export type InspectorTarget =
  | { readonly mode: 'view'; readonly result: LogframeResult }
  | { readonly mode: 'create'; readonly level: LogframeLevel; readonly parentId: string };

/**
 * Cadre logique du projet actif : chaîne de résultats, théorie du changement,
 * objectifs, versions et workflow de validation.
 */
@Component({
  selector: 'binov-logframe-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
    LogframeInspectorComponent,
  ],
  templateUrl: './logframe-page.component.html',
  styleUrl: './logframe-page.scss',
})
export class LogframePageComponent {
  readonly context = inject(TenantWorkspaceContext);
  readonly admin = inject(TenantAdministrationStore);
  private readonly service = inject(LogframeService);

  readonly levels = LEVELS;
  /** Étapes du circuit de validation, dans l'ordre. */
  readonly steps = [
    { code: 'DRAFT', label: 'Brouillon' },
    { code: 'SUBMITTED', label: 'Soumis' },
    { code: 'VALIDATED', label: 'Validé' },
    { code: 'PUBLISHED', label: 'Publié' },
  ] as const;

  readonly statusLabels = STATUS_LABELS;
  readonly tabs: readonly { code: Tab; label: string }[] = [
    { code: 'chain', label: 'Chaîne de résultats' },
    { code: 'theory', label: 'Théorie du changement' },
    { code: 'objectives', label: 'Objectifs' },
    { code: 'history', label: 'Versions et historique' },
  ];

  readonly versions = signal<readonly LogframeSummary[]>([]);
  readonly logframe = signal<Logframe | null>(null);
  readonly history = signal<readonly LogframeEvent[]>([]);
  readonly objectives = signal<readonly ProjectObjective[]>([]);
  readonly tab = signal<Tab>('chain');
  readonly inspector = signal<InspectorTarget | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  // Droits -------------------------------------------------------------------------

  readonly project = computed(() => this.context.activeProject());
  readonly isDraft = computed(() => this.logframe()?.status === 'DRAFT');
  readonly canCreate = computed(() => this.admin.can('module.M02.create'));
  readonly canEdit = computed(() => this.isDraft() && this.admin.can('module.M02.update'));
  readonly canSubmit = computed(() => this.isDraft() && this.admin.can('logframe.submit'));
  readonly canValidate = computed(
    () => this.logframe()?.status === 'SUBMITTED' && this.admin.can('module.M02.validate'),
  );
  readonly canPublish = computed(
    () => this.logframe()?.status === 'VALIDATED' && this.admin.can('module.M02.manage'),
  );
  readonly canRevise = computed(() => {
    const status = this.logframe()?.status;
    const latest = this.versions()[0]?.id === this.logframe()?.id;
    return latest && (status === 'VALIDATED' || status === 'PUBLISHED') && this.canCreate();
  });
  /** Séparation des tâches : l'auteur de la soumission ne peut pas la valider. */
  readonly isOwnSubmission = computed(
    () =>
      !!this.logframe()?.submittedBy && this.logframe()?.submittedBy === this.context.user()?.id,
  );

  // Lecture ------------------------------------------------------------------------

  readonly tree = computed(() => buildTree(this.logframe()?.results ?? []));
  readonly hasImpact = computed(() => this.tree().length > 0);

  /** Liste de contrôle affichée tant que la version est un brouillon. */
  readonly checks = computed(() =>
    this.isDraft() ? submissionChecks(this.logframe()?.results ?? []) : [],
  );
  readonly ready = computed(() => this.checks().every((check) => check.ok));
  readonly missing = computed(() => this.checks().filter((check) => !check.ok).length);
  readonly counts = computed(() => {
    const results = this.logframe()?.results ?? [];
    return (Object.keys(LEVELS) as LogframeLevel[]).map((level) => ({
      level,
      label: LEVELS[level].plural,
      count: results.filter((item) => item.level === level).length,
    }));
  });
  readonly generalObjective = computed(() =>
    this.objectives().find((item) => item.type === 'GENERAL'),
  );
  readonly specificObjectives = computed(() =>
    this.objectives().filter((item) => item.type === 'SPECIFIC'),
  );

  readonly narrativeForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] }),
    description: new FormControl('', { nonNullable: true }),
    problemStatement: new FormControl('', { nonNullable: true }),
    causes: new FormControl('', { nonNullable: true }),
    expectedChanges: new FormControl('', { nonNullable: true }),
    resultChain: new FormControl('', { nonNullable: true }),
    externalConditions: new FormControl('', { nonNullable: true }),
  });

  readonly objectiveForm = new FormGroup({
    type: new FormControl<'GENERAL' | 'SPECIFIC'>('SPECIFIC', { nonNullable: true }),
    text: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    effect(() => {
      const projectId = this.project()?.id;
      untracked(() => this.loadProject(projectId));
    });
  }

  // Chargement ---------------------------------------------------------------------

  private loadProject(projectId: string | undefined, selectId?: string): void {
    this.reset();
    if (!projectId) return;

    this.loading.set(true);
    this.service.getVersions(projectId).subscribe({
      next: (versions) => {
        this.versions.set(versions);
        this.loading.set(false);
        const chosen = versions.find((item) => item.id === selectId) ?? versions[0];
        if (chosen) this.openVersion(chosen.id);
      },
      error: (error: unknown) => this.fail(error),
    });
    this.service.getObjectives(projectId).subscribe({
      next: (objectives) => this.objectives.set(objectives),
      error: () => this.objectives.set([]),
    });
  }

  openVersion(logframeId: string): void {
    this.inspector.set(null);
    this.service.getById(logframeId).subscribe({
      next: (logframe) => {
        this.logframe.set(logframe);
        this.fillNarrative(logframe);
      },
      error: (error: unknown) => this.fail(error),
    });
    this.service.getHistory(logframeId).subscribe({
      next: (events) => this.history.set(events),
      error: () => this.history.set([]),
    });
  }

  /** Recharge la version courante après une modification (résultat, lien, hypothèse). */
  reload(): void {
    const current = this.logframe();
    if (current) this.openVersion(current.id);
  }

  changeVersion(event: Event): void {
    this.openVersion((event.target as HTMLSelectElement).value);
  }

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.context.activeProject()?.id ?? '';
    }
  }

  // Chaîne de résultats ----------------------------------------------------------

  select(result: LogframeResult): void {
    this.inspector.set({ mode: 'view', result });
  }

  addChild(level: LogframeLevel, parentId = ''): void {
    this.inspector.set({ mode: 'create', level, parentId });
  }

  isSelected(result: LogframeResult): boolean {
    const target = this.inspector();
    return target?.mode === 'view' && target.result.id === result.id;
  }

  // Version et théorie du changement --------------------------------------------

  create(): void {
    const projectId = this.project()?.id;
    if (!projectId) return;
    this.run(this.service.create(projectId), (logframe) => {
      this.success.set('Le cadre logique est créé : commencez par l’impact visé.');
      this.loadProject(projectId, logframe.id);
    });
  }

  saveNarrative(): void {
    const logframe = this.logframe();
    if (!logframe || this.narrativeForm.invalid) return;
    this.run(this.service.updateNarrative(logframe.id, this.narrativeForm.getRawValue()), () => {
      this.narrativeForm.markAsPristine();
      this.success.set('La théorie du changement est enregistrée.');
      this.reload();
    });
  }

  // Objectifs du projet ----------------------------------------------------------

  addObjective(): void {
    const projectId = this.project()?.id;
    this.objectiveForm.markAllAsTouched();
    if (!projectId || this.objectiveForm.invalid) return;

    const { type, text } = this.objectiveForm.getRawValue();
    const existing = type === 'GENERAL' ? this.generalObjective() : undefined;
    const request$ = existing
      ? this.service.updateObjective(existing.id, text)
      : this.service.addObjective(projectId, type, text);

    this.run(request$, () => {
      this.objectiveForm.reset({ type: 'SPECIFIC' });
      this.service.getObjectives(projectId).subscribe((items) => this.objectives.set(items));
    });
  }

  // Workflow ---------------------------------------------------------------------

  submit(): void {
    this.transition(
      (id) => this.service.submit(id),
      'Le cadre logique est soumis pour validation.',
    );
  }

  validate(): void {
    this.transition((id) => this.service.validate(id), 'Le cadre logique est validé.');
  }

  returnForCorrection(): void {
    const reason = globalThis.prompt('Motif du retour pour correction :');
    if (!reason?.trim()) return;
    this.transition(
      (id) => this.service.returnForCorrection(id, reason),
      'Le cadre logique est retourné pour correction.',
    );
  }

  publish(): void {
    this.transition((id) => this.service.publish(id), 'Le cadre logique est publié.');
  }

  revise(): void {
    const logframe = this.logframe();
    if (!logframe) return;
    this.run(this.service.createVersion(logframe.id), (draft) => {
      this.success.set(`La version ${draft.versionNumber} est ouverte en brouillon.`);
      this.loadProject(this.project()?.id, draft.id);
    });
  }

  private transition(action: (id: string) => Observable<Logframe>, message: string): void {
    const logframe = this.logframe();
    if (!logframe) return;
    this.run(action(logframe.id), () => {
      this.success.set(message);
      this.loadProject(this.project()?.id, logframe.id);
    });
  }

  // Outils -------------------------------------------------------------------------

  historyLabel(event: LogframeEvent): string {
    return HISTORY_LABELS[event.action] ?? event.action;
  }

  statusTone(): 'neutral' | 'info' | 'success' | 'warning' {
    const status = this.logframe()?.status;
    if (status === 'PUBLISHED') return 'success';
    if (status === 'VALIDATED') return 'info';
    return status === 'SUBMITTED' ? 'warning' : 'neutral';
  }

  hasUnsavedChanges(): boolean {
    return this.narrativeForm.dirty;
  }

  private fillNarrative(logframe: Logframe): void {
    this.narrativeForm.reset({
      title: logframe.title ?? '',
      description: logframe.description ?? '',
      problemStatement: logframe.problemStatement ?? '',
      causes: logframe.causes ?? '',
      expectedChanges: logframe.expectedChanges ?? '',
      resultChain: logframe.resultChain ?? '',
      externalConditions: logframe.externalConditions ?? '',
    });
    if (logframe.status === 'DRAFT' && this.admin.can('module.M02.update')) {
      this.narrativeForm.enable();
    } else {
      this.narrativeForm.disable();
    }
  }

  private reset(): void {
    this.versions.set([]);
    this.logframe.set(null);
    this.history.set([]);
    this.inspector.set(null);
    this.error.set('');
  }

  private run<T>(request$: Observable<T>, done: (result: T) => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    request$.subscribe({
      next: (result) => {
        this.busy.set(false);
        done(result);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.loading.set(false);
    this.error.set(ApiError.from(error).message);
  }

  stepIndex(status: string): number {
    return this.steps.findIndex((step) => step.code === status);
  }
}
