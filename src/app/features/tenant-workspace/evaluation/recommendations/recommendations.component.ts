import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, of, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import {
  CRITERIA,
  CRITERION_CODES,
  IMPORTANCES,
  IMPORTANCE_CODES,
  RECOMMENDATION_STATUSES,
  RECOMMENDATION_STEPS,
  isRecommendationActive,
  type Criterion,
  type Finding,
  type Importance,
  type Recommendation,
  type RecommendationUpdate,
} from '../evaluation-api.model';
import { EvaluationApiService } from '../evaluation-api.service';

type Filter = 'active' | 'overdue' | 'to-verify' | 'done' | 'all';
type Step = 'progress' | 'implement' | 'assign' | 'verify' | 'close' | 'cancel';

const FILTERS: readonly { code: Filter; label: string }[] = [
  { code: 'active', label: 'À suivre' },
  { code: 'overdue', label: 'En retard' },
  { code: 'to-verify', label: 'À vérifier' },
  { code: 'done', label: 'Clôturées' },
  { code: 'all', label: 'Toutes' },
];

/**
 * Recommandations : ce que l'évaluation demande de changer, et le suivi de sa mise en
 * œuvre jusqu'à la clôture. Sert pour une évaluation, ou pour tout un projet.
 */
@Component({
  selector: 'binov-recommendations',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    EvidenceFieldComponent,
    EvidenceListComponent,
  ],
  templateUrl: './recommendations.component.html',
  styleUrls: ['../../workspace-common.scss', './recommendations.scss'],
})
export class RecommendationsComponent {
  readonly projectId = input.required<string>();
  /** Évaluation d'origine ; sans elle, on montre toutes celles du projet (sans création). */
  readonly evaluationId = input<string | null>(null);
  readonly findings = input<readonly Finding[]>([]);
  readonly team = input<readonly ApiTeamMember[]>([]);
  /** Recommandation à préremplir depuis un constat. */
  readonly fromFinding = input<Finding | null>(null);

  readonly changed = output<void>();

  private readonly api = inject(EvaluationApiService);
  private readonly session = inject(AuthSessionService);
  private readonly context = inject(TenantWorkspaceContext);

  readonly statuses = RECOMMENDATION_STATUSES;
  readonly steps = RECOMMENDATION_STEPS;
  readonly priorities = IMPORTANCES;
  readonly priorityCodes = IMPORTANCE_CODES;
  readonly criteria = CRITERIA;
  readonly criterionCodes = CRITERION_CODES;
  readonly filters = FILTERS;

  readonly items = signal<readonly Recommendation[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly filter = signal<Filter>('active');
  readonly creating = signal(false);
  readonly selected = signal<Recommendation | null>(null);
  readonly updates = signal<readonly RecommendationUpdate[]>([]);
  readonly step = signal<Step | null>(null);
  readonly evidence = signal<string[]>([]);

  readonly createForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    proposedAction: new FormControl('', { nonNullable: true }),
    priority: new FormControl<Importance>('MEDIUM', { nonNullable: true }),
    criterion: new FormControl<Criterion | ''>('', { nonNullable: true }),
    findingId: new FormControl('', { nonNullable: true }),
    ownerId: new FormControl('', { nonNullable: true }),
    dueDate: new FormControl('', { nonNullable: true }),
  });

  readonly stepForm = new FormGroup({
    percent: new FormControl(0, { nonNullable: true }),
    comment: new FormControl('', { nonNullable: true }),
    ownerId: new FormControl('', { nonNullable: true }),
    dueDate: new FormControl('', { nonNullable: true }),
  });

  readonly canCreate = computed(
    () => !!this.evaluationId() && this.session.has('recommendation:create'),
  );

  readonly counts = computed(() => {
    const counts: Record<Filter, number> = {
      active: 0,
      overdue: 0,
      'to-verify': 0,
      done: 0,
      all: 0,
    };
    for (const item of this.items()) {
      for (const filter of this.filters) if (matches(item, filter.code)) counts[filter.code]++;
    }
    return counts;
  });

  readonly rows = computed(() => {
    const rank: Record<Importance, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    return this.items()
      .filter((item) => matches(item, this.filter()))
      .sort(
        (a, b) =>
          Number(b.overdue) - Number(a.overdue) ||
          rank[a.priority] - rank[b.priority] ||
          (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
      );
  });

  constructor() {
    effect(() => {
      const projectId = this.projectId();
      const evaluationId = this.evaluationId();
      untracked(() => this.load(projectId, evaluationId));
    });

    // Un constat choisi ailleurs ouvre directement le formulaire, prérempli.
    effect(() => {
      const finding = this.fromFinding();
      if (finding) untracked(() => this.openCreate(finding));
    });
  }

  person(id: string | null): string {
    if (!id) return 'Non affectée';
    if (id === this.context.user()?.id) return 'Vous';
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}` : 'Membre hors équipe';
  }

  findingText(id: string | null): string {
    return this.findings().find((item) => item.id === id)?.findingText ?? '';
  }

  reached(item: Recommendation, index: number): boolean {
    return this.steps.indexOf(item.status) >= index;
  }

  // Droits par action ---------------------------------------------------------------------

  /** Le responsable affecté ou un encadrant peut faire avancer la recommandation. */
  canReport(item: Recommendation): boolean {
    const owner = item.ownerId === this.context.user()?.id;
    const manager = this.session.has('recommendation:assign');
    const allowed = this.session.has('recommendation:progress');
    return (
      allowed && (owner || manager) && (item.status === 'OPEN' || item.status === 'IN_PROGRESS')
    );
  }

  can(permission: string): boolean {
    return this.session.has(permission);
  }

  // Création --------------------------------------------------------------------------------

  openCreate(finding: Finding | null = null): void {
    this.createForm.reset({
      title: '',
      proposedAction: '',
      priority: finding?.importance ?? 'MEDIUM',
      criterion: finding?.criterion ?? '',
      findingId: finding?.id ?? '',
      ownerId: '',
      dueDate: '',
    });
    this.evidence.set([]);
    this.error.set('');
    this.creating.set(true);
  }

  create(): void {
    const evaluationId = this.evaluationId();
    this.createForm.markAllAsTouched();
    if (!evaluationId || this.createForm.invalid) return;

    const input = this.createForm.getRawValue();
    this.run(this.api.createRecommendation(evaluationId, input, this.evidence()), () => {
      this.creating.set(false);
    });
  }

  // Suivi -----------------------------------------------------------------------------------

  open(item: Recommendation): void {
    this.selected.set(item);
    this.step.set(null);
    this.error.set('');
    this.updates.set([]);
    this.api
      .updates(item.id)
      .pipe(catchError(() => of([] as RecommendationUpdate[])))
      .subscribe((updates) => this.updates.set(updates));
  }

  startStep(step: Step): void {
    const item = this.selected();
    this.stepForm.reset({
      percent: item?.progressPercent ?? 0,
      comment: '',
      ownerId: item?.ownerId ?? '',
      dueDate: item?.dueDate ?? '',
    });
    this.evidence.set([]);
    this.error.set('');
    this.step.set(step);
  }

  confirmStep(): void {
    const item = this.selected();
    const step = this.step();
    if (!item || !step) return;

    const { percent, comment, ownerId, dueDate } = this.stepForm.getRawValue();
    const evidence = this.evidence();
    let call$: Observable<Recommendation>;

    switch (step) {
      case 'progress': {
        const status = percent > 0 ? 'IN_PROGRESS' : null;
        call$ = this.api.progress(item.id, percent, comment, status, evidence);
        break;
      }
      case 'implement':
        call$ = this.api.implement(item.id, comment, evidence);
        break;
      case 'assign':
        if (!ownerId) {
          this.error.set('Choisissez le responsable.');
          return;
        }
        call$ = this.api.assign(item.id, ownerId, dueDate);
        break;
      case 'verify':
        call$ = this.api.verify(item.id, comment, evidence);
        break;
      case 'close':
        call$ = this.api.close(item.id, comment, evidence);
        break;
      case 'cancel':
        if (comment.trim().length < 5) {
          this.error.set('Expliquez pourquoi cette recommandation est abandonnée.');
          return;
        }
        call$ = this.api.cancel(item.id, comment);
        break;
    }

    this.run(call$, (updated) => this.open(updated));
  }

  // Interne -----------------------------------------------------------------------------------

  private load(projectId: string, evaluationId: string | null): void {
    this.loading.set(true);
    const items$ = evaluationId
      ? this.api.recommendationsOf(evaluationId)
      : this.api.recommendations(projectId);
    items$.pipe(catchError(() => of([] as Recommendation[]))).subscribe((items) => {
      this.loading.set(false);
      this.items.set(items);
    });
  }

  private run(call$: Observable<Recommendation>, after: (item: Recommendation) => void): void {
    this.busy.set(true);
    this.error.set('');
    call$.subscribe({
      next: (item) => {
        this.busy.set(false);
        this.step.set(null);
        this.items.update((items) =>
          items.some((current) => current.id === item.id)
            ? items.map((current) => (current.id === item.id ? item : current))
            : [item, ...items],
        );
        after(item);
        this.changed.emit();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

function matches(item: Recommendation, filter: Filter): boolean {
  switch (filter) {
    case 'active':
      return isRecommendationActive(item);
    case 'overdue':
      return item.overdue && isRecommendationActive(item);
    case 'to-verify':
      return item.status === 'IMPLEMENTED' || item.status === 'VERIFIED';
    case 'done':
      return !isRecommendationActive(item);
    default:
      return true;
  }
}
