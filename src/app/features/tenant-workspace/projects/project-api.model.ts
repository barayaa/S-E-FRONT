import type { ApiZoneInput } from './project-zones';

/**
 * Contrat M1 du backend S&E (`com.ong.se.project.api.dto`).
 * Les montants `BigDecimal` arrivent en nombre JSON, les dates au format ISO `yyyy-MM-dd`.
 */

export type ApiProjectStatus =
  | 'EN_PREPARATION'
  | 'SOUMIS'
  | 'APPROUVE'
  | 'EN_COURS'
  | 'SUSPENDU'
  | 'CLOTURE';

export interface ApiProjectListItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: ApiProjectStatus;
  readonly donorId: string | null;
  readonly donorName: string | null;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly beneficiariesTarget: number | null;
}

export interface ApiProjectDetail {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly status: ApiProjectStatus;
  readonly organizationId: string;
  readonly organizationName: string | null;
  readonly donorId: string | null;
  readonly donorName: string | null;
  readonly budget: number | null;
  readonly currency: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly generalObjective: string | null;
  readonly beneficiariesTarget: number | null;
  readonly directHouseholdsTarget: number | null;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly suspensionReason: string | null;
  readonly closureNote: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Verrou optimiste : renvoyé dans l'en-tête `If-Match` lors d'une modification. */
  readonly version: number;
}

export interface ApiProjectZone {
  readonly id: string;
  readonly level: string;
  readonly regionId: string | null;
  readonly departmentId: string | null;
  readonly communeId: string | null;
  readonly villageId: string | null;
}

export interface ApiProjectPartner {
  readonly id: string;
  readonly partnerId: string;
  readonly partnerName: string;
  readonly role: string | null;
  readonly active: boolean;
}

export interface ApiComponent {
  readonly id: string;
  readonly projectId: string;
  readonly code: string | null;
  readonly name: string;
  readonly description: string | null;
  readonly sortOrder: number;
}

export interface ApiSubcomponent {
  readonly id: string;
  readonly componentId: string;
  readonly code: string | null;
  readonly name: string;
  readonly description: string | null;
  readonly sortOrder: number;
}

/** Champs communs à la création (POST) et à la modification (PATCH) d'un projet. */
export interface ApiProjectFields {
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly generalObjective: string;
  readonly donorId: string | null;
  readonly budget: number;
  readonly currency: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly beneficiariesTarget: number;
  readonly managerId: string | null;
}

export interface ApiObjective {
  readonly id: string;
  readonly type: 'GENERAL' | 'SPECIFIC';
  readonly text: string;
  readonly sortOrder: number;
}

export interface ApiCreateProjectRequest extends ApiProjectFields {
  readonly zones: readonly ApiZoneInput[];
  /** Le backend exige au moins un objectif pour soumettre le projet. */
  readonly objectives: readonly { readonly type: 'GENERAL'; readonly text: string }[];
}
