import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { CATALOG_REPOSITORY } from '../catalog/catalog.repository';
import { InMemoryOrganizationRepository } from '../organizations/organization.repository';
import { TEST_INFORMATION } from '../organizations/organization.testing';
import { LICENSE_DATE } from './license.clock';
import { InMemoryLicenseRepository } from './license.repository';
import { LicenseStore } from './license.store';
import { OrganizationStore } from '../organizations/organization.store';
import { CatalogStore } from '../catalog/catalog.store';
import { TEST_LICENSE_INFORMATION, AVAILABLE_MODULES } from './license.testing';

function configure(available = true): void {
  TestBed.configureTestingModule({
    providers: [
      { provide: LICENSE_DATE, useValue: () => '2026-12-01' },
      ...(available
        ? [{ provide: CATALOG_REPOSITORY, useValue: { list: () => of(AVAILABLE_MODULES) } }]
        : []),
    ],
  });
}
describe('Repository des licences simulées', () => {
  it('reprend une seule fois les exemples existants et crée un brouillon sans activation', async () => {
    configure();
    const organizations = TestBed.inject(InMemoryOrganizationRepository);
    const org = await firstValueFrom(organizations.create(TEST_INFORMATION));
    const repository = TestBed.inject(InMemoryLicenseRepository);
    const original = await firstValueFrom(repository.list());
    expect(original.length).toBe(48);
    const input = {
      ...TEST_LICENSE_INFORMATION,
      organizationId: org.id,
      state: 'issued',
      id: 'FAUX',
    };
    const created = await firstValueFrom(repository.create(input));
    expect(created.id).toBe('LIC-049');
    expect(created.state).toBe('draft');
    expect(created.legacySample).toBe(false);
    expect(created.history[0]?.after.state).toBe('draft');
    await expect(firstValueFrom(repository.create(input))).rejects.toThrow('déjà une licence');
    expect((await firstValueFrom(repository.list())).length).toBe(49);
    expect(
      (await firstValueFrom(organizations.list())).find((item) => item.id === org.id)?.status,
    ).toBe('preparing');
  });
  it('refuse les organisations absentes, dates inversées et socles incomplets', async () => {
    configure();
    const repository = TestBed.inject(InMemoryLicenseRepository);
    await expect(firstValueFrom(repository.create(TEST_LICENSE_INFORMATION))).rejects.toThrow(
      'n’existe pas',
    );
    const org = await firstValueFrom(
      TestBed.inject(InMemoryOrganizationRepository).create(TEST_INFORMATION),
    );
    await expect(
      firstValueFrom(
        repository.create({
          ...TEST_LICENSE_INFORMATION,
          organizationId: org.id,
          endDate: '2026-01-01',
        }),
      ),
    ).rejects.toThrow('postérieure');
    await expect(
      firstValueFrom(
        repository.create({ ...TEST_LICENSE_INFORMATION, organizationId: org.id, moduleIds: [] }),
      ),
    ).rejects.toThrow('socle commercial');
  });
  it('préserve l’association, détecte les conflits et exige un motif de modification pour une licence émise', async () => {
    configure();
    const repository = TestBed.inject(InMemoryLicenseRepository);
    const draft = (await firstValueFrom(repository.list())).find((item) => item.state === 'draft')!;
    await expect(
      firstValueFrom(repository.update(draft.id, draft, draft.revision - 1)),
    ).rejects.toThrow('modifié');
    await expect(
      firstValueFrom(
        repository.update(draft.id, { ...draft, organizationId: 'ORG-001' }, draft.revision),
      ),
    ).rejects.toThrow('remplacée');
    const input = { ...draft, conditions: 'Note mise à jour', state: 'issued', id: 'FAUX' };
    const updated = await firstValueFrom(repository.update(draft.id, input, draft.revision));
    expect(updated.state).toBe('draft');
    expect(updated.id).toBe(draft.id);
    expect(updated.revision).toBe(draft.revision + 1);
    expect(updated.history[0]?.before?.conditions).toBe(draft.conditions);
    const issued = (await firstValueFrom(repository.list())).find(
      (item) => item.state === 'issued',
    )!;
    await expect(
      firstValueFrom(repository.update(issued.id, issued, issued.revision)),
    ).rejects.toThrow('motif');
  });
  it('exécute suspension, réactivation et prolongation avec historique sans lever une suspension', async () => {
    configure();
    const repository = TestBed.inject(InMemoryLicenseRepository);
    const issued = (await firstValueFrom(repository.list())).find(
      (item) => item.organizationId === 'ORG-048',
    )!;
    const suspended = await firstValueFrom(
      repository.execute(issued.id, {
        action: 'suspend',
        reason: 'Pause convenue',
        expectedRevision: issued.revision,
      }),
    );
    expect(suspended.state).toBe('suspended');
    const extended = await firstValueFrom(
      repository.execute(issued.id, {
        action: 'renew',
        reason: 'Prolongation convenue',
        endDate: '2028-01-01',
        expectedRevision: suspended.revision,
      }),
    );
    expect(extended.state).toBe('suspended');
    expect(extended.startDate).toBe(issued.startDate);
    expect(extended.moduleIds).toEqual(issued.moduleIds);
    const reactivated = await firstValueFrom(
      repository.execute(issued.id, {
        action: 'reactivate',
        reason: 'Conditions rétablies',
        expectedRevision: extended.revision,
      }),
    );
    expect(reactivated.state).toBe('issued');
    expect(reactivated.history.length).toBe(4);
    expect(reactivated.history[1]?.before?.endDate).toBe(issued.endDate);
    expect(reactivated.history[1]?.after.endDate).toBe('2028-01-01');
  });
  it('émet et réactive les dix modules de démo sans modifier leur état technique', async () => {
    configure(false);
    const repository = TestBed.inject(InMemoryLicenseRepository);
    const licenses = await firstValueFrom(repository.list());
    const draft = licenses.find((item) => item.state === 'draft')!;
    const issued = await firstValueFrom(
      repository.execute(draft.id, {
        action: 'issue',
        reason: 'Parcours commercial de démo',
        expectedRevision: draft.revision,
      }),
    );
    const suspended = await firstValueFrom(
      repository.execute(issued.id, {
        action: 'suspend',
        reason: 'Pause',
        expectedRevision: issued.revision,
      }),
    );
    const renewed = await firstValueFrom(
      repository.execute(issued.id, {
        action: 'renew',
        reason: 'Extension',
        endDate: '2028-01-01',
        expectedRevision: suspended.revision,
      }),
    );
    expect(renewed.state).toBe('suspended');
    const reactivated = await firstValueFrom(
      repository.execute(issued.id, {
        action: 'reactivate',
        reason: 'Reprise',
        expectedRevision: renewed.revision,
      }),
    );
    expect(reactivated.state).toBe('issued');
  });
  it('présente des configurations base seule, enrichies et complètes dans les données par défaut', async () => {
    configure(false);
    const repository = TestBed.inject(InMemoryLicenseRepository);
    const licenses = await firstValueFrom(repository.list());
    expect(licenses.some((license) => license.moduleIds.length === 4)).toBe(true);
    expect(
      licenses.some((license) => license.moduleIds.length > 4 && license.moduleIds.length < 10),
    ).toBe(true);
    expect(
      licenses.find((license) => license.organizationId === 'ORG-048')?.moduleIds,
    ).toHaveLength(10);
  });
  it('répercute les écritures dans les organisations et les totaux sans muter leur statut', async () => {
    configure();
    const organizations = TestBed.inject(OrganizationStore);
    organizations.load();
    const licenses = TestBed.inject(LicenseStore);
    TestBed.inject(CatalogStore).load();
    await expect.poll(() => licenses.loaded() && organizations.loaded()).toBe(true);
    expect(licenses.summary().active).toBe(42);
    expect(licenses.summary().expiring).toBe(5);
    const license = licenses.forOrganization('ORG-048')!;
    await firstValueFrom(
      licenses.execute(license.id, {
        action: 'suspend',
        reason: 'Pause de test',
        expectedRevision: license.revision,
      }),
    );
    expect(organizations.find('ORG-048')?.license).toBe('suspended');
    expect(organizations.find('ORG-048')?.status).toBe('active');
    expect(licenses.summary().active).toBe(41);
    expect(licenses.summary().expiring).toBe(4);
    licenses.load(true);
    await expect.poll(() => licenses.loading()).toBe(false);
    expect(organizations.find('ORG-048')?.license).toBe('suspended');
  });
});
