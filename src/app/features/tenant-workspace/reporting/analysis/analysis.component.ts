import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { localToday } from '../../../../shared/utils/local-date';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { catchError, of } from 'rxjs';
import { apiNumber, ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type {
  DashboardBreakdownView,
  DashboardSectionView,
  DashboardSeriesView,
} from '../../home/dashboard/dashboard-api.model';
import type { TrendLine, TrendView } from '../../home/dashboard/project-dashboard.model';
import { TrendChartComponent } from '../../home/charts/trend-chart/trend-chart.component';
import {
  DIMENSIONS,
  DIMENSION_CODES,
  VALUE_LABELS,
  formatAmount,
  formatNumber,
  type AnalysisFilter,
  type Bar,
  type Dimension,
  type IndicatorRow,
  type Tile,
} from '../reporting-api.model';
import { ReportingApiService } from '../reporting-api.service';
import type { BudgetLineExecution } from '../../accounting/expenses-api.model';
import { ExpensesApiService } from '../../accounting/expenses-api.service';

type IndicatorSort = 'weakest' | 'strongest' | 'code';
type Section = 'overview' | 'budget' | 'indicators';

/**
 * Analyse consolidée sur un ou plusieurs projets : chiffres clés, répartitions au choix,
 * dynamique mensuelle et atteinte des indicateurs. Tous les chiffres sont calculés par
 * le serveur à partir des données validées.
 */
@Component({
  selector: 'binov-analysis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablePagerComponent, PageSizeComponent, NzButtonModule, TrendChartComponent],
  templateUrl: './analysis.component.html',
  styleUrls: ['../../workspace-common.scss', './analysis.scss'],
})
export class AnalysisComponent {
  readonly indicatorPager = paginate(() => this.sortedIndicators());
  readonly filter = input.required<AnalysisFilter>();

  private readonly api = inject(ReportingApiService);
  private readonly session = inject(AuthSessionService);
  private readonly expenses = inject(ExpensesApiService);

  /** Exécution par ligne budgétaire, quand le périmètre est un seul projet. */
  readonly execution = signal<readonly BudgetLineExecution[]>([]);
  readonly canExecution = computed(
    () => this.session.has('finance:read') || this.session.has('dashboard:budget:read'),
  );
  readonly executionTotals = computed(() => {
    const lines = this.execution();
    const sum = (pick: (line: BudgetLineExecution) => number) =>
      lines.reduce((total, line) => total + (pick(line) || 0), 0);
    const budget = sum((line) => line.budget);
    const paid = sum((line) => line.paid);
    return {
      budget,
      committed: sum((line) => line.committed),
      paid,
      pending: sum((line) => line.pending),
      available: sum((line) => line.available),
      rate: budget ? Math.round((paid / budget) * 1000) / 10 : 0,
      currency: lines[0]?.currency ?? 'XOF',
    };
  });
  readonly formatAmount = formatAmount;

  readonly dimensions = DIMENSIONS;
  readonly dimensionCodes = DIMENSION_CODES;
  readonly formatNumber = formatNumber;

  readonly overview = signal<DashboardSectionView | null>(null);
  readonly breakdown = signal<DashboardBreakdownView | null>(null);
  readonly series = signal<DashboardSeriesView | null>(null);
  readonly indicators = signal<readonly IndicatorRow[]>([]);
  readonly dimension = signal<Dimension>('ACTIVITY_STATUS');
  readonly indicatorSort = signal<IndicatorSort>('weakest');
  readonly loading = signal(false);
  readonly error = signal('');
  readonly exporting = signal(false);

  /** Onglet du panneau de détail. */
  readonly section = signal<Section>('overview');
  /** Onglet réellement affiché : revient à la vue d'ensemble si l'onglet choisi n'existe plus
   * (budget d'un seul projet, indicateurs soumis à permission). */
  readonly currentSection = computed<Section>(() => {
    const section = this.section();
    if (section === 'budget' && !this.execution().length) return 'overview';
    if (section === 'indicators' && !this.canIndicators()) return 'overview';
    return section;
  });

  readonly canTrend = computed(() => this.session.has('dashboard:trend:read'));
  readonly canIndicators = computed(() => this.session.has('dashboard:indicator:read'));
  readonly canExport = computed(() => this.session.has('dashboard:export:create'));

  readonly tiles = computed<readonly Tile[]>(() => {
    const overview = this.overview();
    if (!overview) return [];
    const value = (metric: string) =>
      apiNumber(overview.metrics.find((item) => item.metric === metric)?.value ?? null);
    const has = (metric: string) => overview.metrics.some((item) => item.metric === metric);
    const rate = (part: number | null, total: number | null) =>
      part !== null && total ? Math.round((part / total) * 1000) / 10 : null;

    const tiles: Tile[] = [
      {
        label: 'Projets actifs',
        value: formatNumber(value('ACTIVE_PROJECT_COUNT')),
        caption: `sur ${formatNumber(value('PROJECT_COUNT'))} dans le périmètre`,
        tone: 'blue',
        rate: null,
      },
    ];

    if (has('ACTIVITIES_TOTAL')) {
      const done = value('ACTIVITIES_COMPLETED');
      const total = value('ACTIVITIES_TOTAL');
      const late = value('ACTIVITIES_DELAYED') ?? 0;
      tiles.push({
        label: 'Activités terminées',
        value: `${formatNumber(done)} / ${formatNumber(total)}`,
        caption: late ? `${formatNumber(late)} en retard` : 'aucune en retard',
        tone: late ? 'amber' : 'green',
        rate: rate(done, total),
      });
    }

    if (has('BUDGET_PLANNED')) {
      const planned = value('BUDGET_PLANNED');
      const allocated = value('BUDGET_ALLOCATED');
      const spent = value('BUDGET_SPENT') ?? 0;
      // Le serveur compte l'engagé paiements compris ; on affiche le reste à payer, comme le
      // tableau par ligne.
      const committed = Math.max(0, (value('BUDGET_COMMITTED') ?? 0) - spent);
      // Le taux se lit sur ce qui est réparti en lignes ; le budget global du projet est rappelé.
      const base = allocated || planned;
      const rest = allocated && planned && planned > allocated ? planned - allocated : 0;
      tiles.push({
        label: 'Budget payé',
        value: formatAmount(spent),
        caption:
          `engagé non payé ${formatAmount(committed)} · sur ${formatAmount(base)} budgétés` +
          (rest ? ` (${formatAmount(rest)} du projet non encore répartis)` : ''),
        tone: 'violet',
        rate: rate(spent, base),
      });
    }

    if (has('BENEFICIARIES_UNIQUE')) {
      tiles.push({
        label: 'Bénéficiaires uniques',
        value: formatNumber(value('BENEFICIARIES_UNIQUE')),
        caption: 'comptés une seule fois',
        tone: 'green',
        rate: null,
      });
    }

    if (has('RISKS_OPEN')) {
      const critical = value('RISKS_CRITICAL') ?? 0;
      tiles.push({
        label: 'Risques ouverts',
        value: formatNumber(value('RISKS_OPEN')),
        caption: critical ? `dont ${formatNumber(critical)} critique(s)` : 'aucun critique',
        tone: critical ? 'red' : 'blue',
        rate: null,
      });
    }

    if (has('RECOMMENDATIONS_OPEN')) {
      tiles.push({
        label: 'Recommandations à suivre',
        value: formatNumber(value('RECOMMENDATIONS_OPEN')),
        caption: `issues de ${formatNumber(value('EVALUATIONS_TOTAL'))} évaluation(s)`,
        tone: 'violet',
        rate: null,
      });
    }

    return tiles;
  });

  readonly bars = computed<readonly Bar[]>(() => {
    const items = this.breakdown()?.items ?? [];
    const values = items.map((item) => ({
      key: item.key,
      label: VALUE_LABELS[item.label] ?? VALUE_LABELS[item.key] ?? item.label,
      value: apiNumber(item.value) ?? 0,
    }));
    const total = values.reduce((sum, item) => sum + item.value, 0);
    return values
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)
      .map((item) => ({ ...item, share: total ? (item.value / total) * 100 : 0 }));
  });

  readonly barsAreAmounts = computed(() => this.dimension() === 'ZONE');

  readonly trend = computed<TrendView | null>(() => {
    const series = this.series();
    if (!series) return null;

    // Les points arrivent mois par mois : on les cumule pour lire une progression.
    const line = (metric: string, label: string, tone: TrendLine['tone']): TrendLine | null => {
      let total = 0;
      const points = (series.series.find((item) => item.metric === metric)?.points ?? []).map(
        (point) => ({ period: point.period, value: (total += apiNumber(point.value) ?? 0) }),
      );
      return points.length && total > 0 ? { key: metric, label, tone, points } : null;
    };

    const lines = [
      line('ACTIVITIES_COMPLETED', 'Activités terminées', 'success'),
      line('INTERVENTIONS_VALIDATED', 'Interventions validées', 'primary'),
      line('BENEFICIARIES_VALIDATED', 'Bénéficiaires servis', 'warning'),
    ].filter((item): item is TrendLine => item !== null);

    if (!lines.length) return null;
    return {
      title: 'Dynamique de réalisation',
      subtitle: 'Cumul mensuel, données validées uniquement',
      unit: 'count',
      todayPeriod: new Date().toISOString().slice(0, 7),
      lines,
    };
  });

  readonly sortedIndicators = computed(() => {
    const rows = [...this.indicators()];
    switch (this.indicatorSort()) {
      case 'weakest':
        return rows.sort((a, b) => (a.rate ?? -1) - (b.rate ?? -1));
      case 'strongest':
        return rows.sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));
      default:
        return rows.sort((a, b) => a.code.localeCompare(b.code));
    }
  });

  readonly indicatorSummary = computed(() => {
    const measured = this.indicators().filter((row) => row.rate !== null);
    return {
      total: this.indicators().length,
      measured: measured.length,
      onTrack: measured.filter((row) => (row.rate ?? 0) >= 80).length,
      behind: measured.filter((row) => (row.rate ?? 0) < 50).length,
    };
  });

  constructor() {
    effect(() => {
      const filter = this.filter();
      untracked(() => this.load(filter));
    });
  }

  chooseDimension(dimension: Dimension): void {
    this.dimension.set(dimension);
    this.loadBreakdown(this.filter());
  }

  barValue(bar: Bar): string {
    return this.barsAreAmounts() ? formatAmount(bar.value) : formatNumber(bar.value);
  }

  /** Niveau de lecture d'un taux d'atteinte : en bonne voie, à surveiller, en retard. */
  level(rate: number | null): 'good' | 'watch' | 'late' | 'none' {
    if (rate === null) return 'none';
    if (rate >= 80) return 'good';
    return rate >= 50 ? 'watch' : 'late';
  }

  levelLabel(level: string | null): string {
    return level ? (VALUE_LABELS[level] ?? level) : '';
  }

  exportCsv(): void {
    this.exporting.set(true);
    this.api.exportAnalysis(this.filter(), 'overview').subscribe({
      next: (blob) => {
        this.exporting.set(false);
        save(blob, `analyse-${localToday()}.csv`);
      },
      error: (error: unknown) => {
        this.exporting.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private load(filter: AnalysisFilter): void {
    this.loading.set(true);
    this.error.set('');

    this.api.overview(filter).subscribe({
      next: (overview) => {
        this.loading.set(false);
        this.overview.set(overview);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.overview.set(null);
        this.error.set(ApiError.from(error).message);
      },
    });

    this.loadBreakdown(filter);

    // Exécution par ligne : lisible pour un seul projet à la fois.
    this.execution.set([]);
    if (this.canExecution() && filter.projectIds.length === 1) {
      this.expenses
        .budgetExecution(filter.projectIds[0]!)
        .pipe(catchError(() => of([] as BudgetLineExecution[])))
        .subscribe((lines) => this.execution.set(lines));
    }

    // Tendance et indicateurs sont des compléments : une permission absente ne bloque rien.
    if (this.canTrend()) {
      this.api
        .series(filter)
        .pipe(catchError(() => of(null)))
        .subscribe((series) => this.series.set(series));
    }
    if (this.canIndicators()) {
      this.api
        .indicators(filter)
        .pipe(catchError(() => of([] as IndicatorRow[])))
        .subscribe((rows) => this.indicators.set(rows));
    }
  }

  private loadBreakdown(filter: AnalysisFilter): void {
    this.api
      .breakdown(filter, this.dimension())
      .pipe(catchError(() => of(null)))
      .subscribe((breakdown) => this.breakdown.set(breakdown));
  }
}

function save(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
