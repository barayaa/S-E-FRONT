import { ExecutionSynthesisComponent } from '../home/project-synthesis.component';
import { localToday } from '../../../shared/utils/local-date';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { catchError, forkJoin, map, type Observable, of, switchMap } from 'rxjs';
import { ApiError, apiNumber } from '../../../core/models/api-response';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import {
  INDICATOR_LEVELS,
  label,
  type IndicatorSummary,
  type Performance,
} from '../indicators/indicator-api.model';
import { IndicatorApiService } from '../indicators/indicator-api.service';
import { DashboardApiClient } from '../home/dashboard/dashboard-api.client';
import type { DashboardSectionView } from '../home/dashboard/dashboard-api.model';
import { isRecommendationActive, type Recommendation } from '../evaluation/evaluation-api.model';
import { EvaluationApiService } from '../evaluation/evaluation-api.service';
import { STATUS_LABELS, type LogframeSummary } from '../logical-framework/logframe.model';
import { LogframeService } from '../logical-framework/logframe.service';
import type { Activity, BudgetLine, CalendarItem } from '../projects/details/project-details.model';
import { ProjectDetailsService } from '../projects/details/project-details.service';
import { PROJECT_STATUSES, type ProjectStatus } from '../projects/project.model';
import { ProjectStore } from '../projects/project.store';
import type { BudgetLineExecution } from '../accounting/expenses-api.model';
import { ExpensesApiService } from '../accounting/expenses-api.service';
import type { UniqueStats } from '../beneficiaries/beneficiary-api.model';
import { BeneficiaryApiService } from '../beneficiaries/beneficiary-api.service';

type Band = 'reached' | 'watch' | 'critical' | 'none';

interface IndicatorRow {
  readonly indicator: IndicatorSummary;
  readonly performance: Performance | null;
  readonly band: Band;
}

interface Attention {
  readonly label: string;
  readonly detail: string;
  readonly tone: 'red' | 'amber';
  readonly link: string;
}

interface SynthesisData {
  readonly logframes: readonly LogframeSummary[] | null;
  readonly indicators: readonly IndicatorRow[] | null;
  readonly activities: readonly Activity[] | null;
  readonly budget: readonly BudgetLine[] | null;
  readonly calendar: readonly CalendarItem[] | null;
  readonly dashboard: DashboardSectionView | null;
  /** Exécution calculée depuis les dépenses (engagé, payé) : la source juste du budget. */
  readonly execution: readonly BudgetLineExecution[] | null;
  readonly beneficiaryStats: UniqueStats | null;
  readonly recommendations: readonly Recommendation[] | null;
  readonly notices: readonly string[];
}

const EMPTY: SynthesisData = {
  logframes: null,
  indicators: null,
  activities: null,
  budget: null,
  calendar: null,
  dashboard: null,
  execution: null,
  beneficiaryStats: null,
  recommendations: null,
  notices: [],
};

const DAY_MS = 86_400_000;
const today = () => localToday();

/**
 * Synthèse d'un projet : identité, cadre logique, indicateurs, activités, budget et échéances.
 * Chaque bloc est chargé séparément : une source en erreur n'empêche pas d'afficher les autres.
 */
@Component({
  selector: 'binov-project-synthesis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ExecutionSynthesisComponent,
    RouterLink,
    NzButtonModule,
    IconComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
  ],
  templateUrl: './project-synthesis.component.html',
  styleUrl: './project-synthesis.scss',
})
export class ProjectSynthesisComponent {
  /** Une section à la fois : la page tient à l'écran. */
  readonly tab = signal<'execution' | 'project' | 'indicators' | 'attention'>('execution');
  readonly context = inject(TenantWorkspaceContext);
  private readonly portfolio = inject(ProjectStore);
  private readonly logframeApi = inject(LogframeService);
  private readonly indicatorApi = inject(IndicatorApiService);
  private readonly details = inject(ProjectDetailsService);
  private readonly dashboardApi = inject(DashboardApiClient);
  private readonly evaluationApi = inject(EvaluationApiService);
  private readonly session = inject(AuthSessionService);
  private readonly expensesApi = inject(ExpensesApiService);
  private readonly beneficiaryApi = inject(BeneficiaryApiService);

  readonly projectStatuses = PROJECT_STATUSES;
  readonly logframeStatuses = STATUS_LABELS;
  readonly levels = INDICATOR_LEVELS;
  readonly label = label;

  readonly data = signal<SynthesisData>(EMPTY);
  readonly loading = signal(false);
  private readonly reload = signal(0);

  readonly canFramework = computed(() => this.context.can('module.M02.read'));
  readonly canIndicators = computed(() => this.context.can('module.M03.read'));
  /** Les lignes budgétaires exigent budget:read côté serveur ; finance:read ne suffit pas. */
  readonly canBudget = computed(() => this.session.has('budget:read'));
  readonly canBeneficiaryStats = computed(() => this.session.has('beneficiary:stats_unique'));
  readonly canDashboard = computed(() => this.session.has('dashboard:project:read'));
  readonly canRecommendations = computed(() => this.session.has('recommendation:read'));

  readonly project = computed(() => {
    const id = this.context.activeProject()?.id;
    return this.portfolio.projects().find((item) => item.id === id) ?? null;
  });

  // Identité ----------------------------------------------------------------------------

  readonly timeline = computed(() => {
    const project = this.project();
    if (!project) return null;

    const start = Date.parse(project.startDate);
    const end = Date.parse(project.endDate);
    const span = end - start;
    const elapsed = span > 0 ? ((Date.now() - start) / span) * 100 : 0;

    return {
      elapsed: Math.round(Math.min(100, Math.max(0, elapsed))),
      daysLeft: Math.ceil((end - Date.now()) / DAY_MS),
    };
  });

  // Cadre logique -------------------------------------------------------------------------

  readonly logframe = computed(() => {
    const versions = this.data().logframes ?? [];
    return [...versions].sort((a, b) => b.versionNumber - a.versionNumber)[0] ?? null;
  });

  // Indicateurs -----------------------------------------------------------------------------

  readonly indicatorRows = computed(() => this.data().indicators ?? []);

  readonly indicatorSummary = computed(() => {
    const rows = this.indicatorRows();
    return {
      total: rows.length,
      reached: rows.filter((row) => row.band === 'reached').length,
      watch: rows.filter((row) => row.band === 'watch' || row.band === 'critical').length,
      none: rows.filter((row) => row.band === 'none').length,
    };
  });

  // Activités -------------------------------------------------------------------------------

  readonly activityStats = computed(() => {
    const activities = (this.data().activities ?? []).filter((item) => item.status !== 'ANNULEE');

    // Chaque activité tombe dans une seule catégorie : une activité en cours dont la date de
    // fin est passée compte en retard, pas deux fois.
    const isDone = (item: Activity) => item.status === 'ACHEVEE';
    const isLate = (item: Activity) =>
      !isDone(item) && (item.status === 'EN_RETARD' || (!!item.endDate && item.endDate < today()));
    const isRunning = (item: Activity) => !isLate(item) && item.status === 'EN_COURS';

    const done = activities.filter(isDone).length;
    const late = activities.filter(isLate).length;
    const running = activities.filter(isRunning).length;

    return {
      total: activities.length,
      done,
      running,
      late,
      upcoming: activities.length - done - late - running,
      blocked: activities.filter((item) => item.blocked).length,
      rate: activities.length ? Math.round((done / activities.length) * 100) : 0,
    };
  });

  // Budget ----------------------------------------------------------------------------------

  readonly budget = computed(() => {
    const execution = this.data().execution;
    if (execution) return this.fromExecution(execution);

    const lines = this.data().budget ?? [];
    const currency = this.project()?.currency ?? lines[0]?.currency ?? 'XOF';
    const sum = (pick: (line: BudgetLine) => number | null) =>
      lines
        .filter((line) => line.currency === currency)
        .reduce((total, line) => total + (pick(line) ?? 0), 0);

    const planned = sum((line) => line.plannedAmount);
    const committed = sum((line) => line.committedAmount);
    const actual = sum((line) => line.actualAmount);

    return {
      lines: lines.length,
      currency,
      // Les lignes dans une autre devise ne sont jamais additionnées : on les signale.
      otherCurrencies: [
        ...new Set(lines.map((line) => line.currency).filter((code) => code !== currency)),
      ],
      planned,
      committed,
      actual,
      committedRate: planned > 0 ? (committed / planned) * 100 : 0,
      actualRate: planned > 0 ? (actual / planned) * 100 : 0,
    };
  });

  /** Prévu, engagé et payé tels que les dépenses les ont produits. */
  private fromExecution(execution: readonly BudgetLineExecution[]) {
    const currency = this.project()?.currency ?? execution[0]?.currency ?? 'XOF';
    const same = execution.filter((line) => line.currency === currency);
    const sum = (pick: (line: BudgetLineExecution) => number) =>
      same.reduce((total, line) => total + pick(line), 0);

    const planned = sum((line) => line.budget);
    const committed = sum((line) => line.committed);
    const actual = sum((line) => line.paid);

    return {
      lines: execution.length,
      currency,
      otherCurrencies: [
        ...new Set(execution.map((line) => line.currency).filter((code) => code !== currency)),
      ],
      planned,
      committed,
      actual,
      committedRate: planned > 0 ? (committed / planned) * 100 : 0,
      actualRate: planned > 0 ? (actual / planned) * 100 : 0,
    };
  }

  // Bénéficiaires et points d'attention -----------------------------------------------------

  readonly beneficiaries = computed(() => {
    const stats = this.data().beneficiaryStats;
    if (stats) {
      return {
        unique: stats.uniqueBeneficiaries,
        direct: stats.directBeneficiaries,
        indirect: stats.indirectBeneficiaries,
      };
    }

    const details = this.data().dashboard?.details['beneficiaries'] as
      | Record<string, unknown>
      | undefined;
    if (!details) return null;
    return {
      unique: apiNumber(details['unique']) ?? 0,
      direct: apiNumber(details['direct']) ?? 0,
      indirect: apiNumber(details['indirect']) ?? 0,
    };
  });

  /** Ce qui demande une décision, du plus grave au moins grave ; vide si tout va bien. */
  readonly attention = computed<readonly Attention[]>(() => {
    const items: Attention[] = [];
    const risks = this.data().dashboard?.details['risks'] as Record<string, unknown> | undefined;
    const critical = apiNumber(risks?.['critical']) ?? 0;
    const overdueMitigations = apiNumber(risks?.['overdueMitigations']) ?? 0;
    const recommendations = (this.data().recommendations ?? []).filter(isRecommendationActive);
    const lateRecommendations = recommendations.filter((item) => item.overdue).length;
    const activities = this.activityStats();

    if (critical) {
      items.push({
        label: `${critical} risque(s) critique(s)`,
        detail: 'Probabilité et impact élevés : un plan d’atténuation est attendu.',
        tone: 'red',
        link: '/tenant-workspace/modules/M09',
      });
    }
    if (activities.blocked) {
      items.push({
        label: `${activities.blocked} activité(s) bloquée(s)`,
        detail: 'Un obstacle empêche d’avancer : voir les actions correctives.',
        tone: 'red',
        link: '/tenant-workspace/modules/M05',
      });
    }
    if (activities.late) {
      items.push({
        label: `${activities.late} activité(s) en retard`,
        detail: 'Date de fin dépassée sans achèvement.',
        tone: 'amber',
        link: '/tenant-workspace/modules/M05',
      });
    }
    if (overdueMitigations) {
      items.push({
        label: `${overdueMitigations} mesure(s) d’atténuation en retard`,
        detail: 'Échéance dépassée sur des risques suivis.',
        tone: 'amber',
        link: '/tenant-workspace/modules/M09',
      });
    }
    if (lateRecommendations) {
      items.push({
        label: `${lateRecommendations} recommandation(s) d’évaluation en retard`,
        detail: `${recommendations.length} recommandation(s) encore à mettre en œuvre.`,
        tone: 'amber',
        link: '/tenant-workspace/modules/M07',
      });
    }
    return items;
  });

  readonly attentionChecked = computed(
    () => this.canDashboard() || this.canRecommendations() || this.activityStats().total > 0,
  );

  // Échéances ------------------------------------------------------------------------------

  readonly upcoming = computed(() =>
    (this.data().calendar ?? [])
      .filter((item) => item.endDate >= today())
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 5),
  );

  constructor() {
    const request = computed(() => ({
      id: this.context.activeProject()?.id ?? null,
      tick: this.reload(),
    }));

    toObservable(request)
      .pipe(
        switchMap(({ id }) => {
          this.loading.set(!!id);
          return id ? this.fetch(id) : of(EMPTY);
        }),
        takeUntilDestroyed(),
      )
      .subscribe((data) => {
        this.data.set(data);
        this.loading.set(false);
      });
  }

  refresh(): void {
    this.portfolio.refresh();
    this.reload.update((value) => value + 1);
  }

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.context.activeProject()?.id ?? '';
    }
  }

  tone(status: ProjectStatus): 'success' | 'warning' | 'info' | 'neutral' {
    if (status === 'active') return 'success';
    if (status === 'submitted' || status === 'on_hold') return 'warning';
    if (status === 'approved') return 'info';
    return 'neutral';
  }

  format(value: number | null | undefined, digits = 1): string {
    if (value == null || !Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('fr', { maximumFractionDigits: digits }).format(value);
  }

  compact(value: number): string {
    return new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 }).format(
      value,
    );
  }

  width(value: number | null | undefined): number {
    return value == null ? 0 : Math.min(100, Math.max(0, value));
  }

  // Chargement ------------------------------------------------------------------------------

  private fetch(projectId: string): Observable<SynthesisData> {
    const notices: string[] = [];
    const safe = <T>(allowed: boolean, name: string, source: Observable<T>) =>
      !allowed
        ? of(null)
        : source.pipe(
            catchError((error: unknown) => {
              const failure = ApiError.from(error);
              // Une section non autorisée est simplement masquée, sans bandeau d'erreur.
              if (failure.status === 403) return of(null);
              notices.push(`${name} : ${failure.message}`);
              return of(null);
            }),
          );

    return forkJoin({
      logframes: safe(
        this.canFramework(),
        'Cadre logique',
        this.logframeApi.getVersions(projectId),
      ),
      indicators: safe(this.canIndicators(), 'Indicateurs', this.indicatorRows$(projectId)),
      activities: safe(true, 'Activités', this.details.getActivities(projectId)),
      budget: safe(this.canBudget(), 'Budget', this.details.getBudgetLines(projectId)),
      calendar: safe(true, 'Échéances', this.details.getCalendar(projectId)),
      dashboard: safe(this.canDashboard(), 'Tableau de bord', this.dashboardApi.project(projectId)),
      execution: safe(
        this.canBudget(),
        'Exécution budgétaire',
        this.expensesApi.budgetExecution(projectId),
      ),
      beneficiaryStats: safe(
        this.canBeneficiaryStats(),
        'Bénéficiaires',
        this.beneficiaryApi.stats(projectId),
      ),
      recommendations: safe(
        this.canRecommendations(),
        'Recommandations',
        this.evaluationApi.recommendations(projectId),
      ),
    }).pipe(map((data) => ({ ...data, notices })));
  }

  private indicatorRows$(projectId: string): Observable<IndicatorRow[]> {
    return this.indicatorApi.getByProject(projectId).pipe(
      switchMap((indicators) =>
        this.indicatorApi.getPerformances(indicators.map((item) => item.id)).pipe(
          map((performances) =>
            indicators.map((indicator) => {
              const performance = performances[indicator.id] ?? null;
              // Sans mesure validée, l'indicateur n'est « pas mesuré », même avec un taux de 0 %.
              const measured = (performance?.validatedCount ?? 0) > 0;
              return {
                indicator,
                performance,
                band: measured ? band(performance?.achievementRate ?? null) : ('none' as Band),
              };
            }),
          ),
        ),
      ),
    );
  }
}

function band(rate: number | null): Band {
  if (rate === null) return 'none';
  if (rate >= 100) return 'reached';
  if (rate >= 50) return 'watch';
  return 'critical';
}
