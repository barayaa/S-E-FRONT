import { Injectable, inject } from '@angular/core';
import { catchError, forkJoin, map, of, type Observable } from 'rxjs';
import type { MeResponse } from '../../../core/models/auth';
import { ApiClient } from '../../../core/services/api-client';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { zoneKey } from '../projects/project-zones';
import {
  DEFAULT_SETTINGS,
  OrganizationSettingsService,
} from './tenant-settings/organization-settings.service';
import type { TenantAdministrationRepository } from './tenant-administration.repository';
import {
  TenantValidationError,
  type TenantAdministration,
  type TenantReference,
  type TenantRole,
  type TenantUser,
} from './tenant-administration.model';

/** Formes renvoyées par le backend (`identity`, `reference`, `project`). */
/** Compte (`/users`) ou entrée de l'annuaire (`/users/directory`) : champs communs. */
interface ApiUserListItem {
  readonly id: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly active: boolean;
}

interface ApiNamedItem {
  readonly id: string;
  readonly code: string | null;
  readonly name: string;
  readonly active: boolean;
}

/**
 * Contexte d'administration chargé à l'entrée dans l'espace : utilisateur courant et
 * droits effectifs (`/auth/me`), utilisateurs, référentiels utiles aux formulaires
 * (régions, bailleurs, partenaires) et préférences d'affichage.
 * Les écrans d'administration écrivent via leurs propres services HTTP
 * (`UserAdminService`, `RoleAdminService`, `GeographyService`, `OrganizationSettingsService`).
 */
@Injectable()
export class HttpTenantAdministrationRepository implements TenantAdministrationRepository {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthSessionService);
  private readonly settings = inject(OrganizationSettingsService);

  load(tenantId: string): Observable<TenantAdministration> {
    const me = this.auth.me();
    if (!me) return of(emptyAdministration(tenantId));

    return forkJoin({
      users: this.loadUsers(),
      regions: this.listIfAllowed<ApiNamedItem>('/referentials/regions', 'reference:read'),
      districts: this.listIfAllowed<ApiGeoItem>('/referentials/departments', 'reference:read'),
      communes: this.listIfAllowed<ApiGeoItem>('/referentials/communes', 'reference:read'),
      villages: this.listIfAllowed<ApiGeoItem>('/referentials/villages', 'reference:read'),
      donors: this.listIfAllowed<ApiNamedItem>('/donors', 'project:read'),
      partners: this.listIfAllowed<ApiNamedItem>('/partners', 'project:read'),
      sectors: this.listIfAllowed<ApiNamedItem>('/sectors', 'project:read'),
      // Lecture ouverte à tout utilisateur connecté (B15).
      settings: this.settings.get().pipe(catchError(() => of(DEFAULT_SETTINGS))),
    }).pipe(
      map(
        ({
          users,
          regions,
          districts,
          communes,
          villages,
          donors,
          partners,
          sectors,
          settings,
        }) => ({
          ...emptyAdministration(tenantId),
          settings,
          roles: [this.currentRole(me)],
          users: mergeCurrentUser(users.map(toTenantUser), me),
          references: [
            ...geographyReferences(regions, districts, communes, villages),
            ...donors.map((item) => toReference(item, 'funding')),
            ...partners.map((item) => toReference(item, 'partner')),
            ...sectors.map((item) => toReference(item, 'sector')),
          ],
        }),
      ),
    );
  }

  /**
   * Rôle de synthèse portant les droits effectifs de l'utilisateur, déjà traduits
   * dans le vocabulaire du front. Les vrais rôles seront listés avec la tranche M0.
   */
  private currentRole(me: MeResponse): TenantRole {
    return {
      id: CURRENT_ROLE_ID,
      name: [...new Set(me.roles.map((role) => role.name))].join(', ') || 'Utilisateur',
      description: 'Droits effectifs transmis par le serveur.',
      builtIn: true,
      permissions: this.auth.workspacePermissions(),
    };
  }

  /**
   * Comptes de l'organisation. Sans `user:read`, la coordination passe par l'annuaire
   * minimal (B10) pour composer les équipes projet.
   */
  private loadUsers(): Observable<readonly ApiUserListItem[]> {
    if (this.auth.has('user:read')) {
      return this.listIfAllowed<ApiUserListItem>('/users', 'user:read');
    }

    return this.listIfAllowed<ApiUserListItem>('/users/directory', 'project:manage_team');
  }

  /** Un référentiel non autorisé donne une liste vide plutôt qu'une erreur. */
  private listIfAllowed<T>(path: string, permission: string): Observable<readonly T[]> {
    if (!this.auth.has(permission)) return of([]);

    return this.api.all<T>(path).pipe(catchError(() => of([] as readonly T[])));
  }

  // -------------------------------------------------------------------------
  // Écritures : raccordées dans la tranche M0.
  // -------------------------------------------------------------------------

  saveReference(): TenantAdministration {
    return notYetConnected();
  }
  readNotification(): TenantAdministration {
    return notYetConnected();
  }
}

const CURRENT_ROLE_ID = 'server-effective-permissions';

function notYetConnected(): never {
  throw new TenantValidationError(
    'Cette opération d’administration n’est pas encore raccordée au serveur.',
  );
}

function emptyAdministration(tenantId: string): TenantAdministration {
  return {
    tenantId,
    users: [],
    roles: [],
    references: [],
    settings: DEFAULT_SETTINGS,
    profile: { phone: '', emailNotifications: true, compactTables: false },
    audit: [],
    notifications: [],
  };
}

function toTenantUser(user: ApiUserListItem): TenantUser {
  return {
    id: user.id,
    name: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email,
    jobTitle: '',
    departmentId: '',
    projectIds: [],
    roleIds: [],
    status: user.active ? 'active' : 'inactive',
    invitation: null,
    createdAt: '',
    updatedAt: '',
  };
}

/** L'utilisateur connecté est toujours présent et porte le rôle de synthèse. */
function mergeCurrentUser(users: TenantUser[], me: MeResponse): TenantUser[] {
  const current: TenantUser = {
    ...toTenantUser(me),
    roleIds: [CURRENT_ROLE_ID],
    status: 'active',
  };
  return [current, ...users.filter((user) => user.id !== me.id)];
}

interface ApiGeoItem extends ApiNamedItem {
  readonly regionId?: string | null;
  readonly departmentId?: string | null;
  readonly communeId?: string | null;
}

/**
 * Zones géographiques proposées aux projets, chacune nommée avec son rattachement
 * (« Commune I · Niamey ») pour distinguer des homonymes.
 */
function geographyReferences(
  regions: readonly ApiNamedItem[],
  districts: readonly ApiGeoItem[],
  communes: readonly ApiGeoItem[],
  villages: readonly ApiGeoItem[],
): TenantReference[] {
  const names = new Map<string, string>();
  const label = (name: string, parentKey: string | null | undefined) => {
    const parent = parentKey ? names.get(parentKey) : undefined;
    return parent ? `${name} · ${parent}` : name;
  };

  const result: TenantReference[] = [];
  const add = (
    item: ApiNamedItem,
    type: 'region' | 'district' | 'commune' | 'village',
    name: string,
  ) => {
    const key = zoneKey(type, item.id);
    names.set(key, name);
    result.push({ ...toReference(item, type), id: key, name });
  };

  regions.forEach((item) => add(item, 'region', item.name));
  districts.forEach((item) => add(item, 'district', label(item.name, item.regionId)));
  communes.forEach((item) =>
    add(
      item,
      'commune',
      label(item.name, item.departmentId && zoneKey('district', item.departmentId)),
    ),
  );
  villages.forEach((item) =>
    add(item, 'village', label(item.name, item.communeId && zoneKey('commune', item.communeId))),
  );

  return result;
}

function toReference(item: ApiNamedItem, type: TenantReference['type']): TenantReference {
  return {
    id: item.id,
    type,
    code: item.code ?? '',
    name: item.name,
    parentId: '',
    description: '',
    active: item.active,
  };
}
