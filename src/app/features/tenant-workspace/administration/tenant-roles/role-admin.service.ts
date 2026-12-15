import { Injectable, inject } from '@angular/core';
import { switchMap, type Observable } from 'rxjs';
import { ApiClient } from '../../../../core/services/api-client';
import type { RoleSummary } from '../tenant-users/user-admin.model';

export interface RoleDetail extends RoleSummary {
  readonly permissions: readonly string[];
  readonly createdAt: string;
  readonly version: number;
}

export interface Permission {
  readonly code: string;
  readonly resource: string;
  readonly action: string;
  readonly description: string | null;
}

export interface PermissionGroup {
  readonly resource: string;
  readonly permissions: readonly Permission[];
}

export interface RoleInput {
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly permissions: readonly string[];
}

/** Libellés des ressources du catalogue de permissions. */
export const RESOURCE_LABELS: Readonly<Record<string, string>> = {
  project: 'Projets',
  budget: 'Budget',
  logframe: 'Cadre logique',
  indicator: 'Indicateurs',
  form: 'Formulaires de collecte',
  submission: 'Soumissions de collecte',
  sync: 'Synchronisation mobile',
  attachment: 'Pièces jointes',
  execution: 'Exécution',
  progress: 'Avancement des activités',
  corrective_action: 'Actions correctives',
  field_mission: 'Missions terrain',
  dashboard: 'Tableaux de bord',
  report: 'Rapports',
  export: 'Exports',
  import: 'Imports',
  evaluation: 'Évaluations',
  recommendation: 'Recommandations',
  beneficiary: 'Bénéficiaires',
  beneficiary_project: 'Inscriptions des bénéficiaires',
  household: 'Ménages',
  intervention: 'Interventions',
  risk: 'Risques',
  document: 'Documents',
  user: 'Utilisateurs',
  role: 'Rôles',
  permission: 'Permissions',
  session: 'Sessions',
  mfa: 'Double authentification',
  audit: 'Journal d’audit',
  reference: 'Référentiels',
  setting: 'Paramètres',
  settings: 'Paramètres',
  notification: 'Notifications',
};

/** Rôles et catalogue de permissions (`/api/v1/roles`, `/api/v1/permissions`). */
@Injectable({ providedIn: 'root' })
export class RoleAdminService {
  private readonly api = inject(ApiClient);

  getAll(): Observable<RoleSummary[]> {
    return this.api.get<RoleSummary[]>('/roles');
  }

  getById(roleId: string): Observable<RoleDetail> {
    return this.api.get<RoleDetail>(`/roles/${roleId}`);
  }

  getPermissionCatalog(): Observable<PermissionGroup[]> {
    return this.api.get<PermissionGroup[]>('/permissions');
  }

  /** Création en deux temps : le rôle, puis ses permissions. */
  create(input: RoleInput): Observable<RoleDetail> {
    return this.api
      .post<RoleDetail>('/roles', {
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        description: input.description.trim() || null,
      })
      .pipe(switchMap((role) => this.replacePermissions(role.id, input.permissions)));
  }

  update(roleId: string, input: RoleInput): Observable<RoleDetail> {
    return this.api
      .patch<RoleDetail>(`/roles/${roleId}`, {
        name: input.name.trim(),
        description: input.description.trim() || null,
      })
      .pipe(switchMap(() => this.replacePermissions(roleId, input.permissions)));
  }

  private replacePermissions(roleId: string, codes: readonly string[]): Observable<RoleDetail> {
    return this.api.put<RoleDetail>(`/roles/${roleId}/permissions`, { permissionCodes: codes });
  }
}
