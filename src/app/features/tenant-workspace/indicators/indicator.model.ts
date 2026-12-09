export const INDICATOR_KINDS = {
  quantity: 'Quantitatif',
  percentage: 'Pourcentage',
  ratio: 'Ratio',
  qualitative: 'Qualitatif',
} as const;
export type IndicatorKind = keyof typeof INDICATOR_KINDS;
export type Aggregation = 'latest' | 'sum' | 'average' | 'weighted';
export const AGGREGATIONS: Record<Aggregation, string> = {
  latest: 'Dernière valeur validée',
  sum: 'Somme des périodes',
  average: 'Moyenne des périodes',
  weighted: 'Rapport des sommes',
};
export const FREQUENCIES = {
  monthly: 'Mensuelle',
  quarterly: 'Trimestrielle',
  annual: 'Annuelle',
  ad_hoc: 'Ponctuelle',
} as const;
export interface IndicatorTarget {
  readonly date: string;
  readonly value: number | null;
  readonly text: string;
}
export interface IndicatorInformation {
  readonly code: string;
  readonly name: string;
  readonly definition: string;
  readonly kind: IndicatorKind;
  readonly unitId: string;
  readonly typeId: string;
  readonly aggregation: Aggregation;
  readonly calculation: string;
  readonly direction: 'increase' | 'decrease';
  readonly frequency: keyof typeof FREQUENCIES;
  readonly source: string;
  readonly responsibleId: string;
  readonly baseline: number | null;
  readonly baselineText: string;
  readonly baselineDate: string;
  readonly target: number | null;
  readonly targetText: string;
  readonly intermediateTargets: readonly IndicatorTarget[];
  readonly disaggregations: readonly string[];
}
export interface IndicatorEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}
export interface Indicator extends IndicatorInformation {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly history: readonly IndicatorEvent[];
}
export type MeasurementStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'superseded';
export const MEASUREMENT_STATUSES: Record<MeasurementStatus, string> = {
  draft: 'Brouillon',
  submitted: 'À valider',
  approved: 'Validée',
  rejected: 'À corriger',
  superseded: 'Remplacée',
};
export interface MeasurementAttachment {
  readonly name: string;
  readonly mime: string;
  readonly size: number;
  readonly dataUrl: string;
}
export interface MeasurementInput {
  readonly startDate: string;
  readonly endDate: string;
  readonly value: number | null;
  readonly text: string;
  readonly numerator: number | null;
  readonly denominator: number | null;
  readonly source: string;
  readonly notes: string;
  readonly attachments: readonly MeasurementAttachment[];
  readonly breakdown: readonly {
    readonly dimension: string;
    readonly category: string;
    readonly value: number;
  }[];
}
export interface Measurement extends MeasurementInput {
  readonly id: string;
  readonly indicatorId: string;
  readonly revision: number;
  readonly status: MeasurementStatus;
  readonly supersedesId: string;
  readonly history: readonly IndicatorEvent[];
}
export function aggregateIndicator(
  indicator: Indicator,
  measurements: readonly Measurement[],
): number | null {
  const official = measurements
    .filter((item) => item.status === 'approved' && item.indicatorId === indicator.id)
    .sort((a, b) => a.endDate.localeCompare(b.endDate));
  if (indicator.kind === 'qualitative' || !official.length) return null;
  if (indicator.aggregation === 'latest') return official.at(-1)?.value ?? null;
  if (indicator.aggregation === 'weighted') {
    const denominator = official.reduce((sum, item) => sum + (item.denominator ?? 0), 0);
    const value =
      denominator > 0
        ? (official.reduce((sum, item) => sum + (item.numerator ?? 0), 0) / denominator) *
          (indicator.kind === 'percentage' ? 100 : 1)
        : NaN;
    return Number.isFinite(value) ? value : null;
  }
  const sum = official.reduce((total, item) => total + (item.value ?? 0), 0);
  const value = indicator.aggregation === 'average' ? sum / official.length : sum;
  return Number.isFinite(value) ? value : null;
}
export function indicatorProgress(
  indicator: Indicator,
  actual: number | null,
  target = indicator.target,
): number | null {
  if (
    actual === null ||
    indicator.baseline === null ||
    target === null ||
    target === indicator.baseline ||
    indicator.kind === 'qualitative'
  )
    return null;
  const value = ((actual - indicator.baseline) / (target - indicator.baseline)) * 100;
  return Number.isFinite(value) ? value : null;
}
export function validIndicatorDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
