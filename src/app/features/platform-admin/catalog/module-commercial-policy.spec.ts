import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { DemoSessionService } from '../../../core/services/demo-session.service';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { APP_CONFIGURATION } from '../../../core/services/app-configuration';
import { DATA_ACCESS_MODE } from '../../../core/services/data-access-mode';
import { createCatalogFixtures } from './catalog.data';
import { CATALOG_REPOSITORY, InMemoryCatalogRepository } from './catalog.repository';
import { CatalogStore } from './catalog.store';
import { commercialState, moduleCommercialIssues } from './module-commercial-policy';
import { InMemoryOrganizationRepository } from '../organizations/organization.repository';
import { InMemoryLicenseRepository } from '../licenses/license.repository';
import { eligibilityIssues } from '../licenses/license.rules';
import { TEST_LICENSE_INFORMATION } from '../licenses/license.testing';

describe('Séparation du parcours commercial et de la disponibilité technique', () => {
  it('rend les dix modules commercialisables dans la démo sans modifier leur état technique réel', () => {
    const modules = createCatalogFixtures();
    expect(
      modules.every(
        (module) =>
          commercialState(module, 'demo').available &&
          commercialState(module, 'demo').publication === 'published',
      ),
    ).toBe(true);
    expect(
      modules.every(
        (module) =>
          module.development === 'declared' &&
          module.availability === 'unavailable' &&
          module.publication === 'unpublished',
      ),
    ).toBe(true);
    expect(eligibilityIssues(TEST_LICENSE_INFORMATION, modules, 'demo')).toEqual([]);
    expect(eligibilityIssues(TEST_LICENSE_INFORMATION, modules, 'api')).toHaveLength(4);
  });
  it('contrôle toujours les dépendances et versions en mode de démonstration', () => {
    const modules = createCatalogFixtures().map((module) =>
      module.code === 'M04'
        ? {
            ...module,
            dependencies: [
              { moduleId: 'MOD-006', minimumVersion: '2.0.0', validation: 'proposed' as const },
            ],
          }
        : module,
    );
    const issues = eligibilityIssues(
      {
        ...TEST_LICENSE_INFORMATION,
        moduleIds: [...TEST_LICENSE_INFORMATION.moduleIds, 'MOD-004'],
      },
      modules,
      'demo',
    ).join(' ');
    expect(issues).toContain('M04 nécessite M06');
    expect(issues).toContain('version de M06');
    const acceptable = modules.map((module) =>
      module.code === 'M04'
        ? {
            ...module,
            dependencies: [
              { moduleId: 'MOD-001', minimumVersion: '0.1.0', validation: 'proposed' as const },
            ],
          }
        : module,
    );
    expect(
      eligibilityIssues(
        {
          ...TEST_LICENSE_INFORMATION,
          moduleIds: [...TEST_LICENSE_INFORMATION.moduleIds, 'MOD-004'],
        },
        acceptable,
        'demo',
      ),
    ).toEqual([]);
    expect(
      moduleCommercialIssues(acceptable.find((module) => module.code === 'M04')!, 'api').join(' '),
    ).toContain('propositions');
  });
  it('ignore les indicateurs de démonstration en mode API, y compris dans les compteurs', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_CONFIGURATION,
          useValue: { production: true, dataMode: 'api', apiBaseUrl: '/api' },
        },
        { provide: CATALOG_REPOSITORY, useValue: { list: () => of(createCatalogFixtures()) } },
      ],
    });
    expect(TestBed.inject(DATA_ACCESS_MODE)).toBe('api');
    const store = TestBed.inject(CatalogStore);
    store.load();
    expect(store.summary().published).toBe(0);
    expect(store.summary().available).toBe(0);
  });
  it('n’utilise pas la session de démonstration comme autorisation en mode API', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: DATA_ACCESS_MODE, useValue: 'api' }],
    });
    expect(() => TestBed.inject(DemoSessionService).enter()).toThrow('mode API');
    await RouterTestingHarness.create('/platform-admin');
    expect(TestBed.inject(Router).url).toBe('/connexion');
  });
  it.each([InMemoryOrganizationRepository, InMemoryCatalogRepository, InMemoryLicenseRepository])(
    'refuse un adaptateur mémoire en mode API (%s)',
    (adapter) => {
      TestBed.configureTestingModule({
        providers: [{ provide: DATA_ACCESS_MODE, useValue: 'api' }],
      });
      expect(() => TestBed.inject<unknown>(adapter)).toThrow('interdit en mode API');
    },
  );
});
