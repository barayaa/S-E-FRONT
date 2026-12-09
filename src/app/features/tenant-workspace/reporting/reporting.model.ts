export const REPORT_TEMPLATES = {
  progress: 'Rapport de progrès',
  donor: 'Rapport bailleur',
} as const;
export type ReportTemplate = keyof typeof REPORT_TEMPLATES;
export const REPORT_SECTIONS = {
  summary: 'Synthèse du projet',
  indicators: 'Indicateurs : cibles et réalisations',
  activities: 'Activités et exécution',
  finances: 'Budget et dépenses par devise',
  milestones: 'Jalons et livrables',
  attention: 'Points d’attention',
  structure: 'Périmètre : budget et éléments de structure',
} as const;
export type ReportSectionId = keyof typeof REPORT_SECTIONS;
export const REPORT_SECTION_IDS = Object.keys(REPORT_SECTIONS) as readonly ReportSectionId[];
export const TEMPLATE_SECTIONS: Record<ReportTemplate, readonly ReportSectionId[]> = {
  progress: ['summary', 'structure', 'indicators', 'activities', 'attention'],
  donor: ['summary', 'structure', 'indicators', 'finances', 'activities', 'milestones'],
};
export const SECTION_SOURCE: Record<ReportSectionId, 'M03' | 'M05' | null> = {
  summary: null,
  indicators: 'M03',
  activities: 'M05',
  finances: 'M05',
  milestones: 'M05',
  attention: 'M05',
  structure: null,
};
export interface ReportPeriod {
  readonly from: string;
  readonly to: string;
}
export interface IndicatorLine {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly qualitative: boolean;
  readonly baseline: number | null;
  readonly target: number | null;
  readonly targetText: string;
  readonly actual: number | null;
  readonly progress: number | null;
  readonly validated: number;
  readonly lastDate: string;
}
export interface ActivityLine {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: string;
  readonly declaredProgress: number;
  readonly endDate: string;
  readonly late: boolean;
  readonly blocked: boolean;
  readonly validation: string;
  readonly currency: string;
  readonly budget: number;
  readonly spent: number;
  readonly correctiveAction: string;
  readonly structure?: string;
}
export interface FinanceLine {
  readonly currency: string;
  readonly budget: number;
  readonly spent: number;
  readonly validatedSpent: number;
  readonly rate: number | null;
}
export interface MilestoneLine {
  readonly id: string;
  readonly kind: string;
  readonly title: string;
  readonly activity: string;
  readonly dueDate: string;
  readonly doneDate: string;
  readonly late: boolean;
}
export interface ScopeChildLine {
  readonly id: string;
  readonly label: string;
  readonly level: string;
  readonly allocated: number | null;
  readonly committed: number | null;
  readonly spent: number | null;
  readonly activities: number;
}
/** Périmètre du rapport (axe, composante, sous-composante ou projet entier) et sa situation budgétaire dans la devise du projet. */
export interface ReportScope {
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly whole: boolean;
  readonly currency: string;
  readonly allocated: number | null;
  readonly committed: number | null;
  readonly spent: number | null;
  readonly others: readonly FinanceLine[];
  readonly children: readonly ScopeChildLine[];
}
export interface ReportContent {
  readonly scope?: ReportScope;
  readonly project: { readonly name: string; readonly startDate: string; readonly endDate: string };
  readonly period: ReportPeriod;
  readonly access: { readonly M02: boolean; readonly M03: boolean; readonly M05: boolean };
  readonly framework: {
    readonly status: string;
    readonly objective: string;
    readonly levels: readonly { readonly label: string; readonly count: number }[];
  } | null;
  readonly indicators: readonly IndicatorLine[];
  readonly activities: readonly ActivityLine[];
  readonly counts: {
    readonly activities: number;
    readonly completed: number;
    readonly late: number;
    readonly blocked: number;
    readonly validated: number;
    readonly indicators: number;
    readonly indicatorsWithData: number;
  };
  readonly finances: readonly FinanceLine[];
  readonly milestones: readonly MilestoneLine[];
  readonly notices: readonly string[];
}
export interface ReportDraft {
  readonly title: string;
  readonly template: ReportTemplate;
  readonly sections: readonly ReportSectionId[];
  readonly period: ReportPeriod;
  readonly content: ReportContent;
}
export interface GeneratedReport extends ReportDraft {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly author: string;
  readonly createdAt: string;
}
export function validReportDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
