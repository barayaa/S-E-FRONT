import { localToday } from '../../../shared/utils/local-date';
/** Actions correctives du module M5, telles que les expose `/api/v1/corrective-actions`. */

export type CorrectiveStatus = 'OPEN' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
export type CorrectivePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export const CORRECTIVE_STATUSES: Record<CorrectiveStatus, string> = {
  OPEN: 'Ouverte',
  IN_PROGRESS: 'En cours',
  DONE: 'Clôturée',
  CANCELLED: 'Annulée',
};

export const CORRECTIVE_PRIORITIES: Record<CorrectivePriority, string> = {
  LOW: 'Basse',
  MEDIUM: 'Moyenne',
  HIGH: 'Haute',
  CRITICAL: 'Critique',
};

export const UPDATE_TYPES: Record<string, string> = {
  CREATED: 'Création',
  UPDATED: 'Modification',
  ASSIGNED: 'Affectation',
  PROGRESS: 'Point d’avancement',
  VERIFIED: 'Vérification',
  CLOSED: 'Clôture',
  CANCELLED: 'Annulation',
};

export interface CorrectiveAction {
  readonly id: string;
  readonly projectId: string;
  readonly activityId: string | null;
  readonly reason: string;
  readonly cause: string | null;
  readonly actionDescription: string;
  readonly ownerId: string | null;
  readonly dueDate: string | null;
  readonly priority: CorrectivePriority;
  readonly status: CorrectiveStatus;
  readonly progressPercent: number;
  readonly createdBy: string | null;
  readonly verifiedBy: string | null;
  readonly verifiedAt: string | null;
  readonly verificationComment: string | null;
  readonly closedBy: string | null;
  readonly closedAt: string | null;
  readonly closeComment: string | null;
  readonly evidenceDocumentIds: readonly string[] | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CorrectiveUpdate {
  readonly id: string;
  readonly updateType: string;
  readonly progressComment: string | null;
  readonly evidenceDocumentIds: readonly string[] | null;
  readonly progressPercent: number | null;
  readonly status: CorrectiveStatus | null;
  readonly createdBy: string | null;
  readonly createdAt: string;
}

export interface CorrectiveDetail {
  readonly action: CorrectiveAction;
  readonly updates: readonly CorrectiveUpdate[];
}

export interface CorrectiveInput {
  readonly projectId: string;
  readonly activityId: string | null;
  readonly reason: string;
  readonly cause: string;
  readonly actionDescription: string;
  readonly ownerId: string | null;
  readonly dueDate: string | null;
  readonly priority: CorrectivePriority;
  readonly evidenceDocumentIds: readonly string[];
}

/** Une action est terminée quand elle est clôturée ou annulée : plus aucune modification. */
export function isFinished(action: CorrectiveAction): boolean {
  return action.status === 'DONE' || action.status === 'CANCELLED';
}

/** En retard : échéance passée et action toujours ouverte. */
export function isLate(action: CorrectiveAction, today = localToday()): boolean {
  return !isFinished(action) && !!action.dueDate && action.dueDate < today;
}
