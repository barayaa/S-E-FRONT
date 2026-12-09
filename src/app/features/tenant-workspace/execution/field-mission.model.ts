/** Missions de terrain du module M5 (`/api/v1/field-missions`). */

export type MissionStatus = 'PLANNED' | 'IN_PROGRESS' | 'DONE' | 'VALIDATED' | 'CANCELLED';

export const MISSION_STATUSES: Record<MissionStatus, string> = {
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminée',
  VALIDATED: 'Validée',
  CANCELLED: 'Annulée',
};

/** Colonnes du tableau de suivi, dans l'ordre du cycle de vie. */
export const MISSION_LANES: readonly {
  readonly status: MissionStatus;
  readonly label: string;
  readonly hint: string;
}[] = [
  { status: 'PLANNED', label: 'Planifiées', hint: 'Prêtes à partir' },
  { status: 'IN_PROGRESS', label: 'Sur le terrain', hint: 'En cours' },
  { status: 'DONE', label: 'À valider', hint: 'Rapport déposé' },
  { status: 'VALIDATED', label: 'Validées', hint: 'Clôturées' },
];

export interface FieldMission {
  readonly id: string;
  readonly projectId: string;
  readonly agentUserId: string | null;
  readonly responsibleUserId: string | null;
  readonly title: string;
  readonly objective: string | null;
  readonly zoneId: string | null;
  readonly location: string | null;
  readonly plannedStart: string | null;
  readonly plannedEnd: string | null;
  readonly program: string | null;
  readonly status: MissionStatus;
  readonly report: string | null;
  readonly findings: string | null;
  readonly teamUserIds: readonly string[];
  readonly evidenceDocumentIds: readonly string[] | null;
  readonly actualStart: string | null;
  readonly actualEnd: string | null;
  readonly validatedBy: string | null;
  readonly validatedAt: string | null;
  readonly validationComment: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** Saisie du formulaire de préparation ; les dates sont au format `AAAA-MM-JJ`. */
export interface MissionInput {
  readonly title: string;
  readonly objective: string;
  readonly zoneId: string;
  readonly location: string;
  readonly plannedStart: string;
  readonly plannedEnd: string;
  readonly program: string;
  readonly agentUserId: string;
  readonly responsibleUserId: string;
  readonly teamUserIds: readonly string[];
}

/** Une mission validée ou annulée n'est plus modifiable côté serveur. */
export function isClosed(mission: FieldMission): boolean {
  return mission.status === 'VALIDATED' || mission.status === 'CANCELLED';
}

/** En retard : la date de retour prévue est passée et la mission n'est pas rentrée. */
export function isOverdue(mission: FieldMission, now = new Date()): boolean {
  const active = mission.status === 'PLANNED' || mission.status === 'IN_PROGRESS';
  return active && !!mission.plannedEnd && new Date(mission.plannedEnd) < now;
}
