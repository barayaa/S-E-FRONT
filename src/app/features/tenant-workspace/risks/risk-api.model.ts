/** Registre des risques (module M09), tel que l'expose `/api/v1/risks`. */

export type RiskStatus = 'OPEN' | 'UNDER_MONITORING' | 'MITIGATED' | 'CLOSED';
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type MitigationStatus = 'PLANNED' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
export type AssessmentType = 'INITIAL' | 'REASSESSMENT' | 'RESIDUAL';

export const RISK_STATUSES: Record<RiskStatus, string> = {
  OPEN: 'Ouvert',
  UNDER_MONITORING: 'Sous surveillance',
  MITIGATED: 'Atténué',
  CLOSED: 'Clôturé',
};

/** Étapes affichées dans la fiche, dans l'ordre du cycle de vie. */
export const RISK_STEPS: readonly RiskStatus[] = [
  'OPEN',
  'UNDER_MONITORING',
  'MITIGATED',
  'CLOSED',
];

export const SEVERITIES: Record<Severity, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyen',
  HIGH: 'Élevé',
  CRITICAL: 'Critique',
};

export const MITIGATION_STATUSES: Record<MitigationStatus, string> = {
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  DONE: 'Réalisée',
  CANCELLED: 'Annulée',
};

export const ASSESSMENT_TYPES: Record<AssessmentType, string> = {
  INITIAL: 'Évaluation initiale',
  REASSESSMENT: 'Réévaluation',
  RESIDUAL: 'Risque résiduel',
};

/** Catégories proposées ; le serveur accepte un texte libre. */
export const RISK_CATEGORIES: readonly string[] = [
  'Sécuritaire',
  'Opérationnel',
  'Financier et fiduciaire',
  'Climatique et environnemental',
  'Politique et institutionnel',
  'Social et communautaire',
  'Sanitaire',
  'Logistique',
  'Autre',
];

/** Échelles 1 à 5 de la matrice, avec leur libellé métier. */
export const PROBABILITY_LABELS: readonly string[] = [
  'Rare',
  'Peu probable',
  'Possible',
  'Probable',
  'Quasi certain',
];

export const IMPACT_LABELS: readonly string[] = [
  'Négligeable',
  'Mineur',
  'Modéré',
  'Majeur',
  'Grave',
];

export interface Risk {
  readonly id: string;
  readonly projectId: string;
  readonly code: string | null;
  readonly title: string;
  readonly category: string | null;
  readonly description: string | null;
  readonly origin: string | null;
  readonly probability: number;
  readonly impact: number;
  readonly criticality: number;
  readonly severity: Severity;
  readonly ownerId: string | null;
  readonly status: RiskStatus;
  readonly activityId: string | null;
  readonly correctiveActionId: string | null;
  readonly justification: string | null;
  readonly identifiedAt: string | null;
  readonly reviewedAt: string | null;
  readonly closedAt: string | null;
  readonly residualProbability: number | null;
  readonly residualImpact: number | null;
  readonly residualCriticality: number | null;
  readonly createdAt: string;
}

export interface RiskInput {
  readonly title: string;
  readonly code: string;
  readonly category: string;
  readonly description: string;
  readonly origin: string;
  readonly probability: number;
  readonly impact: number;
  readonly ownerId: string;
  readonly activityId: string;
}

export interface Assessment {
  readonly id: string | null;
  readonly probability: number;
  readonly impact: number;
  readonly criticality: number;
  readonly status: RiskStatus | null;
  readonly comment: string | null;
  readonly assessedBy: string | null;
  readonly assessedAt: string | null;
  readonly type: AssessmentType;
  readonly previousCriticality: number | null;
  readonly nextReviewAt: string | null;
}

export interface Mitigation {
  readonly id: string;
  readonly riskId: string;
  readonly description: string;
  readonly ownerId: string | null;
  readonly dueDate: string | null;
  readonly status: MitigationStatus;
  readonly budget: number | null;
  readonly progress: number;
  readonly outcome: string | null;
  readonly verifiedAt: string | null;
  readonly verifiedBy: string | null;
  readonly createdAt: string;
}

export interface MitigationInput {
  readonly description: string;
  readonly ownerId: string;
  readonly dueDate: string;
  readonly budget: number | null;
}

export interface RiskEvent {
  readonly id: string;
  readonly subjectType: string;
  readonly action: string;
  readonly details: string | null;
  readonly actorId: string | null;
  readonly occurredAt: string;
}

/** Même barème que le serveur : criticité = probabilité × impact. */
export function severityOf(criticality: number): Severity {
  if (criticality <= 4) return 'LOW';
  if (criticality <= 9) return 'MEDIUM';
  if (criticality <= 15) return 'HIGH';
  return 'CRITICAL';
}

/** Un risque clôturé ou atténué ne demande plus d'action immédiate. */
export function isActive(risk: Risk): boolean {
  return risk.status === 'OPEN' || risk.status === 'UNDER_MONITORING';
}

export const EVENT_LABELS: Record<string, string> = {
  RISK_CREATED: 'Risque identifié',
  RISK_UPDATED: 'Fiche modifiée',
  RISK_STATUS_CHANGED: 'Changement de statut',
  RISK_MITIGATION_CREATED: 'Mesure ajoutée',
  RISK_MITIGATION_UPDATED: 'Mesure modifiée',
  RISK_MITIGATION_PROGRESS: 'Avancement d’une mesure',
  RISK_MITIGATION_VERIFIED: 'Mesure vérifiée',
  RISK_CORRECTIVE_LINKED: 'Action corrective liée',
  RISK_CLOSED: 'Clôture',
  RISK_REOPENED: 'Réouverture',
};
