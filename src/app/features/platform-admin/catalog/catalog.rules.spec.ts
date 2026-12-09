import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { InMemoryCatalogRepository } from './catalog.repository';
import { createCatalogFixtures } from './catalog.data';
import { compareVersions, dependencyIssues, publicationBlockers } from './catalog.rules';
import { TEST_MODULE } from './catalog.testing';
import type { CatalogModule, ModuleDependency } from './catalog-module.model';
const dependency = (moduleId: string, minimumVersion = ''): ModuleDependency => ({
  moduleId,
  minimumVersion,
  validation: 'proposed',
});

describe('Catalogue : intégrité des références et états', () => {
  it('référence dix capacités distinctes, toutes déclarées, non disponibles et non publiées', () => {
    const modules = createCatalogFixtures();
    expect(modules.length).toBe(10);
    expect(new Set(modules.map((module) => module.code)).size).toBe(10);
    expect(
      modules.filter((module) => module.category === 'base').map((module) => module.code),
    ).toEqual(['M01', 'M02', 'M03', 'M05']);
    expect(
      modules.every(
        (module) =>
          module.development === 'declared' &&
          module.availability === 'unavailable' &&
          module.publication === 'unpublished',
      ),
    ).toBe(true);
    expect(
      modules.every(
        (module) =>
          module.demoCommercial.available && module.demoCommercial.publication === 'published',
      ),
    ).toBe(true);
    expect(
      modules.every(
        (module) => module.permissions.length === 0 && module.dependencies.length === 0,
      ),
    ).toBe(true);
    expect(dependencyIssues(modules)).toEqual([]);
  });
  it('garantit l’unicité des codes normalisés et ne consomme pas d’identifiant sur erreur', async () => {
    const repository = TestBed.runInInjectionContext(() => new InMemoryCatalogRepository());
    await expect(
      firstValueFrom(repository.create({ ...TEST_MODULE, code: ' m01 ' })),
    ).rejects.toThrow('déjà utilisé');
    const created = await firstValueFrom(repository.create({ ...TEST_MODULE, code: ' m11 ' }));
    expect(created.code).toBe('M11');
    expect(created.id).toBe('MOD-011');
    await expect(firstValueFrom(repository.create(TEST_MODULE))).rejects.toThrow('déjà utilisé');
    expect((await firstValueFrom(repository.list())).length).toBe(11);
  });
  it('préserve code, catégorie initiale, disponibilité et publication lors des modifications', async () => {
    const repository = TestBed.runInInjectionContext(() => new InMemoryCatalogRepository());
    const original = createCatalogFixtures()[0]!;
    await expect(
      firstValueFrom(repository.update(original.id, { ...original, code: 'M99' })),
    ).rejects.toThrow('stable');
    await expect(
      firstValueFrom(repository.update(original.id, { ...original, category: 'complementary' })),
    ).rejects.toThrow('classification');
    const created = await firstValueFrom(
      repository.create({
        ...TEST_MODULE,
        development: 'tested',
        availability: 'validated',
        publication: 'published',
      } as typeof TEST_MODULE),
    );
    const updated = await firstValueFrom(
      repository.update(created.id, {
        ...TEST_MODULE,
        name: 'Nom modifié',
        id: 'FAUX',
        publication: 'published',
        availability: 'validated',
      } as typeof TEST_MODULE),
    );
    expect(updated.id).toBe(created.id);
    expect(updated.createdAt).toBe(created.createdAt);
    expect([updated.development, updated.availability, updated.publication]).toEqual([
      'declared',
      'unavailable',
      'unpublished',
    ]);
    expect(updated.history.length).toBe(2);
  });
  it('refuse auto-dépendance, référence absente et prérequis en double', async () => {
    const repository = TestBed.runInInjectionContext(() => new InMemoryCatalogRepository());
    const module = createCatalogFixtures().find((item) => item.code === 'M04')!;
    await expect(
      firstValueFrom(
        repository.update(module.id, { ...module, dependencies: [dependency(module.id)] }),
      ),
    ).rejects.toThrow('lui-même');
    await expect(
      firstValueFrom(
        repository.update(module.id, { ...module, dependencies: [dependency('absent')] }),
      ),
    ).rejects.toThrow('inexistant');
    await expect(
      firstValueFrom(
        repository.update(module.id, {
          ...module,
          dependencies: [dependency('MOD-001'), dependency('MOD-001')],
        }),
      ),
    ).rejects.toThrow('double');
  });
  it('détecte un cycle à trois modules et conserve le dernier graphe valide', async () => {
    const repository = TestBed.runInInjectionContext(() => new InMemoryCatalogRepository());
    const modules = createCatalogFixtures();
    const a = modules.find((item) => item.code === 'M04')!;
    const b = modules.find((item) => item.code === 'M06')!;
    const c = modules.find((item) => item.code === 'M08')!;
    await firstValueFrom(repository.update(a.id, { ...a, dependencies: [dependency(b.id)] }));
    await firstValueFrom(repository.update(b.id, { ...b, dependencies: [dependency(c.id)] }));
    await expect(
      firstValueFrom(repository.update(c.id, { ...c, dependencies: [dependency(a.id)] })),
    ).rejects.toThrow(/circulaire.*M04.*M06.*M08.*M04/);
    const saved = await firstValueFrom(repository.list());
    expect(saved.find((module) => module.id === c.id)?.dependencies).toEqual([]);
    expect(dependencyIssues(saved)).toEqual([]);
  });
  it('refuse une dépendance du noyau vers un complément, directe ou indirecte', () => {
    const graph = createCatalogFixtures().map((module) => ({
      ...module,
      dependencies:
        module.code === 'M01'
          ? [dependency('MOD-002')]
          : module.code === 'M02'
            ? [dependency('MOD-010')]
            : [],
    }));
    const errors = dependencyIssues(graph).join(' ');
    expect(errors).toContain('M01 est un module de base');
    expect(errors).toContain('M02 est un module de base');
    expect(errors).toContain('M10');
  });
  it('compare numériquement les versions et recontrôle les contraintes entrantes', async () => {
    expect(compareVersions('0.10.0', '0.2.0')).toBe(1);
    const repository = TestBed.runInInjectionContext(() => new InMemoryCatalogRepository());
    const module = createCatalogFixtures().find((item) => item.code === 'M04')!;
    await expect(
      firstValueFrom(
        repository.create({ ...TEST_MODULE, dependencies: [dependency(module.id, '1.0.0')] }),
      ),
    ).rejects.toThrow('version déclarée');
    await firstValueFrom(repository.update(module.id, { ...module, version: '1.0.0' }));
    await firstValueFrom(
      repository.create({ ...TEST_MODULE, dependencies: [dependency(module.id, '1.0.0')] }),
    );
    await expect(
      firstValueFrom(repository.update(module.id, { ...module, version: '0.1.0' })),
    ).rejects.toThrow('M11 requiert M04');
  });
  it('autorise des échanges facultatifs réciproques sans créer de cycle obligatoire', async () => {
    const repository = TestBed.runInInjectionContext(() => new InMemoryCatalogRepository());
    const a = createCatalogFixtures().find((item) => item.code === 'M04')!;
    const b = createCatalogFixtures().find((item) => item.code === 'M06')!;
    await firstValueFrom(
      repository.update(a.id, {
        ...a,
        interactions: [
          {
            moduleId: b.id,
            direction: 'consumes',
            description: 'Échange proposé A.',
            validation: 'confirmed',
          },
        ],
      }),
    );
    await firstValueFrom(
      repository.update(b.id, {
        ...b,
        interactions: [
          {
            moduleId: a.id,
            direction: 'consumes',
            description: 'Échange proposé B.',
            validation: 'proposed',
          },
        ],
      }),
    );
    const saved = await firstValueFrom(repository.list());
    expect(dependencyIssues(saved)).toEqual([]);
    expect(saved.find((module) => module.id === a.id)?.interactions[0]?.validation).toBe(
      'proposed',
    );
  });
  it('refuse interactions absentes ou autoréférentes et versions invalides', async () => {
    const repository = TestBed.runInInjectionContext(() => new InMemoryCatalogRepository());
    const module = createCatalogFixtures()[0]!;
    await expect(
      firstValueFrom(
        repository.update(module.id, {
          ...module,
          interactions: [
            {
              moduleId: module.id,
              direction: 'consumes',
              description: 'Exemple',
              validation: 'proposed',
            },
          ],
        }),
      ),
    ).rejects.toThrow('autre module');
    await expect(
      firstValueFrom(
        repository.create({
          ...TEST_MODULE,
          interactions: [
            {
              moduleId: 'absent',
              direction: 'provides',
              description: 'Exemple',
              validation: 'proposed',
            },
          ],
        }),
      ),
    ).rejects.toThrow('inexistant');
    await expect(
      firstValueFrom(repository.create({ ...TEST_MODULE, version: '1.0' })),
    ).rejects.toThrow('x.y.z');
  });
  it('ne rend pas un module publiable par sa simple déclaration ou une dépendance proposée', () => {
    const modules = createCatalogFixtures();
    expect(publicationBlockers(modules[0]!, modules).length).toBeGreaterThan(1);
    const candidate: CatalogModule = {
      ...modules[0]!,
      development: 'tested',
      availability: 'validated',
      dependencies: [dependency('MOD-002')],
    };
    expect(publicationBlockers(candidate, [...modules.slice(1), candidate]).join(' ')).toContain(
      'propositions',
    );
  });
});
