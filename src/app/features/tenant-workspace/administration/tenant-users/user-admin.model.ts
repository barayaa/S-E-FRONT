/**
 * Administration des comptes et des rôles (contrat `com.ong.se.identity.api.dto`).
 * Un compte est créé avec un mot de passe temporaire, puis reçoit des rôles,
 * chacun limité à un périmètre : organisation, projet ou zone géographique.
 */

export interface UserListItem {
  readonly id: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly active: boolean;
  readonly mustChangePassword: boolean;
  readonly lastLoginAt: string | null;
}

export interface RoleAssignment {
  readonly assignmentId: string;
  readonly roleId: string;
  readonly roleCode: string;
  readonly roleName: string;
  readonly organizationId: string | null;
  readonly projectId: string | null;
  readonly regionId: string | null;
  readonly departmentId: string | null;
  readonly communeId: string | null;
  readonly villageId: string | null;
  readonly assignedAt: string;
}

export interface UserDetail {
  readonly id: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string | null;
  readonly active: boolean;
  readonly mustChangePassword: boolean;
  readonly lockedUntil: string | null;
  readonly failedLoginAttempts: number;
  readonly lastLoginAt: string | null;
  readonly passwordChangedAt: string | null;
  readonly createdAt: string;
  readonly version: number;
  readonly roles: readonly RoleAssignment[];
  readonly permissions: readonly string[];
}

export interface UserInput {
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string;
}

/** Réponse de création : le mot de passe temporaire n'est montré qu'une seule fois. */
export interface CreatedUser {
  readonly id: string;
  readonly email: string;
  readonly temporaryPassword: string;
  readonly mustChangePassword: boolean;
}

export type UserStatusFilter = '' | 'active' | 'inactive';

export interface UserQuery {
  readonly q?: string;
  readonly status?: UserStatusFilter;
  readonly roleId?: string;
  readonly page?: number;
  readonly size?: number;
}

export interface RoleSummary {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly system: boolean;
}

/** Périmètre d'une affectation : un seul niveau est renseigné à la fois. */
export type ScopeLevel = 'organization' | 'project' | 'region';

export interface AssignmentInput {
  readonly roleId: string;
  readonly level: ScopeLevel;
  readonly organizationId: string;
  readonly targetId: string;
}

/** Projet réduit à son identité, pour choisir un périmètre d'affectation. */
export interface ProjectChoice {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly active: boolean;
}
