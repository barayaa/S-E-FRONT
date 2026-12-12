import { localToday } from '../../../../shared/utils/local-date';
import { apiNumber } from '../../../../core/models/api-response';
import type {
  ApiActivityDetails,
  ApiBeneficiaryDetails,
  ApiBudgetDetails,
  ApiIndicatorDetails,
  ApiProjectSummary,
  ApiRiskDetails,
  DashboardBreakdownView,
  DashboardSectionView,
  DashboardSeriesView,
} from './dashboard-api.model';

/**
 * Modèle de restitution du tableau de bord projet, construit à partir des sections M6
 * du backend (`/api/v1/dashboards/projects/{id}`, `/series`, `/breakdown`).
 * Les composants graphiques ne connaissent que ce modèle.
 */
export type SeriesTone = 'primary' | 'success' | 'warning' | 'muted';
export interface TrendLine {
  readonly key: string;
  readonly label: string;
  readonly tone: SeriesTone;
  readonly dashed?: boolean;
  readonly points: readonly { readonly period: string; readonly value: number }[];
}
export interface TrendView {
  readonly title: string;
  readonly subtitle: string;
  readonly unit: 'currency' | 'count';
  readonly currency?: string;
  readonly lines: readonly TrendLine[];
  readonly todayPeriod: string;
}
export interface IndicatorPoint {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly rate: number | null;
  readonly realised: number | null;
  readonly target: number | null;
  readonly hasData: boolean;
}
export interface BudgetView {
  readonly currency: string;
  readonly planned: number;
  readonly committed: number | null;
  readonly spent: number;
  readonly pending: number;
  readonly available: number | null;
  readonly rate: number | null;
  readonly received: number | null;
}
export interface BreakdownBar {
  readonly key: string;
  readonly label: string;
  readonly planned: number;
  readonly spent: number | null;
}
export interface RiskView {
  readonly open: number;
  readonly critical: number;
  readonly high: number;
  readonly medium: number;
  readonly low: number;
  readonly heatmap: readonly {
    readonly probability: number;
    readonly impact: number;
    readonly count: number;
  }[];
}
export interface BeneficiaryView {
  readonly unique: number;
  readonly direct: number;
  readonly indirect: number;
  readonly households: number;
  readonly byGender: readonly { readonly label: string; readonly value: number }[];
}
export interface ActivityCounts {
  readonly total: number;
  readonly planned: number;
  readonly inProgress: number;
  readonly completed: number;
  readonly blocked: number;
  readonly overdue: number;
}
export interface ProjectDashboard {
  readonly source: 'api';
  /** Quatre lectures distinctes, jamais fusionnées en un score : temps, physique, résultats, finances. */
  readonly rates: {
    readonly elapsed: number | null;
    readonly physical: number | null;
    readonly indicators: number | null;
    readonly budget: number | null;
  };
  readonly activities: ActivityCounts;
  readonly indicators: readonly IndicatorPoint[];
  readonly budget: BudgetView | null;
  readonly breakdown: { readonly title: string; readonly bars: readonly BreakdownBar[] } | null;
  readonly trend: TrendView | null;
  /** Prévu, engagé et dépensé cumulés par mois (série `BUDGET_*` du serveur). */
  readonly budgetTrend: TrendView | null;
  readonly risks: RiskView | null;
  readonly beneficiaries: BeneficiaryView | null;
}

const todayIso = (): string => localToday();
const monthOf = (date: string): string => date.slice(0, 7);
const mean = (values: readonly number[]): number | null =>
  values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;

export function elapsedRate(
  start: string | null | undefined,
  end: string | null | undefined,
  today = todayIso(),
): number | null {
  if (!start || !end) return null;
  const span = Date.parse(end) - Date.parse(start);
  if (!(span > 0)) return null;
  return Math.min(100, Math.max(0, ((Date.parse(today) - Date.parse(start)) / span) * 100));
}

const num = (value: unknown): number => apiNumber(value) ?? 0;

/** Adapte les sections M6 du backend au modèle de restitution. */
export function mapApiDashboard(
  section: DashboardSectionView,
  series: DashboardSeriesView | null,
  zones: DashboardBreakdownView | null,
): ProjectDashboard {
  const details = section.details as Partial<{
    project: ApiProjectSummary;
    activities: ApiActivityDetails;
    indicators: readonly ApiIndicatorDetails[];
    budget: ApiBudgetDetails;
    risks: ApiRiskDetails;
    beneficiaries: ApiBeneficiaryDetails;
  }>;
  const project = details.project;
  const activities = details.activities;
  const indicators: IndicatorPoint[] = (details.indicators ?? []).map((item) => ({
    id: item.id,
    code: item.code,
    title: item.title,
    rate: apiNumber(item.achievementRate),
    realised: apiNumber(item.realised),
    target: apiNumber(item.target),
    // Un indicateur sans mesure validée n'est pas « mesuré », même si son réalisé vaut 0.
    hasData:
      item.validatedCount != null ? item.validatedCount > 0 : apiNumber(item.realised) !== null,
  }));
  const rawBudget = details.budget;
  const budget: BudgetView | null =
    rawBudget && apiNumber(rawBudget.planned) !== null
      ? {
          currency: Object.keys(rawBudget.currencies ?? {})[0] ?? project?.currency ?? 'XOF',
          planned: num(rawBudget.planned),
          committed: apiNumber(rawBudget.committed),
          spent: num(rawBudget.spent),
          pending: 0,
          available: apiNumber(rawBudget.available),
          rate: apiNumber(rawBudget.utilizationRate),
          received: null,
        }
      : null;
  const now = todayIso();
  const cumulative = (metric: string) => {
    let total = 0;
    return (series?.series.find((item) => item.metric === metric)?.points ?? []).map((point) => ({
      period: point.period,
      value: (total += num(point.value)),
    }));
  };
  const done = cumulative('ACTIVITIES_COMPLETED');
  const interventions = cumulative('INTERVENTIONS_VALIDATED');
  const trend: TrendView | null =
    done.length || interventions.length
      ? {
          title: 'Dynamique de réalisation',
          subtitle: 'Cumul mensuel des activités terminées et des interventions validées',
          unit: 'count',
          todayPeriod: monthOf(now),
          lines: [
            ...(done.length
              ? [
                  {
                    key: 'done',
                    label: 'Activités terminées',
                    tone: 'success' as const,
                    points: done,
                  },
                ]
              : []),
            ...(interventions.length
              ? [
                  {
                    key: 'interventions',
                    label: 'Interventions validées',
                    tone: 'primary' as const,
                    points: interventions,
                  },
                ]
              : []),
          ],
        }
      : null;
  const budgetTrend = toBudgetTrend(series, budget?.currency ?? project?.currency ?? 'XOF', now);
  const risks = details.risks;
  const beneficiaries = details.beneficiaries;
  const quantitative = indicators
    .filter((item) => item.rate !== null)
    .map((item) => Math.min(100, Math.max(0, item.rate!)));
  return {
    source: 'api',
    rates: {
      elapsed: elapsedRate(project?.startDate, project?.endDate),
      physical: apiNumber(activities?.executionRate),
      indicators: mean(quantitative),
      budget: budget?.rate ?? null,
    },
    activities: {
      total: num(activities?.total),
      planned: num(activities?.planned),
      inProgress: num(activities?.inProgress) + num(activities?.delayed),
      completed: num(activities?.completed),
      blocked: num(activities?.blocked),
      overdue: num(activities?.overdue),
    },
    indicators,
    budget,
    trend,
    budgetTrend,
    breakdown: zones?.items.length
      ? {
          title: 'Budget par zone d’intervention',
          bars: zones.items.map((item) => ({
            key: item.key,
            label: item.label,
            planned: num(item.value),
            spent: null,
          })),
        }
      : null,
    risks: risks
      ? {
          open: num(risks.open),
          critical: num(risks.critical),
          high: num(risks.high),
          medium: num(risks.medium),
          low: num(risks.low),
          heatmap: risks.heatmap ?? [],
        }
      : null,
    beneficiaries: beneficiaries
      ? {
          unique: num(beneficiaries.unique),
          direct: num(beneficiaries.direct),
          indirect: num(beneficiaries.indirect),
          households: num(beneficiaries.households),
          byGender: Object.entries(beneficiaries.byGender ?? {}).map(([label, value]) => ({
            label,
            value: num(value),
          })),
        }
      : null,
  };
}

/**
 * Courbe budgétaire d'un projet. Le serveur renvoie des cumuls (pas de nouveau cumul ici)
 * et additionne les montants sans tenir compte des devises : on ne l'affiche donc que pour
 * un seul projet, dans sa devise. Masquée tant que rien n'est engagé ni dépensé, car une
 * ligne « prévu » seule n'apprend rien.
 */
function toBudgetTrend(
  series: DashboardSeriesView | null,
  currency: string,
  today: string,
): TrendView | null {
  // Une série par devise depuis B54 : on prend celle du projet (repli : unité générique).
  const pick = (metric: string) =>
    series?.series.find((item) => item.metric === metric && item.unit === currency) ??
    series?.series.find((item) => item.metric === metric && item.unit === 'currency');
  const points = (metric: string) =>
    (pick(metric)?.points ?? []).map((point) => ({
      period: point.period,
      value: num(point.value),
    }));
  const hasValue = (list: readonly { value: number }[]) => list.some((point) => point.value > 0);

  const planned = points('BUDGET_PLANNED');
  const committed = points('BUDGET_COMMITTED');
  const spent = points('BUDGET_SPENT');
  if (!hasValue(committed) && !hasValue(spent)) return null;

  const lines: TrendLine[] = [
    { key: 'planned', label: 'Budget prévu', tone: 'muted', dashed: true, points: planned },
    { key: 'committed', label: 'Engagé (cumul)', tone: 'warning', points: committed },
    { key: 'spent', label: 'Dépensé validé (cumul)', tone: 'success', points: spent },
  ];

  return {
    title: 'Évolution du budget',
    subtitle: `Cumul mensuel, en ${currency}`,
    unit: 'currency',
    currency,
    todayPeriod: monthOf(today),
    lines: lines.filter((line) => line.points.length),
  };
}
