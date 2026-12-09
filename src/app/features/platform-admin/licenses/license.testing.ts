import { createCatalogFixtures } from '../catalog/catalog.data';
import type { CatalogModule } from '../catalog/catalog-module.model';
import type { License, LicenseInformation } from './license.model';

export const TEST_LICENSE_INFORMATION: LicenseInformation = {
  organizationId: 'ORG-049',
  startDate: '2026-12-01',
  endDate: '2027-11-30',
  moduleIds: ['MOD-001', 'MOD-002', 'MOD-003', 'MOD-005'],
  conditions: '',
};
export const TEST_LICENSE: License = {
  ...TEST_LICENSE_INFORMATION,
  id: 'LIC-049',
  revision: 1,
  state: 'draft',
  legacySample: false,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  history: [],
};
export const AVAILABLE_MODULES: readonly CatalogModule[] = createCatalogFixtures().map(
  (module) => ({
    ...module,
    development: 'tested',
    availability: 'validated',
    publication: 'published',
  }),
);
