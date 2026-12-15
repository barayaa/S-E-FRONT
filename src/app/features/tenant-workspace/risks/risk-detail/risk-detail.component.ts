import { DateBoundsDirective } from '../../../../shared/directives/date-bounds.directive';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, forkJoin, map, of, switchMap, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type { CorrectiveAction } from '../../execution/corrective-action.model';
import { CorrectiveActionService } from '../../execution/corrective-action.service';
import type { Activity, ApiTeamMember } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  ASSESSMENT_TYPES,
  EVENT_LABELS,
  MITIGATION_STATUSES,
  RISK_CATEGORIES,
  RISK_STATUSES,
  RISK_STEPS,
  SEVERITIES,
  isActive,
  severityOf,
  type Assessment,
  type Mitigation,
  type MitigationStatus,
  type Risk,
  type RiskEvent,
} from '../risk-api.model';
import { RiskApiService } from '../risk-api.service';
import { RiskScorePickerComponent } from '../risk-score-picker/risk-score-picker.component';

/** Fenêtre ouverte sur la fiche : une seule à la fois. */
type Panel =
  | { readonly kind: 'edit' }
  | { readonly kind: 'assess' | 'residual' }
  | { readonly kind: 'close' | 'reopen' | 'monitor' }
  | { readonly kind: 'link' }
  | { readonly kind: 'mitigation' }
  | { readonly kind: 'mitigation-progress'; readonly mitigation: Mitigation };

interface RiskData {
  readonly risk: Risk;
  readonly assessments: readonly Assessment[];
  readonly mitigations: readonly Mitigation[];
  readonly history: readonly RiskEvent[];
}

interface ProjectData {
  readonly team: readonly ApiTeamMember[];
  readonly activities: readonly Activity[];
  readonly corrective: readonly CorrectiveAction[];
}

/** Fiche d'un risque : évaluation, mesures d'atténuation, cycle de vie et traçabilité. */
@Component({
  selector: 'binov-risk-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DateBoundsDirective,
    DatePipe,
    DecimalPipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    RiskScorePickerComponent,
  ],
  templateUrl: './risk-detail.component.html',
  styleUrls: ['../risks-page/risks-page.scss', './risk-detail.scss'],
})
export class RiskDetailComponent {
  private readonly api = inject(RiskApiService);
  private readonly details = inject(ProjectDetailsService);
  private readonly correctiveApi = inject(CorrectiveActionService);
  private readonly session = inject(AuthSessionService);
  private readonly route = inject(ActivatedRoute);

  readonly statuses = RISK_STATUSES;
  readonly steps = RISK_STEPS;
  readonly severities = SEVERITIES;
  readonly categories = RISK_CATEGORIES;
  readonly mitigationStatuses = MITIGATION_STATUSES;
  readonly assessmentTypes = ASSESSMENT_TYPES;
  readonly eventLabels = EVENT_LABELS;
  readonly severityOf = severityOf;

  readonly data = signal<RiskData | null>(null);
  readonly project = signal<ProjectData>({ team: [], activities: [], corrective: [] });
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly panel = signal<Panel | null>(null);

  /** Notation en cours dans le panneau d'évaluation. */
  readonly probability = signal(3);
  readonly impact = signal(3);

  private readonly riskId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('riskId') ?? '')),
    { initialValue: '' },
  );
  private readonly reload = signal(0);

  // Droits ------------------------------------------------------------------------------------

  readonly canUpdate = computed(() => this.session.has('risk:update'));
  readonly canAssess = computed(() => this.session.has('risk:assess'));
  readonly canResidual = computed(() => this.session.has('risk:assess_residual'));
  readonly canMitigate = computed(() => this.session.has('risk:mitigate'));
  readonly canVerify = computed(() => this.session.has('risk:verify_mitigation'));
  readonly canClose = computed(() => this.session.has('risk:close'));
  readonly canHistory = computed(() => this.session.has('risk:history:read'));

  // Formulaires ------------------------------------------------------------------------------

  readonly editForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: Validators.required }),
    code: new FormControl('', { nonNullable: true }),
    category: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
    origin: new FormControl('', { nonNullable: true }),
    ownerId: new FormControl('', { nonNullable: true }),
    activityId: new FormControl('', { nonNullable: true }),
  });

  readonly textForm = new FormGroup({
    text: new FormControl('', { nonNullable: true }),
    nextReviewAt: new FormControl('', { nonNullable: true }),
    correctiveActionId: new FormControl('', { nonNullable: true }),
  });

  readonly mitigationForm = new FormGroup({
    description: new FormControl('', { nonNullable: true, validators: Validators.required }),
    ownerId: new FormControl('', { nonNullable: true }),
    dueDate: new FormControl('', { nonNullable: true }),
    budget: new FormControl<number | null>(null, { validators: Validators.min(0) }),
  });

  readonly progressForm = new FormGroup({
    progress: new FormControl(0, { nonNullable: true }),
    status: new FormControl<MitigationStatus>('IN_PROGRESS', { nonNullable: true }),
    comment: new FormControl('', { nonNullable: true }),
  });

  // Lecture -----------------------------------------------------------------------------------

  readonly risk = computed(() => this.data()?.risk ?? null);
  readonly active = computed(() => {
    const risk = this.risk();
    return !!risk && isActive(risk);
  });

  readonly stepIndex = computed(() => RISK_STEPS.indexOf(this.risk()?.status ?? 'OPEN'));

  /** Ce que l'utilisateur devrait faire maintenant, selon l'état du risque. */
  readonly guidance = computed(() => {
    const data = this.data();
    if (!data) return '';
    const { risk, mitigations } = data;

    if (risk.status === 'CLOSED') return 'Risque clôturé. Rouvrez-le s’il se manifeste à nouveau.';
    if (risk.status === 'MITIGATED')
      return 'Les mesures ont été vérifiées. Évaluez le risque résiduel puis clôturez-le s’il est maîtrisé.';
    if (!risk.ownerId)
      return 'Désignez un responsable : un risque sans responsable n’est pas suivi.';
    if (!mitigations.length) return 'Définissez au moins une mesure pour réduire ce risque.';
    if (risk.status === 'OPEN')
      return 'Des mesures sont prévues : placez le risque sous surveillance pour suivre leur effet.';
    if (mitigations.some((m) => m.status === 'DONE' && !m.verifiedAt))
      return 'Une mesure est réalisée : faites-la vérifier pour marquer le risque comme atténué.';
    return 'Suivez l’avancement des mesures et réévaluez le risque si la situation change.';
  });

  readonly linkedCorrective = computed(() => {
    const id = this.risk()?.correctiveActionId;
    return id ? (this.project().corrective.find((item) => item.id === id) ?? null) : null;
  });

  readonly mitigationProgress = computed(() => {
    const items = this.data()?.mitigations.filter((m) => m.status !== 'CANCELLED') ?? [];
    if (!items.length) return null;
    return Math.round(items.reduce((sum, m) => sum + m.progress, 0) / items.length);
  });

  constructor() {
    const request = computed(() => ({ riskId: this.riskId(), tick: this.reload() }));

    toObservable(request)
      .pipe(
        switchMap(({ riskId }) => (riskId ? this.fetch(riskId) : of(null))),
        takeUntilDestroyed(),
      )
      .subscribe((data) => {
        const projectChanged = data && data.risk.projectId !== this.data()?.risk.projectId;
        this.data.set(data);
        this.loading.set(false);
        if (projectChanged) this.loadProject(data.risk.projectId);
      });
  }

  // Panneaux ----------------------------------------------------------------------------------

  open(kind: Exclude<Panel['kind'], 'mitigation-progress'>): void {
    const risk = this.risk();
    if (!risk) return;

    this.clearMessages();
    this.textForm.reset();

    if (kind === 'edit') {
      this.editForm.reset({
        title: risk.title,
        code: risk.code ?? '',
        category: risk.category ?? '',
        description: risk.description ?? '',
        origin: risk.origin ?? '',
        ownerId: risk.ownerId ?? '',
        activityId: risk.activityId ?? '',
      });
    }

    if (kind === 'assess') {
      this.probability.set(risk.probability);
      this.impact.set(risk.impact);
    }

    if (kind === 'residual') {
      this.probability.set(risk.residualProbability ?? risk.probability);
      this.impact.set(risk.residualImpact ?? risk.impact);
    }

    if (kind === 'mitigation') this.mitigationForm.reset();

    this.panel.set({ kind } as Panel);
  }

  openProgress(mitigation: Mitigation): void {
    this.clearMessages();
    this.progressForm.reset({
      progress: mitigation.progress,
      status: mitigation.status === 'PLANNED' ? 'IN_PROGRESS' : mitigation.status,
      comment: '',
    });
    this.panel.set({ kind: 'mitigation-progress', mitigation });
  }

  closePanel(): void {
    this.panel.set(null);
  }

  /** Une seule entrée pour toutes les confirmations : chaque cas prépare son appel. */
  confirm(): void {
    const panel = this.panel();
    const risk = this.risk();
    if (!panel || !risk) return;

    const request = this.request(panel, risk);
    if (!request) return;

    this.busy.set(true);
    this.clearMessages();
    request.call$.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(request.message);
        this.panel.set(null);
        this.reload.update((value) => value + 1);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  /**
   * Règles du serveur (B34) : mesure engagée ou réalisée, pas encore vérifiée, et jamais
   * par son responsable.
   */
  canVerifyMitigation(mitigation: Mitigation): boolean {
    const engaged = mitigation.status === 'IN_PROGRESS' || mitigation.status === 'DONE';
    const own = !!mitigation.ownerId && mitigation.ownerId === this.session.me()?.id;
    return this.canVerify() && engaged && !mitigation.verifiedAt && !own;
  }

  verify(mitigation: Mitigation): void {
    this.busy.set(true);
    this.clearMessages();
    this.api.verifyMitigation(mitigation.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set('Mesure vérifiée.');
        this.reload.update((value) => value + 1);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  // Affichage ----------------------------------------------------------------------------------

  person(id: string | null): string {
    if (!id) return 'Non désigné';
    const member = this.project().team.find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}`.trim() : 'Membre de l’organisation';
  }

  activityName(id: string | null): string {
    if (!id) return '';
    return this.project().activities.find((item) => item.id === id)?.name ?? 'Activité du projet';
  }

  panelTitle(panel: Panel): string {
    const titles: Record<Panel['kind'], string> = {
      edit: 'Modifier la fiche',
      assess: 'Réévaluer le risque',
      residual: 'Évaluer le risque résiduel',
      close: 'Clôturer le risque',
      reopen: 'Rouvrir le risque',
      monitor: 'Placer sous surveillance',
      link: 'Lier une action corrective',
      mitigation: 'Nouvelle mesure d’atténuation',
      'mitigation-progress': 'Avancement de la mesure',
    };
    return titles[panel.kind];
  }

  trend(assessment: Assessment): number | null {
    return assessment.previousCriticality === null
      ? null
      : assessment.criticality - assessment.previousCriticality;
  }

  // Interne -------------------------------------------------------------------------------------

  private request(
    panel: Panel,
    risk: Risk,
  ): { call$: Observable<unknown>; message: string } | null {
    const { text, nextReviewAt, correctiveActionId } = this.textForm.getRawValue();

    switch (panel.kind) {
      case 'edit': {
        if (this.editForm.invalid) {
          this.error.set('L’intitulé est obligatoire.');
          return null;
        }
        const input = { ...this.editForm.getRawValue(), probability: 0, impact: 0 };
        return { call$: this.api.update(risk.id, input), message: 'Fiche mise à jour.' };
      }
      case 'assess':
      case 'residual':
        return {
          call$: this.api.assess(
            risk.id,
            panel.kind === 'assess' ? 'REASSESSMENT' : 'RESIDUAL',
            this.probability(),
            this.impact(),
            text,
            nextReviewAt,
          ),
          message: 'Évaluation enregistrée.',
        };
      case 'monitor':
        return {
          call$: this.api.setStatus(risk.id, 'UNDER_MONITORING'),
          message: 'Risque placé sous surveillance.',
        };
      case 'close':
      case 'reopen': {
        if (text.trim().length < 5) {
          this.error.set('Expliquez votre décision en quelques mots (au moins cinq caractères).');
          return null;
        }
        return panel.kind === 'close'
          ? { call$: this.api.close(risk.id, text), message: 'Risque clôturé.' }
          : { call$: this.api.reopen(risk.id, text), message: 'Risque rouvert.' };
      }
      case 'link':
        if (!correctiveActionId) {
          this.error.set('Choisissez une action corrective.');
          return null;
        }
        return {
          call$: this.api.linkCorrectiveAction(risk.id, correctiveActionId),
          message: 'Action corrective liée.',
        };
      case 'mitigation': {
        if (this.mitigationForm.invalid) {
          this.error.set('Décrivez la mesure prévue.');
          return null;
        }
        return {
          call$: this.api.addMitigation(risk.id, this.mitigationForm.getRawValue()),
          message: 'Mesure ajoutée.',
        };
      }
      case 'mitigation-progress': {
        const { progress, status, comment } = this.progressForm.getRawValue();
        const value = status === 'DONE' ? 100 : Math.min(100, Math.max(0, Number(progress) || 0));
        return {
          call$: this.api.mitigationProgress(panel.mitigation.id, value, status, comment),
          message: 'Avancement enregistré.',
        };
      }
    }
  }

  private fetch(riskId: string): Observable<RiskData | null> {
    this.loading.set(true);
    this.error.set('');

    const history$ = this.canHistory()
      ? this.api.history(riskId).pipe(catchError(() => of([] as RiskEvent[])))
      : of([] as RiskEvent[]);

    return forkJoin({
      risk: this.api.get(riskId),
      assessments: this.api.assessments(riskId).pipe(catchError(() => of([] as Assessment[]))),
      mitigations: this.api.mitigations(riskId).pipe(catchError(() => of([] as Mitigation[]))),
      history: history$,
    }).pipe(
      catchError((error: unknown) => {
        this.error.set(ApiError.from(error).message);
        return of(null);
      }),
    );
  }

  private loadProject(projectId: string): void {
    forkJoin({
      team: this.details.getTeam(projectId).pipe(catchError(() => of([] as ApiTeamMember[]))),
      activities: this.details
        .getActivities(projectId)
        .pipe(catchError(() => of([] as Activity[]))),
      corrective: this.correctiveApi
        .list(projectId)
        .pipe(catchError(() => of([] as CorrectiveAction[]))),
    }).subscribe(({ team, activities, corrective }) =>
      this.project.set({ team: team.filter((member) => member.active), activities, corrective }),
    );
  }

  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }
}
