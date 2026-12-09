import { Injector, runInInjectionContext } from '@angular/core';
import { DATA_ACCESS_MODE } from '../../../core/services/data-access-mode';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
import { OrganizationStore, filterOrganizations } from './organization.store';
import { ORGANIZATION_REPOSITORY, InMemoryOrganizationRepository } from './organization.repository';
import { Organization } from './organization.model';
import { TEST_INFORMATION } from './organization.testing';
import { createOrganizationFixtures } from './organization.data';

describe('Répertoire central des organisations', () => {
  it('combine recherche sans accents, identifiant, type, licence et statut', () => {
    const records = createOrganizationFixtures();
    const empty = { search: '', status: '', type: '', license: '' } as const;
    expect(
      filterOrganizations(records, { ...empty, search: ' solidarite SAHEL ' }).map(
        (item) => item.id,
      ),
    ).toEqual(['ORG-048']);
    expect(
      filterOrganizations(records, {
        ...empty,
        search: 'ORG-045',
        status: 'suspended',
        type: 'Association',
        license: 'expired',
      }).length,
    ).toBe(1);
    expect(
      filterOrganizations(records, { ...empty, search: 'ORG-045', status: 'active' }).length,
    ).toBe(0);
    expect(filterOrganizations(records, { ...empty, license: 'expiring' }).length).toBe(5);
    expect(filterOrganizations(records, { ...empty, search: 'inexistant' }).length).toBe(0);
  });
  it('crée un dossier sans licence, environnement, invitation ou activation implicites', async () => {
    const store = TestBed.inject(OrganizationStore);
    const created = await firstValueFrom(store.create(TEST_INFORMATION));
    const second = await firstValueFrom(store.create(TEST_INFORMATION));
    expect(created.id).not.toBe(second.id);
    expect(created.status).toBe('preparing');
    expect(created.license).toBe('unconfigured');
    expect(created.provisioning).toBe('not_started');
    expect(created.invitation).toBe('not_sent');
    expect(created.modules).toEqual([]);
    expect(store.find(created.id)?.name).toBe('Association Élan');
    expect(created.history.length).toBe(1);
  });
  it('conserve les quatre états et les attributions en modifiant les informations', async () => {
    const store = TestBed.inject(OrganizationStore);
    const repository = TestBed.inject(InMemoryOrganizationRepository);
    const original = (await firstValueFrom(repository.list())).find(
      (item) => item.id === 'ORG-045',
    )!;
    const updated = await firstValueFrom(
      store.update(original.id, { ...original, name: 'Nouveau nom' }),
    );
    expect([updated.status, updated.license, updated.provisioning, updated.invitation]).toEqual([
      original.status,
      original.license,
      original.provisioning,
      original.invitation,
    ]);
    expect(updated.modules).toEqual(original.modules);
    expect(updated.createdAt).toBe(original.createdAt);
    expect(updated.history.length).toBe(original.history.length + 1);
    expect(store.find(original.id)?.name).toBe('Nouveau nom');
    expect(
      (await firstValueFrom(repository.list())).find((item) => item.id === original.id)?.name,
    ).toBe('Nouveau nom');
  });
  it('expose chargement, erreur récupérable et résultat vide', () => {
    const response = new Subject<readonly Organization[]>();
    let fail = false;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ORGANIZATION_REPOSITORY,
          useValue: { list: () => (fail ? throwError(() => new Error('hors ligne')) : response) },
        },
      ],
    });
    const store = TestBed.inject(OrganizationStore);
    store.load();
    expect(store.loading()).toBe(true);
    response.next([]);
    response.complete();
    expect(store.loading()).toBe(false);
    expect(store.loaded()).toBe(true);
    expect(store.organizations()).toEqual([]);
    fail = true;
    store.load(true);
    expect(store.error()).toContain('Impossible de charger');
    expect(store.loading()).toBe(false);
  });
  it('préserve une écriture reçue après le début d’une lecture', async () => {
    const response = new Subject<readonly Organization[]>();
    const repository = runInInjectionContext(
      Injector.create({ providers: [{ provide: DATA_ACCESS_MODE, useValue: 'demo' }] }),
      () => new InMemoryOrganizationRepository(),
    );
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ORGANIZATION_REPOSITORY,
          useValue: {
            list: () => response,
            create: (information: typeof TEST_INFORMATION) => repository.create(information),
            update: (id: string, information: typeof TEST_INFORMATION) =>
              repository.update(id, information),
          },
        },
      ],
    });
    const store = TestBed.inject(OrganizationStore);
    store.load();
    const created = await firstValueFrom(store.create(TEST_INFORMATION));
    response.next(createOrganizationFixtures());
    response.complete();
    expect(store.find(created.id)?.name).toBe(TEST_INFORMATION.name);
    expect(store.summary().total).toBe(49);
  });
  it('ignore les champs non administratifs ajoutés accidentellement à une saisie', async () => {
    const repository = TestBed.inject(InMemoryOrganizationRepository);
    const created = await firstValueFrom(repository.create(TEST_INFORMATION));
    const input = {
      ...TEST_INFORMATION,
      id: 'AUTRE',
      status: 'active',
      license: 'active',
      provisioning: 'ready',
      invitation: 'accepted',
      modules: ['M01'],
    };
    const updated = await firstValueFrom(repository.update(created.id, input));
    expect(updated.id).toBe(created.id);
    expect([updated.status, updated.license, updated.provisioning, updated.invitation]).toEqual([
      'preparing',
      'unconfigured',
      'not_started',
      'not_sent',
    ]);
    expect(updated.modules).toEqual([]);
  });
  it('refuse la modification d’un identifiant absent sans créer un dossier', async () => {
    const repository = TestBed.inject(InMemoryOrganizationRepository);
    await expect(firstValueFrom(repository.update('absent', TEST_INFORMATION))).rejects.toThrow(
      'Organisation introuvable',
    );
    expect((await firstValueFrom(repository.list())).length).toBe(48);
  });
  it('ne retire pas les créations lors d’une actualisation du répertoire', async () => {
    const store = TestBed.inject(OrganizationStore);
    const created = await firstValueFrom(store.create(TEST_INFORMATION));
    store.load(true);
    await new Promise((resolve) => setTimeout(resolve, 220));
    expect(store.organizations().length).toBe(49);
    expect(store.find(created.id)?.name).toBe(TEST_INFORMATION.name);
  });
});
