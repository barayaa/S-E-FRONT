/**
 * Détails d'une fiche projet, chargés à l'ouverture de la fiche seulement
 * (équipe, historique, calendrier). Contrat : `com.ong.se.project.api.dto`.
 */

// ---------------------------------------------------------------------------
// Équipe
// ---------------------------------------------------------------------------

export interface ApiTeamMember {
  readonly id: string;
  readonly userId: string;
  readonly userEmail: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly roleLabel: string | null;
  readonly zoneId: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly active: boolean;
}

export interface TeamAssignment {
  readonly userId: string;
  readonly roleLabel: string;
  readonly startDate: string;
}

// ---------------------------------------------------------------------------
// Historique
// ---------------------------------------------------------------------------

export interface ApiHistoryEvent {
  readonly id: string;
  readonly action: string;
  readonly statusFrom: string | null;
  readonly statusTo: string | null;
  readonly actorId: string | null;
  readonly comment: string | null;
  readonly occurredAt: string;
}

/** Libellés des actions enregistrées par le backend (ProjectService). */
export const HISTORY_ACTIONS: Readonly<Record<string, string>> = {
  PROJECT_CREATED: 'Projet créé',
  PROJECT_UPDATED: 'Informations modifiées',
  PROJECT_SUBMITTED: 'Soumis pour approbation',
  PROJECT_APPROVED: 'Approuvé',
  PROJECT_REJECTED: 'Rejeté',
  PROJECT_RETURNED: 'Retourné pour correction',
  PROJECT_STARTED: 'Démarré',
  PROJECT_SUSPENDED: 'Suspendu',
  PROJECT_RESUMED: 'Repris',
  PROJECT_CLOSED: 'Clôturé',
  PROJECT_ZONES_REPLACED: 'Zones d’intervention mises à jour',
  PROJECT_PARTNERS_REPLACED: 'Partenaires mis à jour',
  PROJECT_PARTNER_ADDED: 'Partenaire ajouté',
  PROJECT_PARTNER_REMOVED: 'Partenaire retiré',
  PROJECT_TEAM_ASSIGNED: 'Membre affecté à l’équipe',
  PROJECT_TEAM_REMOVED: 'Membre retiré de l’équipe',
  PROJECT_OBJECTIVE_CREATED: 'Objectif ajouté',
  PROJECT_OBJECTIVE_UPDATED: 'Objectif modifié',
  PROJECT_COMPONENT_CREATED: 'Composante créée',
  PROJECT_COMPONENT_UPDATED: 'Composante modifiée',
  PROJECT_SUBCOMPONENT_CREATED: 'Sous-composante créée',
  PROJECT_SUBCOMPONENT_UPDATED: 'Sous-composante modifiée',
  PROJECT_CALENDAR_REPLACED: 'Calendrier mis à jour',
  PROJECT_PROGRESS_METHOD_UPDATED: 'Méthode d’avancement modifiée',
  PROJECT_SHARE_CREATED: 'Partage créé',
  PROJECT_SHARE_REVOKED: 'Partage révoqué',
  PROJECT_ACTIVITY_CREATED: 'Activité créée',
  PROJECT_ACTIVITY_UPDATED: 'Activité modifiée',
  PROJECT_ACTIVITY_ASSIGNED: 'Activité affectée',
  PROJECT_ACTIVITY_ASSIGNMENT_REMOVED: 'Affectation d’activité retirée',
  PROJECT_ACTIVITY_COMPLETED: 'Activité terminée',
  PROJECT_ACTIVITY_CANCELLED: 'Activité annulée',
  PROJECT_ACTIVITY_MILESTONE_CREATED: 'Jalon créé',
  PROJECT_ACTIVITY_MILESTONE_UPDATED: 'Jalon modifié',
  PROJECT_ACTIVITY_MILESTONE_COMPLETED: 'Jalon atteint',
  PROJECT_ACTIVITY_MILESTONE_DELETED: 'Jalon supprimé',
};

// ---------------------------------------------------------------------------
// Calendrier
// ---------------------------------------------------------------------------

export interface CalendarItem {
  readonly id?: string;
  readonly label: string;
  readonly description: string;
  readonly startDate: string;
  readonly endDate: string;
  /** Vrai pour une échéance ponctuelle (jalon), faux pour une période. */
  readonly milestone: boolean;
  readonly sortOrder: number;
}

// ---------------------------------------------------------------------------
// Lignes budgétaires
// ---------------------------------------------------------------------------

export interface BudgetLine {
  readonly id: string;
  readonly projectId: string;
  readonly code: string | null;
  readonly label: string;
  readonly plannedAmount: number;
  readonly committedAmount: number | null;
  readonly actualAmount: number | null;
  readonly currency: string;
  readonly periodLabel: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BudgetLineInput {
  readonly code: string;
  readonly label: string;
  readonly plannedAmount: number;
  readonly committedAmount: number | null;
  readonly actualAmount: number | null;
  readonly currency: string;
  readonly periodLabel: string;
}

// ---------------------------------------------------------------------------
// Activités et jalons
// ---------------------------------------------------------------------------

export type ActivityStatus =
  | 'PLANIFIEE'
  | 'AFFECTEE'
  | 'EN_COURS'
  | 'EN_RETARD'
  | 'ACHEVEE'
  | 'ANNULEE';

export const ACTIVITY_STATUS_LABELS: Record<ActivityStatus, string> = {
  PLANIFIEE: 'Planifiée',
  AFFECTEE: 'Affectée',
  EN_COURS: 'En cours',
  EN_RETARD: 'En retard',
  ACHEVEE: 'Terminée',
  ANNULEE: 'Annulée',
};

export interface Activity {
  readonly id: string;
  readonly projectId: string;
  readonly subcomponentId: string;
  readonly code: string | null;
  readonly name: string;
  readonly description: string | null;
  readonly status: ActivityStatus;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly actualStartDate: string | null;
  readonly actualEndDate: string | null;
  readonly quantity: number | null;
  readonly unit: string | null;
  readonly responsibleId: string | null;
  readonly weight: number | null;
  readonly blocked: boolean;
  readonly blockedReason: string | null;
  readonly cancelledReason: string | null;
  /** Somme des avancements validés en M5 (B13) : la clôture exige d'atteindre `quantity`. */
  readonly validatedQuantity: number | null;
  readonly remainingQuantity: number | null;
  /** Taux de réalisation en pourcentage, calculé par le serveur. */
  readonly completionRate: number | null;
  readonly plannedBudgetAmount: number | null;
  readonly plannedBudgetCurrency: string | null;
}

export interface ActivityInput {
  readonly subcomponentId: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly quantity: number | null;
  readonly unit: string;
  readonly weight: number | null;
  readonly responsibleId: string;
  readonly blocked: boolean;
  readonly blockedReason: string;
  readonly plannedBudget: number | null;
  /** Devise du projet : le budget d'une activité n'est jamais converti. */
  readonly currency: string;
}

export interface Milestone {
  readonly id: string;
  readonly activityId: string;
  readonly title: string;
  readonly plannedDate: string | null;
  readonly weight: number | null;
  readonly deliverable: string | null;
  readonly completedAt: string | null;
  readonly completedComment: string | null;
  readonly active: boolean;
}

export interface MilestoneInput {
  readonly title: string;
  readonly plannedDate: string;
  readonly deliverable: string;
}
