/** Analyse consolidée et rapports (module M06). */

export type ReportFormat = 'PDF' | 'XLSX' | 'CSV';
export type ReportWorkflow = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'PUBLISHED';
export type JobStatus = 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'PUBLISHED';

export type ReportType = 'PROJECT' | 'INDICATORS' | 'ACTIVITIES' | 'RISKS' | 'EVALUATIONS';

/**
 * Extractions proposées. Les réalisations et les bénéficiaires sont volontairement
 * absents : le serveur ne les limite pas au projet choisi (voir B46).
 */
export const REPORT_TYPES: Record<ReportType, { label: string; hint: string }> = {
  PROJECT: { label: 'Fiche projet', hint: 'Code, statut, dates, budget' },
  INDICATORS: { label: 'Indicateurs', hint: 'Valeurs de référence et cibles' },
  ACTIVITIES: { label: 'Activités', hint: 'Statut, dates prévues, avancement' },
  RISKS: { label: 'Risques', hint: 'Probabilité, impact, criticité' },
  EVALUATIONS: { label: 'Évaluations', hint: 'Type, statut, période' },
};

export const REPORT_TYPE_CODES = Object.keys(REPORT_TYPES) as ReportType[];

export const REPORT_FORMATS: Record<ReportFormat, string> = {
  PDF: 'PDF',
  XLSX: 'Excel',
  CSV: 'CSV',
};

export const FORMAT_CODES = Object.keys(REPORT_FORMATS) as ReportFormat[];

export const WORKFLOW_LABELS: Record<ReportWorkflow, string> = {
  DRAFT: 'Brouillon',
  IN_REVIEW: 'En revue',
  APPROVED: 'Approuvé',
  REJECTED: 'À reprendre',
  PUBLISHED: 'Publié',
};

export const WORKFLOW_STEPS: readonly ReportWorkflow[] = [
  'DRAFT',
  'IN_REVIEW',
  'APPROVED',
  'PUBLISHED',
];

export interface ReportJob {
  readonly id: string;
  readonly type: string;
  readonly projectId: string | null;
  readonly format: string;
  readonly status: JobStatus;
  readonly workflowStatus: ReportWorkflow;
  readonly fileName: string | null;
  readonly publishedAt: string | null;
  readonly extractionDate: string | null;
  readonly createdAt: string;
  readonly completedAt: string | null;
  readonly errorMessage: string | null;
  readonly reviewComment: string | null;
  /** Auteur et relecteur (B48) ; absents sur un serveur plus ancien. */
  readonly requestedBy?: string | null;
  readonly reviewedBy?: string | null;
}

export interface ReportRequest {
  readonly type: ReportType;
  readonly projectId: string;
  readonly format: ReportFormat;
  readonly periodStart: string;
  readonly periodEnd: string;
}

export interface ReportShare {
  readonly id: string;
  readonly targetUserId: string | null;
  readonly targetRoleCode: string | null;
  readonly expiresAt: string | null;
  readonly revokedAt: string | null;
  readonly createdAt: string;
  readonly note: string | null;
}

// Analyse -----------------------------------------------------------------------------------

export type Dimension =
  | 'PROJECT_STATUS'
  | 'ACTIVITY_STATUS'
  | 'ZONE'
  | 'RISK_CRITICALITY'
  | 'BENEFICIARY_GENDER'
  | 'BENEFICIARY_AGE'
  | 'INDICATOR_LEVEL';

export const DIMENSIONS: Record<Dimension, string> = {
  ACTIVITY_STATUS: 'Activités par statut',
  PROJECT_STATUS: 'Projets par statut',
  ZONE: 'Budget par zone',
  RISK_CRITICALITY: 'Risques par criticité',
  BENEFICIARY_GENDER: 'Bénéficiaires par sexe',
  BENEFICIARY_AGE: 'Bénéficiaires par âge',
  INDICATOR_LEVEL: 'Indicateurs par niveau',
};

export const DIMENSION_CODES = Object.keys(DIMENSIONS) as Dimension[];

/** Libellés des codes renvoyés par la répartition (statuts, criticités, sexes…). */
export const VALUE_LABELS: Record<string, string> = {
  PLANNED: 'Planifiée',
  DRAFT: 'Brouillon',
  ACTIVE: 'Actif',
  IN_PROGRESS: 'En cours',
  DELAYED: 'En retard',
  BLOCKED: 'Bloquée',
  COMPLETED: 'Terminée',
  CLOSED: 'Clôturé',
  SUSPENDED: 'Suspendu',
  CANCELLED: 'Annulée',
  CRITICAL: 'Critique',
  HIGH: 'Élevée',
  MEDIUM: 'Moyenne',
  LOW: 'Faible',
  M: 'Hommes',
  F: 'Femmes',
  MALE: 'Hommes',
  FEMALE: 'Femmes',
  UNKNOWN: 'Non renseigné',
  IMPACT: 'Impact',
  OUTCOME: 'Effet',
  OUTPUT: 'Extrant',
  ACTIVITY: 'Activité',
  // Statuts des activités et projets tels que stockés.
  PLANIFIEE: 'Planifiée',
  EN_COURS: 'En cours',
  EN_RETARD: 'En retard',
  BLOQUEE: 'Bloquée',
  SUSPENDUE: 'Suspendue',
  TERMINEE: 'Terminée',
  ANNULEE: 'Annulée',
  PREPARATION: 'En préparation',
  EN_PREPARATION: 'En préparation',
  VALIDE: 'Validé',
  CLOTURE: 'Clôturé',
  SUSPENDU: 'Suspendu',
  ANNULE: 'Annulé',
  NON_RENSEIGNE: 'Non renseigné',
};

export interface AnalysisFilter {
  readonly projectIds: readonly string[];
  readonly from: string;
  readonly to: string;
}

export interface Tile {
  readonly label: string;
  readonly value: string;
  readonly caption: string;
  readonly tone: 'blue' | 'green' | 'amber' | 'red' | 'violet';
  readonly rate: number | null;
}

export interface Bar {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly share: number;
}

export interface IndicatorRow {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly level: string | null;
  readonly unit: string | null;
  readonly target: number | null;
  readonly realised: number | null;
  readonly rate: number | null;
}

export function workflowOf(report: ReportJob): ReportWorkflow | 'FAILED' {
  return report.status === 'FAILED' ? 'FAILED' : report.workflowStatus;
}

export function formatNumber(value: number | null, digits = 0): string {
  if (value === null || Number.isNaN(value)) return '—';
  return value.toLocaleString('fr-FR', { maximumFractionDigits: digits });
}

/** Montants : en millions au-delà d'un million pour rester lisibles. */
export function formatAmount(value: number | null): string {
  if (value === null) return '—';
  if (Math.abs(value) >= 1_000_000) return `${formatNumber(value / 1_000_000, 1)} M`;
  return formatNumber(value);
}
