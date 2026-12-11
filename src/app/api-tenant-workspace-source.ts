import { inject } from '@angular/core';
import { map, of } from 'rxjs';
import type { MeResponse } from './core/models/auth';
import type {
  TenantWorkspaceSource,
  WorkspaceModule,
  WorkspaceSnapshot,
} from './core/models/tenant-workspace';
import { AuthSessionService } from './core/services/auth-session.service';
import { readableModules } from './core/services/permission-bridge';
import { createCatalogFixtures } from './features/platform-admin/catalog/catalog.data';

/**
 * Modules dont les écrans sont raccordés au backend. La liste s'allonge à chaque
 * tranche d'intégration ; les autres restent accessibles en démonstration uniquement.
 */
export const API_CONNECTED_MODULES: readonly string[] = [
  'M01',
  'M02',
  'M03',
  'M04',
  'M05',
  'M06',
  'M07',
  'M08',
  'M09',
  'M10',
  'M11',
];

/**
 * Espace organisation en mode API, construit à partir du profil `/auth/me`.
 *
 * Le backend gère une organisation par déploiement, sans licence ni catalogue
 * commercial : l'environnement est donc considéré comme actif, et les modules
 * affichés sont ceux que les permissions de l'utilisateur permettent de consulter.
 */
export function createApiTenantWorkspaceSource(): TenantWorkspaceSource {
  const auth = inject(AuthSessionService);

  return {
    load: () => {
      const me = auth.me();
      const profile$ = me ? of(me) : auth.loadProfile();
      return profile$.pipe(map(toSnapshot));
    },
  };
}

function toSnapshot(me: MeResponse): WorkspaceSnapshot {
  const organizationId =
    me.organization?.id ?? me.roles.find((role) => role.organizationId)?.organizationId;

  return {
    user: {
      id: me.id,
      email: me.email,
      name: `${me.firstName} ${me.lastName}`.trim(),
      phone: me.phone ?? undefined,
      roleLabel: [...new Set(me.roles.map((role) => role.name))].join(', '),
    },
    organizations: organizationId
      ? [
          {
            id: organizationId,
            name: me.organization?.name || 'Mon organisation',
            acronym: me.organization?.code ?? '',
            country: '',
            active: true,
            environmentReady: true,
            license: {
              reference: '',
              label: 'Gérée par le serveur',
              valid: true,
              startDate: '0001-01-01',
              endDate: '9999-12-31',
            },
            modules: visibleModules(me.permissions),
            projects: [],
          },
        ]
      : [],
  };
}

function visibleModules(permissions: readonly string[]): WorkspaceModule[] {
  const readable = new Set(readableModules(permissions));

  return createCatalogFixtures()
    .filter((module) => readable.has(module.code) && API_CONNECTED_MODULES.includes(module.code))
    .map((module) => ({
      code: module.code,
      name: module.name,
      description: module.description,
      icon: module.icon,
      category: module.category,
    }));
}
