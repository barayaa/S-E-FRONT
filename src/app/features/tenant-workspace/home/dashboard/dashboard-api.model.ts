/**
 * Contrat M6 du backend S&E (`com.ong.se.dashboard.api.dto`), recopié tel quel.
 * Source : S-E-BACKEND/src/main/java/com/ong/se/dashboard/api/dto/*.java.
 * Les taux (`achievementRate`, `executionRate`, `utilizationRate`) sont exprimés en pourcentage (0–100+).
 */
export interface DashboardScopeView {
  readonly organizationId: string | null;
  readonly projectIds: readonly string[] | null;
  readonly zoneIds: readonly string[] | null;
  readonly componentIds: readonly string[] | null;
  readonly donorId: string | null;
  readonly statuses: readonly string[] | null;
  readonly indicatorLevels: readonly string[] | null;
  readonly groupBy: string | null;
}
export interface DashboardPeriodView {
  readonly from: string | null;
  readonly to: string | null;
  readonly granularity: string | null;
  readonly label: string | null;
}
export interface MetricView {
  readonly metric: string;
  readonly period: string | null;
  readonly unit: string | null;
  readonly value: number | null;
  readonly numerator: number | null;
  readonly denominator: number | null;
  readonly source: string | null;
  readonly updatedAt: string | null;
  readonly validationStatus: string | null;
  readonly sourceStatus: string | null;
}
export interface DashboardSectionView {
  readonly section: string;
  readonly profile: string;
  readonly sourceStatus: string;
  readonly scope: DashboardScopeView;
  readonly period: DashboardPeriodView;
  readonly metrics: readonly MetricView[];
  readonly details: Readonly<Record<string, unknown>>;
  readonly generatedAt: string;
}
export interface SeriesPoint {
  readonly period: string;
  readonly periodStart: string | null;
  readonly periodEnd: string | null;
  readonly value: number | null;
  readonly numerator: number | null;
  readonly denominator: number | null;
}
export interface DashboardSeries {
  readonly metric: string;
  readonly unit: string | null;
  readonly source: string | null;
  readonly sourceStatus: string | null;
  readonly points: readonly SeriesPoint[];
}
export interface DashboardSeriesView {
  readonly section: string;
  readonly profile: string;
  readonly sourceStatus: string;
  readonly scope: DashboardScopeView;
  readonly period: DashboardPeriodView;
  readonly series: readonly DashboardSeries[];
  readonly generatedAt: string;
}
export interface BreakdownItem {
  readonly key: string;
  readonly label: string;
  readonly unit: string | null;
  readonly value: number | null;
  readonly numerator: number | null;
  readonly denominator: number | null;
  readonly attributes: Readonly<Record<string, unknown>>;
}
export interface DashboardBreakdownView {
  readonly section: string;
  readonly profile: string;
  readonly sourceStatus: string;
  readonly scope: DashboardScopeView;
  readonly period: DashboardPeriodView;
  readonly dimension: string;
  readonly items: readonly BreakdownItem[];
  readonly generatedAt: string;
}
export interface DashboardProfileView {
  readonly profile: string;
  readonly roles: readonly string[];
  readonly sections: readonly string[];
  readonly permissions: readonly string[];
  readonly scope: DashboardScopeView;
  readonly generatedAt: string;
}

/** Formes des `details` de la section projet (DashboardService#projectDashboard). */
export interface ApiActivityDetails {
  readonly total: number;
  readonly planned: number;
  readonly inProgress: number;
  readonly delayed: number;
  readonly completed: number;
  readonly blocked: number;
  readonly overdue: number;
  readonly executionRate: number | null;
}
export interface ApiIndicatorDetails {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly level: string | null;
  readonly unit: string | null;
  readonly direction: string;
  readonly target: number | null;
  readonly realised: number | null;
  readonly achievementRate: number | null;
  /** Mesures validées retenues ; 0 : indicateur pas encore mesuré. */
  readonly validatedCount?: number | null;
}
export interface ApiBudgetDetails {
  readonly planned: number | null;
  readonly committed: number | null;
  readonly spent: number | null;
  readonly available: number | null;
  readonly utilizationRate: number | null;
  readonly lineCount: number;
  readonly currencies: Readonly<Record<string, Readonly<Record<string, number>>>>;
}
export interface ApiRiskDetails {
  readonly total: number;
  readonly open: number;
  readonly critical: number;
  readonly high: number;
  readonly medium: number;
  readonly low: number;
  readonly overdueMitigations: number;
  readonly heatmap: readonly {
    readonly probability: number;
    readonly impact: number;
    readonly count: number;
  }[];
}
export interface ApiBeneficiaryDetails {
  readonly unique: number;
  readonly direct: number;
  readonly indirect: number;
  readonly households: number;
  readonly interventions: number;
  readonly validatedInterventions: number;
  readonly byGender: Readonly<Record<string, number>>;
  readonly byAge: Readonly<Record<string, number>>;
}
export interface ApiProjectSummary {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: string | null;
  readonly budgetAmount: number | null;
  readonly currency: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
}

/** Filtres acceptés en query string par `/api/v1/dashboards/*` (DashboardController#filter). */
export interface DashboardQuery {
  readonly projectIds?: readonly string[];
  readonly from?: string;
  readonly to?: string;
  readonly regionIds?: readonly string[];
  readonly componentIds?: readonly string[];
  readonly groupBy?:
    | 'PROJECT'
    | 'ZONE'
    | 'PROJECT_STATUS'
    | 'ACTIVITY_STATUS'
    | 'RISK_CRITICALITY'
    | 'BENEFICIARY_GENDER'
    | 'BENEFICIARY_AGE'
    | 'INDICATOR_LEVEL';
  readonly donorId?: string;
  readonly statuses?: readonly string[];
  readonly indicatorLevels?: readonly string[];
  readonly zoneLevel?: string;
  readonly granularity?: 'DAY' | 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR';
  readonly indicatorIds?: readonly string[];
  readonly profile?: string;
}
