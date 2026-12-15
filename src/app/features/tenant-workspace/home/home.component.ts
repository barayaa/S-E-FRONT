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
import { NgTemplateOutlet } from '@angular/common';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { type Observable, Subscription, catchError, forkJoin, of } from 'rxjs';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import type { BudgetLineExecution } from '../accounting/expenses-api.model';
import { ExpensesApiService } from '../accounting/expenses-api.service';
import type { UniqueStats } from '../beneficiaries/beneficiary-api.model';
import { BeneficiaryApiService } from '../beneficiaries/beneficiary-api.service';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { ApiError } from '../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { IconComponent, type IconName } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { ProjectQuickCreateComponent } from '../projects/project-quick-create/project-quick-create.component';
import { PROJECT_STATUSES, type ProjectStatus } from '../projects/project.model';
import { ProjectStore } from '../projects/project.store';
import { BreakdownBarsComponent } from './charts/breakdown-bars/breakdown-bars.component';
import { KpiCardComponent, type KpiTone } from './charts/kpi-card/kpi-card.component';
import { RiskHeatmapComponent } from './charts/risk-heatmap/risk-heatmap.component';
import {
  StatusDonutComponent,
  type StatusSlice,
} from './charts/status-donut/status-donut.component';
import { TrendChartComponent } from './charts/trend-chart/trend-chart.component';
import { ExecutionSynthesisComponent } from './project-synthesis/project-synthesis.component';
import { PortfolioOverviewComponent } from './portfolio-overview/portfolio-overview.component';
import { DashboardApiClient } from './dashboard/dashboard-api.client';
import type { BudgetView, ProjectDashboard } from './dashboard/project-dashboard.model';
import { IndicatorAchievementChartComponent } from './indicator-achievement-chart/indicator-achievement-chart.component';
import {
  compactMoney,
  compactNumber,
  daysBetween,
  formatNumber,
  money,
  today,
} from './home-format';

type DashboardTab = 'summary' | 'execution' | 'results' | 'finance' | 'agenda' | 'risks';
type Tone = 'neutral' | 'danger' | 'warning' | 'success';

interface Attention {
  readonly tone: 'danger' | 'warning' | 'info';
  readonly title: string;
  readonly detail: string;
  readonly link: string;
}

interface Card {
  readonly icon: IconName;
  readonly label: string;
  readonly value: string;
  readonly unit: string;
  readonly caption: string;
  readonly tone: KpiTone;
  readonly ring: number | null;
  readonly marker: number | null;
  readonly link: string | null;
}

interface TabItem {
  readonly id: DashboardTab;
  readonly icon: IconName;
  readonly label: string;
  readonly badge: string;
  readonly tone: Tone;
}

/**
 * Vue d'ensemble du projet actif, alimentée par le tableau de bord du backend (M6).
 * Les quatre lectures (temps, avancement physique, résultats, budget) restent distinctes.
 */
@Component({
  selector: 'binov-tenant-workspace-home',
  standalone: true,
  imports: [
    ExecutionSynthesisComponent,
    NgTemplateOutlet,
    DisplayDatePipe,
    RouterLink,
    DecimalPipe,
    PortfolioOverviewComponent,
    NzButtonModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    IconComponent,
    ProjectQuickCreateComponent,
    IndicatorAchievementChartComponent,
    KpiCardComponent,
    StatusDonutComponent,
    TrendChartComponent,
    BreakdownBarsComponent,
    RiskHeatmapComponent,
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss', './home-panels.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  readonly context = inject(TenantWorkspaceContext);
  readonly portfolio = inject(ProjectStore);
  private readonly api = inject(DashboardApiClient);
  private readonly session = inject(AuthSessionService);
  private readonly expensesApi = inject(ExpensesApiService);
  private readonly beneficiaryApi = inject(BeneficiaryApiService);

  readonly statuses = PROJECT_STATUSES;

  private readonly rawDashboard = signal<ProjectDashboard | null>(null);
  /** Exécution budgétaire calculée depuis les dépenses : engagé et payé réels. */
  private readonly execution = signal<readonly BudgetLineExecution[] | null>(null);
  private readonly beneficiaryStats = signal<UniqueStats | null>(null);

  /**
   * Tableau de bord du serveur, complété par les sources de référence : le budget vient des
   * dépenses (les montants des lignes ne sont plus saisis) et les bénéficiaires du comptage
   * unique, lisible par le chef de projet.
   */
  readonly dashboard = computed<ProjectDashboard | null>(() => {
    const data = this.rawDashboard();
    if (!data) return null;

    const execution = this.execution();
    const stats = this.beneficiaryStats();
    const budget = execution?.length ? budgetFromExecution(execution) : data.budget;

    return {
      ...data,
      budget,
      rates: { ...data.rates, budget: budget?.rate ?? null },
      breakdown:
        data.breakdown ??
        (execution?.length
          ? {
              title: 'Par ligne budgétaire',
              bars: execution.map((line) => ({
                key: line.budgetLineId,
                label: `${line.code} — ${line.label}`,
                planned: line.budget,
                spent: line.paid,
              })),
            }
          : null),
      beneficiaries: stats
        ? {
            unique: stats.uniqueBeneficiaries,
            direct: stats.directBeneficiaries,
            indirect: stats.indirectBeneficiaries,
            households: stats.households,
            byGender: data.beneficiaries?.byGender ?? [],
          }
        : data.beneficiaries,
    };
  });
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly tab = signal<DashboardTab>('summary');
  readonly quickCreate = signal<'project' | 'program' | null>(null);
  /** Onglet Finances : répartition par zone ou évolution dans le temps. */
  readonly financeView = signal<'zones' | 'time'>('zones');
  readonly quickProgram = signal('');

  private request?: Subscription;
  private autoSelected = false;

  // -------------------------------------------------------------------------
  // Portefeuille
  // -------------------------------------------------------------------------

  readonly projects = computed(() =>
    this.portfolio
      .projects()
      .filter((project) => project.status !== 'archived')
      .sort((a, b) => a.endDate.localeCompare(b.endDate)),
  );

  readonly current = computed(
    () =>
      this.projects().find((project) => project.id === this.context.activeProject()?.id) ?? null,
  );

  /** Portefeuille d'abord dès qu'il y a plusieurs projets ; le choix de l'utilisateur prime ensuite. */
  private readonly chosenScope = signal<'portfolio' | 'project' | null>(null);
  readonly scope = computed(
    () => this.chosenScope() ?? (this.projects().length > 1 ? 'portfolio' : 'project'),
  );
  readonly scopeSetter = this.chosenScope;

  openProject(id: string): void {
    this.context.selectProject(id);
    this.chosenScope.set('project');
  }

  readonly canCreate = computed(() => this.context.can('module.M01.create'));

  readonly active = computed(
    () => this.projects().filter((project) => project.status === 'active').length,
  );

  readonly lateProjects = computed(() =>
    this.projects().filter((project) => project.status === 'active' && project.endDate < today()),
  );

  readonly projectRows = computed(() =>
    this.projects().map((project) => ({
      project,
      elapsed: elapsedPercent(project.startDate, project.endDate),
      late: project.status === 'active' && project.endDate < today(),
    })),
  );

  // -------------------------------------------------------------------------
  // Lectures du tableau de bord
  // -------------------------------------------------------------------------

  /** Le backend ne renvoie que les sections autorisées : on affiche ce qui est présent. */
  readonly canExecution = computed(() => (this.dashboard()?.activities.total ?? 0) > 0);
  readonly canIndicators = computed(() => (this.dashboard()?.indicators.length ?? 0) > 0);

  readonly pace = computed(() => {
    const rates = this.dashboard()?.rates;
    if (!rates || rates.elapsed === null || rates.physical === null) return null;

    const gap = Math.round(rates.physical - rates.elapsed);
    return {
      gap,
      tone: gap >= 0 ? 'ahead' : gap >= -10 ? 'close' : 'behind',
      label: gap >= 0 ? `En avance de ${gap} pts` : `En retard de ${-gap} pts`,
      physical: Math.round(rates.physical),
      elapsed: Math.round(rates.elapsed),
    };
  });

  readonly cards = computed<readonly Card[]>(() => {
    const data = this.dashboard();
    if (!data) return [];

    const { elapsed, physical, indicators, budget } = data.rates;
    const project = this.current();
    const closed = project?.status === 'completed';
    const out: Card[] = [
      closed
        ? {
            icon: 'clock',
            label: 'Projet clôturé',
            value: 'Clôturé',
            unit: '',
            caption: 'Saisies figées · bilan disponible',
            tone: 'violet',
            ring: 100,
            marker: null,
            link: null,
          }
        : {
            icon: 'clock',
            label: 'Temps écoulé',
            value: percentText(elapsed),
            unit: elapsed === null ? '' : '%',
            caption: project ? deadlineCaption(project.endDate) : '',
            tone: 'violet',
            ring: elapsed,
            marker: null,
            link: null,
          },
    ];

    if (this.canExecution()) {
      out.push({
        icon: 'checklist',
        label: 'Avancement physique',
        value: percentText(physical),
        unit: physical === null ? '' : '%',
        caption: `${data.activities.completed}/${data.activities.total} terminées · ${data.activities.overdue ? data.activities.overdue + ' en retard' : 'aucun retard'}`,
        tone: data.activities.overdue ? 'danger' : paceTone(physical, elapsed),
        ring: physical,
        marker: elapsed,
        link: null,
      });
    }

    if (this.canIndicators()) {
      const measured = data.indicators.filter((item) => item.hasData).length;
      const reached = data.indicators.filter((item) => (item.rate ?? 0) >= 100).length;
      out.push({
        icon: 'target',
        label: 'Atteinte des résultats',
        value: percentText(indicators),
        unit: indicators === null ? '' : '%',
        caption: `${reached} cible(s) atteinte(s) · ${measured}/${data.indicators.length} mesuré(s)`,
        tone: resultTone(indicators),
        ring: indicators,
        marker: null,
        link: null,
      });
    }

    if (data.budget) {
      const { spent, planned, currency, available } = data.budget;
      out.push({
        icon: 'chart',
        label: 'Exécution budgétaire',
        value: percentText(budget),
        unit: budget === null ? '' : '%',
        caption: `${compactMoney(spent, currency)} sur ${compactMoney(planned, currency)}${available !== null ? ' · reste ' + compactMoney(available, currency) : ''}`,
        tone: (budget ?? 0) > 100 ? 'danger' : 'teal',
        ring: budget,
        marker: elapsed,
        link: null,
      });
    }

    if (data.beneficiaries) {
      out.push({
        icon: 'users',
        label: 'Bénéficiaires uniques',
        value: formatNumber(data.beneficiaries.unique),
        unit: '',
        caption: `${formatNumber(data.beneficiaries.households)} ménage(s)`,
        tone: 'teal',
        ring: null,
        marker: null,
        link: null,
      });
    }

    if (data.risks) {
      out.push({
        icon: 'shield',
        label: 'Risques critiques',
        value: String(data.risks.critical),
        unit: '',
        caption: `${data.risks.open} risque(s) ouvert(s)`,
        tone: data.risks.critical ? 'danger' : 'success',
        ring: null,
        marker: null,
        link: null,
      });
    }

    return out;
  });

  indWidth(rate: number | null): number {
    return Math.max(0, Math.min(100, rate ?? 0));
  }

  indTone(rate: number | null): string {
    if (rate === null) return 'none';
    if (rate >= 75) return 'good';
    return rate >= 50 ? 'warn' : 'bad';
  }

  readonly activitySlices = computed<readonly StatusSlice[]>(() => {
    const counts = this.dashboard()?.activities;
    if (!counts) return [];

    const planned = counts.total - counts.completed - counts.inProgress - counts.blocked;
    return [
      { key: 'completed', label: 'Terminées', value: counts.completed, color: '#16a34a' },
      { key: 'progress', label: 'En cours', value: counts.inProgress, color: '#1f5fd6' },
      { key: 'blocked', label: 'Bloquées', value: counts.blocked, color: '#dc2626' },
      { key: 'planned', label: 'Planifiées', value: Math.max(0, planned), color: '#cbd5e1' },
    ];
  });

  // -------------------------------------------------------------------------
  // Points d'attention et échéances
  // -------------------------------------------------------------------------

  readonly attentions = computed<readonly Attention[]>(() => {
    const out: Attention[] = [];
    const data = this.dashboard();

    for (const project of this.lateProjects()) {
      out.push({
        tone: 'danger',
        title: `${project.code} · fin prévue dépassée`,
        detail: `Le projet « ${project.name} » devait se terminer le ${this.shortDate(project.endDate)}.`,
        link: `modules/M01/projets/${project.id}`,
      });
    }

    if (data?.activities.overdue) {
      out.push({
        tone: 'danger',
        title: `${data.activities.overdue} activité(s) en retard`,
        detail: 'Échéance prévue dépassée sans clôture.',
        link: 'modules/M01',
      });
    }

    if (data?.activities.blocked) {
      out.push({
        tone: 'warning',
        title: `${data.activities.blocked} activité(s) bloquée(s)`,
        detail: 'Des actions correctives sont à suivre.',
        link: 'modules/M01',
      });
    }

    if (data?.risks?.critical) {
      out.push({
        tone: 'danger',
        title: `${data.risks.critical} risque(s) critique(s)`,
        detail: 'Probabilité × impact ≥ 16.',
        link: 'modules/M01',
      });
    }

    for (const indicator of data?.indicators.filter((item) => !item.hasData) ?? []) {
      out.push({
        tone: 'info',
        title: `${indicator.code} · aucune mesure validée`,
        detail: indicator.title,
        link: 'modules/M01',
      });
    }

    const order = { danger: 0, warning: 1, info: 2 } as const;
    return out.sort((a, b) => order[a.tone] - order[b.tone]).slice(0, 8);
  });

  readonly attentionCounts = computed(() => ({
    danger: this.attentions().filter((item) => item.tone === 'danger').length,
    warning: this.attentions().filter((item) => item.tone === 'warning').length,
  }));

  /** Fins de projet dans les 45 prochains jours (les jalons arriveront avec M5). */
  readonly upcoming = computed(() => {
    const now = today();
    const limit = addDays(now, 45);

    return this.projects()
      .filter((project) => project.endDate >= now && project.endDate <= limit)
      .map((project) => ({
        date: project.endDate,
        label: project.name,
        kind: 'Fin de projet',
        detail: project.code,
      }))
      .slice(0, 6);
  });

  // -------------------------------------------------------------------------
  // Onglets
  // -------------------------------------------------------------------------

  readonly tabs = computed<readonly TabItem[]>(() => {
    const data = this.dashboard();
    const total = this.attentions().length;
    const out: TabItem[] = [
      {
        id: 'summary',
        icon: 'grid',
        label: 'Synthèse',
        badge: total ? String(total) : '',
        tone: this.attentionCounts().danger ? 'danger' : total ? 'warning' : 'neutral',
      },
    ];

    if (this.canExecution()) {
      const overdue = data?.activities.overdue ?? 0;
      out.push({
        id: 'execution',
        icon: 'checklist',
        label: 'Exécution',
        badge: overdue ? `${overdue} en retard` : '',
        tone: overdue ? 'danger' : 'neutral',
      });
    }

    if (this.canIndicators()) {
      const measured = data?.indicators.filter((item) => item.hasData).length ?? 0;
      const count = data?.indicators.length ?? 0;
      out.push({
        id: 'results',
        icon: 'target',
        label: 'Résultats',
        badge: `${measured}/${count}`,
        tone: measured < count ? 'warning' : 'success',
      });
    }

    if (data?.budget) {
      const rate = data.budget.rate;
      out.push({
        id: 'finance',
        icon: 'chart',
        label: 'Finances',
        badge: rate === null ? '' : `${formatNumber(rate)} %`,
        tone: (rate ?? 0) > 100 ? 'danger' : 'neutral',
      });
    }

    if (data?.risks) {
      const critical = data.risks.critical;
      out.push({
        id: 'risks',
        icon: 'shield',
        label: 'Risques',
        badge: critical ? `${critical} critique(s)` : '',
        tone: critical ? 'danger' : 'neutral',
      });
    }

    out.push({
      id: 'agenda',
      icon: 'calendar',
      label: 'Échéances et portefeuille',
      badge: this.upcoming().length ? String(this.upcoming().length) : '',
      tone: 'neutral',
    });

    return out;
  });

  readonly activeTab = computed(() =>
    this.tabs().some((item) => item.id === this.tab()) ? this.tab() : 'summary',
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());

    // Recharge à chaque changement d'organisation, d'utilisateur ou de projet actif.
    effect(() => {
      this.context.organization();
      this.context.user();
      this.context.activeProject();
      untracked(() => this.refresh());
    });

    // Sélectionne d'office un projet en cours à l'arrivée sur la page.
    effect(() => {
      const projects = this.projects();
      if (this.autoSelected || !projects.length || this.context.activeProject()) return;

      this.autoSelected = true;
      const preferred = projects.find((project) => project.status === 'active') ?? projects[0]!;
      untracked(() => this.context.selectProject(preferred.id));
    });
  }

  refresh(): void {
    // Une réponse tardive d'un autre projet est écartée par cette annulation.
    this.request?.unsubscribe();
    this.rawDashboard.set(null);
    this.execution.set(null);
    this.beneficiaryStats.set(null);
    this.loadError.set('');

    const project = this.context.activeProject();
    if (!project) return;

    this.loading.set(true);
    const optional = <T>(allowed: boolean, source: () => Observable<T>) =>
      allowed ? source().pipe(catchError(() => of(null))) : of(null);

    this.request = forkJoin({
      dashboard: this.api.projectDashboard(project.id),
      execution: optional(this.session.has('finance:read'), () =>
        this.expensesApi.budgetExecution(project.id),
      ),
      stats: optional(this.session.has('beneficiary:stats_unique'), () =>
        this.beneficiaryApi.stats(project.id),
      ),
    }).subscribe({
      next: (value) => {
        this.execution.set(value.execution);
        this.beneficiaryStats.set(value.stats);
        this.rawDashboard.set(value.dashboard);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.loadError.set(ApiError.from(error).message);
      },
    });
  }

  reload(): void {
    this.context.load();
    this.refresh();
  }

  moveTab(event: KeyboardEvent): void {
    const ids = this.tabs().map((item) => item.id);
    const index = ids.indexOf(this.activeTab());
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;

    event.preventDefault();
    this.tab.set(ids[(index + step + ids.length) % ids.length]!);
    (event.currentTarget as HTMLElement).querySelector<HTMLElement>(`#tab-${this.tab()}`)?.focus();
  }

  openCreate(): void {
    this.quickProgram.set('');
    this.quickCreate.set('project');
  }

  closeCreate(): void {
    this.quickCreate.set(null);
    this.portfolio.refresh();
  }

  // -------------------------------------------------------------------------
  // Formatage pour le gabarit
  // -------------------------------------------------------------------------

  format(value: number | null, digits = 0): string {
    return formatNumber(value, digits);
  }

  money(value: number, currency: string): string {
    return money(value, currency);
  }

  width(value: number | null): number {
    return value === null ? 0 : Math.min(100, Math.max(0, value));
  }

  daysLeft(value: string): number {
    return daysBetween(today(), value);
  }

  shortDate(value: string): string {
    return new Intl.DateTimeFormat('fr', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  dayMonth(value: string): string {
    return new Intl.DateTimeFormat('fr', {
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  statusTone(status: ProjectStatus): 'success' | 'warning' | 'neutral' {
    if (status === 'active') return 'success';
    if (status === 'on_hold' || status === 'submitted') return 'warning';
    return 'neutral';
  }
}

function percentText(value: number | null): string {
  return value === null ? '—' : formatNumber(value);
}

function paceTone(value: number | null, elapsed: number | null): KpiTone {
  if (value === null || elapsed === null) return 'primary';
  if (value >= elapsed - 5) return 'success';
  return value >= elapsed - 15 ? 'warning' : 'danger';
}

function resultTone(value: number | null): KpiTone {
  if (value === null) return 'primary';
  if (value >= 75) return 'success';
  return value >= 50 ? 'warning' : 'danger';
}

function deadlineCaption(endDate: string): string {
  const left = daysBetween(today(), endDate);
  return left >= 0 ? `${left} jours avant l’échéance` : 'Échéance dépassée';
}

function elapsedPercent(start: string, end: string): number {
  const span = Date.parse(end) - Date.parse(start);
  if (!(span > 0)) return 0;
  return Math.min(100, Math.max(0, ((Date.now() - Date.parse(start)) / span) * 100));
}

function addDays(date: string, count: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + count);
  return result.toISOString().slice(0, 10);
}

/** Lecture budgétaire depuis les dépenses : dépensé = payé, engagé = validé non payé. */
function budgetFromExecution(lines: readonly BudgetLineExecution[]): BudgetView {
  const currency = lines[0]?.currency ?? 'XOF';
  const same = lines.filter((line) => line.currency === currency);
  const sum = (pick: (line: BudgetLineExecution) => number) =>
    same.reduce((total, line) => total + pick(line), 0);
  const planned = sum((line) => line.budget);
  const spent = sum((line) => line.paid);

  return {
    currency,
    planned,
    committed: sum((line) => line.committed),
    spent,
    pending: sum((line) => line.pending),
    available: sum((line) => line.available),
    rate: planned > 0 ? (spent / planned) * 100 : null,
    received: null,
  };
}
