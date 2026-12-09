import type { Organization } from '../organizations/organization.model';
import type { CatalogModule } from '../catalog/catalog-module.model';
import type { License, LicenseSnapshot } from './license.model';
import { addDays } from './license.rules';

/** Migration unique des états fictifs existants ; aucun deuxième référentiel d’organisations/modules. */
export function createLicenseFixtures(
  organizations: readonly Organization[],
  modules: readonly CatalogModule[],
  today: string,
): readonly License[] {
  return organizations
    .filter((org) => org.license !== 'unconfigured')
    .map((org, index) => {
      const id = `LIC-${String(index + 1).padStart(3, '0')}`;
      const state =
        org.license === 'draft' ? 'draft' : org.license === 'suspended' ? 'suspended' : 'issued';
      const endDate = addDays(
        today,
        org.license === 'expired' ? -30 : org.license === 'expiring' ? 10 : 365,
      );
      const information: LicenseSnapshot = {
        organizationId: org.id,
        startDate: addDays(today, -180),
        endDate,
        state,
        moduleIds:
          org.id === 'ORG-048'
            ? modules.filter((module) => module.systemDefined).map((module) => module.id)
            : org.modules.flatMap((code) => {
                const module = modules.find((item) => item.code === code);
                return module ? [module.id] : [];
              }),
        conditions: '',
      };
      return {
        ...information,
        id,
        revision: 1,
        createdAt: org.createdAt,
        updatedAt: org.createdAt,
        legacySample: true,
        history: [
          {
            id: `${id}-seed`,
            date: org.createdAt,
            title: 'Licence enregistrée',
            detail: 'Configuration initiale.',
            after: information,
          },
        ],
      };
    });
}
