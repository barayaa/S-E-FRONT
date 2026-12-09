import { Injector, runInInjectionContext } from '@angular/core';
import { DATA_ACCESS_MODE } from '../../../core/services/data-access-mode';
import { TestBed } from '@angular/core/testing';
import { Subject, firstValueFrom, of, throwError } from 'rxjs';
import { CatalogStore, filterCatalog } from './catalog.store';
import { CATALOG_REPOSITORY, InMemoryCatalogRepository } from './catalog.repository';
import { createCatalogFixtures } from './catalog.data';
import type { CatalogModule } from './catalog-module.model';
import { TEST_MODULE } from './catalog.testing';

describe('Source centrale du catalogue', () => {
  it('combine les filtres et une recherche sans accents', () => {
    const modules = createCatalogFixtures();
    const filters = {
      search: '',
      category: '',
      development: '',
      publication: '',
      availability: '',
    } as const;
    expect(
      filterCatalog(modules, { ...filters, search: 'evaluation' }).map((item) => item.code),
    ).toContain('M07');
    expect(
      filterCatalog(modules, {
        ...filters,
        category: 'base',
        development: 'declared',
        publication: 'unpublished',
        availability: 'unavailable',
      }).length,
    ).toBe(4);
    expect(filterCatalog(modules, { ...filters, publication: 'published' })).toEqual([]);
    expect(filterCatalog(modules, { ...filters, search: 'M04', category: 'base' })).toEqual([]);
  });
  it('préserve une création face à une lecture tardive et met à jour les synthèses', async () => {
    const response = new Subject<readonly CatalogModule[]>();
    const repository = runInInjectionContext(
      Injector.create({ providers: [{ provide: DATA_ACCESS_MODE, useValue: 'demo' }] }),
      () => new InMemoryCatalogRepository(),
    );
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CATALOG_REPOSITORY,
          useValue: {
            list: () => response,
            create: repository.create.bind(repository),
            update: repository.update.bind(repository),
          },
        },
      ],
    });
    const store = TestBed.inject(CatalogStore);
    store.load();
    expect(store.loading()).toBe(true);
    const created = await firstValueFrom(store.create(TEST_MODULE));
    response.next(createCatalogFixtures());
    response.complete();
    expect(store.modules().length).toBe(11);
    expect(store.byCode('M11')?.id).toBe(created.id);
    expect(store.summary()).toEqual({
      total: 11,
      base: 4,
      complementary: 7,
      published: 10,
      available: 0,
    });
    await firstValueFrom(store.update(created.id, { ...TEST_MODULE, name: 'Nouveau nom' }));
    expect(store.find(created.id)?.name).toBe('Nouveau nom');
  });
  it('affiche une erreur de lecture récupérable puis accepte un catalogue vide', () => {
    let fail = true;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CATALOG_REPOSITORY,
          useValue: { list: () => (fail ? throwError(() => new Error()) : of([])) },
        },
      ],
    });
    const store = TestBed.inject(CatalogStore);
    store.load();
    expect(store.error()).toContain('Impossible');
    expect(store.loading()).toBe(false);
    fail = false;
    store.load(true);
    expect(store.error()).toBe('');
    expect(store.loaded()).toBe(true);
    expect(store.summary().total).toBe(0);
  });
});
