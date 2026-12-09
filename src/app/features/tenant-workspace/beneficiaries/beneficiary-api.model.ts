/** Bénéficiaires, inscriptions aux projets et interventions (module M08). */

export type BeneficiaryStatus = 'ACTIVE' | 'INACTIVE' | 'MERGED';
export type DirectIndirect = 'DIRECT' | 'INDIRECT';
export type BeneficiaryType = 'INDIVIDUAL' | 'HOUSEHOLD_HEAD' | 'HOUSEHOLD_MEMBER' | 'OTHER';
export type EnrollmentStatus = 'ACTIVE' | 'EXITED' | 'MERGED';
export type InterventionStatus = 'DRAFT' | 'SUBMITTED' | 'VALIDATED' | 'REJECTED';
export type Vulnerability =
  | 'NONE'
  | 'DISABILITY'
  | 'CHRONIC_ILLNESS'
  | 'PREGNANCY'
  | 'ELDERLY'
  | 'CHILD'
  | 'OTHER';

export const BENEFICIARY_STATUSES: Record<BeneficiaryStatus, string> = {
  ACTIVE: 'Actif',
  INACTIVE: 'Inactif',
  MERGED: 'Fusionné',
};

export const DIRECT_INDIRECT: Record<DirectIndirect, string> = {
  DIRECT: 'Direct',
  INDIRECT: 'Indirect',
};

export const BENEFICIARY_TYPES: Record<BeneficiaryType, string> = {
  INDIVIDUAL: 'Individu',
  HOUSEHOLD_HEAD: 'Chef de ménage',
  HOUSEHOLD_MEMBER: 'Membre de ménage',
  OTHER: 'Autre',
};

export const ENROLLMENT_STATUSES: Record<EnrollmentStatus, string> = {
  ACTIVE: 'Inscrit',
  EXITED: 'Sorti',
  MERGED: 'Fusionné',
};

export const INTERVENTION_STATUSES: Record<InterventionStatus, string> = {
  DRAFT: 'Brouillon',
  SUBMITTED: 'À valider',
  VALIDATED: 'Validée',
  REJECTED: 'Rejetée',
};

export const VULNERABILITIES: Record<Vulnerability, string> = {
  NONE: 'Aucune',
  DISABILITY: 'Handicap',
  CHRONIC_ILLNESS: 'Maladie chronique',
  PREGNANCY: 'Grossesse ou allaitement',
  ELDERLY: 'Personne âgée',
  CHILD: 'Enfant',
  OTHER: 'Autre',
};

export const GENDERS: Record<string, string> = {
  F: 'Femme',
  M: 'Homme',
};

/** Types d'intervention proposés ; le serveur accepte un texte libre. */
export const INTERVENTION_TYPES: readonly string[] = [
  'Distribution de vivres',
  'Transfert monétaire',
  'Kit d’hygiène',
  'Consultation médicale',
  'Formation',
  'Semences et intrants',
  'Sensibilisation',
  'Accompagnement',
  'Autre',
];

export interface Beneficiary {
  readonly id: string;
  readonly status: BeneficiaryStatus;
  readonly fullName: string | null;
  readonly birthDate: string | null;
  readonly ageYears: number | null;
  readonly gender: string | null;
  readonly phone: string | null;
  readonly nationalIdRef: string | null;
  readonly villageId: string | null;
  readonly vulnerabilityCategory: Vulnerability | null;
  readonly vulnerabilityNotes: string | null;
  readonly mergedIntoId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Vrai quand l'utilisateur n'a pas le droit de voir les données nominatives. */
  readonly nominativeRestricted: boolean;
  readonly sensitiveRestricted: boolean;
}

export interface BeneficiaryInput {
  readonly fullName: string;
  readonly birthDate: string;
  readonly ageYears: number | null;
  readonly gender: string;
  readonly phone: string;
  readonly nationalIdRef: string;
  readonly villageId: string;
  readonly vulnerabilityCategory: Vulnerability | '';
  readonly vulnerabilityNotes: string;
}

export interface Enrollment {
  readonly id: string;
  readonly beneficiaryId: string;
  readonly projectId: string;
  readonly directIndirect: DirectIndirect;
  readonly status: EnrollmentStatus;
  readonly beneficiaryType: BeneficiaryType | null;
  readonly category: string | null;
  readonly zoneId: string | null;
  readonly exitDate: string | null;
  readonly notes: string | null;
  readonly registeredAt: string;
}

export interface EnrollmentInput {
  readonly projectId: string;
  readonly directIndirect: DirectIndirect;
  readonly beneficiaryType: BeneficiaryType | '';
  readonly zoneId: string;
  readonly notes: string;
}

export interface Intervention {
  readonly id: string;
  readonly projectId: string;
  readonly beneficiaryId: string | null;
  readonly beneficiaryName: string | null;
  readonly householdId: string | null;
  readonly householdCode: string | null;
  readonly activityId: string | null;
  readonly type: string;
  readonly directIndirect: DirectIndirect;
  readonly occurredAt: string;
  readonly zoneId: string | null;
  readonly quantity: number | null;
  readonly unit: string | null;
  readonly status: InterventionStatus;
  readonly evidenceDocumentIds: readonly string[] | null;
  readonly responsibleUserId: string | null;
  readonly createdBy: string | null;
  readonly validatedBy: string | null;
  readonly validatedAt: string | null;
  readonly rejectionReason: string | null;
  readonly createdAt: string;
}

export interface InterventionInput {
  readonly projectId: string;
  readonly beneficiaryId: string | null;
  readonly householdId: string | null;
  readonly activityId: string;
  readonly type: string;
  readonly directIndirect: DirectIndirect;
  readonly occurredAt: string;
  readonly zoneId: string;
  readonly quantity: number | null;
  readonly unit: string;
  readonly evidenceDocumentIds: readonly string[];
}

export interface HouseholdMembership {
  readonly id: string;
  readonly householdId: string;
  readonly relationship: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly active: boolean;
}

export interface BeneficiaryEvent {
  readonly id: string;
  readonly subjectType: string;
  readonly action: string;
  readonly actorId: string | null;
  readonly occurredAt: string;
}

export interface BeneficiaryTimeline {
  readonly beneficiaryId: string;
  readonly events: readonly BeneficiaryEvent[];
  readonly enrollments: readonly Enrollment[];
  readonly interventions: readonly Intervention[];
  readonly householdMemberships: readonly HouseholdMembership[];
}

export interface UniqueStats {
  readonly directBeneficiaries: number;
  readonly indirectBeneficiaries: number;
  readonly uniqueBeneficiaries: number;
  readonly households: number;
  readonly householdMembers: number;
  readonly totalIndividuals: number;
  readonly rules: readonly string[];
}

export interface DuplicateCandidate {
  readonly beneficiaryId: string;
  readonly fullName: string | null;
  readonly ageYears: number | null;
  readonly gender: string | null;
  readonly villageId: string | null;
  readonly score: number;
  readonly reasons: readonly string[];
}

export const EVENT_LABELS: Record<string, string> = {
  BENEFICIARY_CREATED: 'Enregistrement',
  BENEFICIARY_UPDATED: 'Fiche modifiée',
  BENEFICIARY_STATUS_CHANGED: 'Changement de statut',
  BENEFICIARY_MERGED: 'Fusion avec un doublon',
  BENEFICIARY_DUPLICATE_SIGNALED: 'Doublon signalé',
  BENEFICIARY_DUPLICATE_RESOLVED: 'Doublon traité',
  BENEFICIARY_PROJECT_ENROLLED: 'Inscription à un projet',
  BENEFICIARY_PROJECT_UPDATED: 'Inscription modifiée',
  BENEFICIARY_PROJECT_EXITED: 'Sortie d’un projet',
  INTERVENTION_CREATED: 'Intervention enregistrée',
  INTERVENTION_UPDATED: 'Intervention modifiée',
  INTERVENTION_SUBMITTED: 'Intervention soumise',
  INTERVENTION_VALIDATED: 'Intervention validée',
  INTERVENTION_REJECTED: 'Intervention rejetée',
  HOUSEHOLD_MEMBER_ADDED: 'Ajout à un ménage',
  HOUSEHOLD_MEMBER_CLOSED: 'Sortie d’un ménage',
  HOUSEHOLD_MEMBER_TRANSFERRED: 'Transfert de ménage',
};

/** Âge affiché : calculé depuis la date de naissance si elle est connue. */
export function ageOf(beneficiary: Beneficiary): number | null {
  if (beneficiary.birthDate) {
    const birth = new Date(beneficiary.birthDate);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const beforeBirthday =
      now.getMonth() < birth.getMonth() ||
      (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
    if (beforeBirthday) age -= 1;
    return age;
  }
  return beneficiary.ageYears;
}

export function initialsOf(name: string | null): string {
  if (!name) return '•';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
