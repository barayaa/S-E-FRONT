/**
 * Formes renvoyées par le module Exécution du backend (ExecutionController).
 * Les montants et quantités arrivent en nombres décimaux ; les dates en ISO.
 */

export type ProgressStatus = 'DRAFT' | 'SUBMITTED' | 'VALIDATED' | 'REJECTED';

export const PROGRESS_STATUSES: Readonly<Record<ProgressStatus, string>> = {
  DRAFT: 'Brouillon',
  SUBMITTED: 'À valider',
  VALIDATED: 'Validé',
  REJECTED: 'Rejeté',
};

export const ACTIVITY_STATUSES: Readonly<Record<string, string>> = {
  PLANIFIEE: 'Planifiée',
  AFFECTEE: 'Affectée',
  EN_COURS: 'En cours',
  EN_RETARD: 'En retard',
  ACHEVEE: 'Terminée',
  ANNULEE: 'Annulée',
};

/** Avancement d'une activité, tel que calculé par le serveur. */
export interface ActivityExecution {
  readonly activityId: string;
  readonly projectId: string;
  readonly componentId: string | null;
  readonly subcomponentId: string | null;
  readonly name: string;
  readonly status: string;
  readonly responsibleId: string | null;
  readonly plannedStartDate: string | null;
  readonly plannedEndDate: string | null;
  readonly actualStartDate: string | null;
  readonly actualEndDate: string | null;
  readonly plannedQuantity: number | null;
  readonly completedQuantity: number;
  readonly unit: string | null;
  readonly executionRate: number | null;
  readonly remainingQuantity: number | null;
  readonly overdue: boolean;
  readonly daysLate: number;
  readonly blocked: boolean;
  readonly blockedReason: string | null;
  /** Faux si l'activité est marquée terminée sans que la quantité prévue soit atteinte. */
  readonly completionConsistent: boolean;
  readonly openCorrectiveActions: number;
}

export interface ComponentExecution {
  readonly componentId: string;
  readonly code: string | null;
  readonly name: string;
  readonly totalActivities: number;
  readonly plannedQuantity: number | null;
  readonly completedQuantity: number | null;
  readonly executionRate: number | null;
}

export interface ExecutionSummary {
  readonly projectId: string;
  readonly totalActivities: number;
  readonly overdueActivities: number;
  readonly blockedActivities: number;
  readonly completedActivities: number;
  readonly averageExecutionRate: number | null;
  readonly projectExecutionRate: number | null;
  readonly components: readonly ComponentExecution[];
  readonly activities: readonly ActivityExecution[];
}

/** Une déclaration d'avancement : quantité réalisée depuis la déclaration précédente. */
export interface Progress {
  readonly id: string;
  readonly projectId: string;
  readonly activityId: string;
  readonly quantityCompleted: number;
  readonly unit: string | null;
  readonly reportedAt: string;
  readonly comment: string | null;
  readonly status: ProgressStatus;
  readonly reportedBy: string | null;
  readonly validatedBy: string | null;
  readonly validatedAt: string | null;
  readonly correctiveOfProgressId: string | null;
  readonly versionNumber: number;
  readonly createdAt: string;
  readonly submittedAt: string | null;
  readonly decisionComment: string | null;
  readonly evidenceDocumentIds: readonly string[] | null;
}

export interface ProgressInput {
  readonly quantityCompleted: number;
  readonly unit: string;
  readonly reportedAt: string;
  readonly comment: string;
  readonly evidenceDocumentIds: readonly string[];
}

export interface TimelineMilestone {
  readonly id: string;
  readonly title: string;
  readonly plannedDate: string | null;
  readonly deliverable: string | null;
  readonly completedAt: string | null;
  readonly active: boolean;
}

export interface ActivityTimeline {
  readonly activityId: string;
  readonly name: string;
  readonly status: string;
  readonly plannedStartDate: string | null;
  readonly plannedEndDate: string | null;
  readonly actualStartDate: string | null;
  readonly actualEndDate: string | null;
  readonly daysLate: number;
  readonly overdue: boolean;
  readonly blocked: boolean;
  readonly blockedReason: string | null;
  readonly executionRate: number | null;
  readonly milestones: readonly TimelineMilestone[];
  readonly progress: readonly Progress[];
}

/** Déclaration en attente, avec l'activité concernée (vue « À valider »). */
export interface PendingProgress {
  readonly progress: Progress;
  readonly activity: ActivityExecution;
}
