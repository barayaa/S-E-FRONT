import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { paginate } from '../../../../shared/table/paginate';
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
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  EVALUATION_STATUSES,
  EVALUATION_STEPS,
  EVALUATION_TYPES,
  isRecommendationActive,
  type Evaluation,
  type EvaluationType,
  type Recommendation,
} from '../evaluation-api.model';
import { EvaluationApiService } from '../evaluation-api.service';
import { RecommendationsComponent } from '../recommendations/recommendations.component';

type View = 'evaluations' | 'recommendations';

/** Évaluations du projet et suivi de toutes les recommandations qui en sont issues. */
@Component({
  selector: 'binov-evaluations-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    IconComponent,
    PageHeaderComponent,
    RecommendationsComponent,
  ],
  templateUrl: './evaluations-page.component.html',
  styleUrls: ['../../workspace-common.scss', './evaluations-page.scss'],
})
export class EvaluationsPageComponent {
  readonly evaluationPager = paginate(() => this.sorted());
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(EvaluationApiService);
  private readonly details = inject(ProjectDetailsService);
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);

  readonly statuses = EVALUATION_STATUSES;
  readonly steps = EVALUATION_STEPS;
  readonly types = EVALUATION_TYPES;
  readonly typeCodes = Object.keys(EVALUATION_TYPES) as EvaluationType[];

  readonly evaluations = signal<readonly Evaluation[]>([]);
  readonly recommendations = signal<readonly Recommendation[]>([]);
  readonly team = signal<readonly ApiTeamMember[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly creating = signal(false);
  readonly view = signal<View>('evaluations');

  readonly form = new FormGroup({
    type: new FormControl<EvaluationType>('MI_PARCOURS', { nonNullable: true }),
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    objective: new FormControl('', { nonNullable: true }),
    scope: new FormControl('', { nonNullable: true }),
    methodology: new FormControl('', { nonNullable: true }),
    plannedStart: new FormControl('', { nonNullable: true }),
    plannedEnd: new FormControl('', { nonNullable: true }),
    leadEvaluatorId: new FormControl('', { nonNullable: true }),
  });

  readonly project = computed(() => this.context.activeProject());
  readonly canCreate = computed(() => this.session.has('evaluation:create'));
  readonly canReadRecommendations = computed(() => this.session.has('recommendation:read'));

  readonly summary = computed(() => {
    const evaluations = this.evaluations();
    const active = this.recommendations().filter(isRecommendationActive);
    return {
      ongoing: evaluations.filter((e) => e.status === 'PLANNED' || e.status === 'DRAFT').length,
      toApprove: evaluations.filter((e) => e.status === 'SUBMITTED' || e.status === 'APPROVED')
        .length,
      published: evaluations.filter((e) => e.status === 'PUBLISHED').length,
      recommendations: active.length,
      overdue: active.filter((r) => r.overdue).length,
    };
  });

  readonly sorted = computed(() =>
    [...this.evaluations()].sort((a, b) =>
      (b.plannedStart ?? b.createdAt).localeCompare(a.plannedStart ?? a.createdAt),
    ),
  );

  constructor() {
    effect(() => {
      const projectId = this.project()?.id;
      untracked(() => this.load(projectId));
    });
  }

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.project()?.id ?? '';
    }
  }

  stepIndex(evaluation: Evaluation): number {
    return this.steps.indexOf(evaluation.status);
  }

  period(evaluation: Evaluation): string {
    const format = (date: string | null) => (date ? date.split('-').reverse().join('/') : '…');
    if (!evaluation.plannedStart && !evaluation.plannedEnd) return 'Période à définir';
    return `${format(evaluation.plannedStart)} → ${format(evaluation.plannedEnd)}`;
  }

  person(id: string | null): string {
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}` : '';
  }

  recommendationCount(evaluation: Evaluation): number {
    return this.recommendations().filter(
      (item) => item.evaluationId === evaluation.id && isRecommendationActive(item),
    ).length;
  }

  openCreate(): void {
    this.form.reset({ type: 'MI_PARCOURS' });
    this.error.set('');
    this.creating.set(true);
  }

  create(): void {
    const project = this.project();
    this.form.markAllAsTouched();
    if (!project || this.form.invalid) return;

    const input = this.form.getRawValue();
    if (input.plannedStart && input.plannedEnd && input.plannedEnd < input.plannedStart) {
      this.error.set('La fin doit être après le début.');
      return;
    }

    this.busy.set(true);
    this.api.create(project.id, input).subscribe({
      next: (evaluation) => {
        this.busy.set(false);
        this.creating.set(false);
        void this.router.navigate(['/tenant-workspace/modules/M07', evaluation.id]);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private load(projectId: string | undefined): void {
    this.evaluations.set([]);
    this.recommendations.set([]);
    if (!projectId) return;

    this.loading.set(true);
    this.error.set('');
    const recommendations$ = this.canReadRecommendations()
      ? this.api.recommendations(projectId).pipe(catchError(() => of([] as Recommendation[])))
      : of([] as Recommendation[]);

    forkJoin({
      evaluations: this.api.list(projectId),
      recommendations: recommendations$,
      team: this.details.getTeam(projectId).pipe(catchError(() => of([] as ApiTeamMember[]))),
    }).subscribe({
      next: ({ evaluations, recommendations, team }) => {
        this.loading.set(false);
        this.evaluations.set(evaluations);
        this.recommendations.set(recommendations);
        this.team.set(team);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
