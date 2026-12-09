import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { OrganizationStore } from '../organizations/organization.store';
import { ORGANIZATION_REPOSITORY } from '../organizations/organization.repository';
import { createOrganizationFixtures } from '../organizations/organization.data';
import { of } from 'rxjs';
import { CatalogStore } from '../catalog/catalog.store';
import { TEST_MODULE } from '../catalog/catalog.testing';

function dashboard(): DashboardComponent {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: ORGANIZATION_REPOSITORY,
        useValue: { list: () => of(createOrganizationFixtures()) },
      },
    ],
  });
  return TestBed.runInInjectionContext(() => new DashboardComponent());
}
describe('Tableau de bord relié au répertoire central', () => {
  it('calcule les totaux et les récents depuis les organisations', async () => {
    const component = dashboard();
    await expect.poll(() => component.licenses.loaded()).toBe(true);
    const demo = component.demo();
    expect(demo.organizations.total).toBe(48);
    expect(
      demo.organizations.active + demo.organizations.suspended + demo.organizations.preparing,
    ).toBe(48);
    expect(demo.provisioning.running + demo.provisioning.failed).toBe(3);
    expect(demo.licenses.active).toBe(42);
    expect(demo.licenses.expiringWithin30Days).toBe(5);
    expect(component.history().at(-1)?.total).toBe(48);
    expect(component.organizations()[0]?.id).toBe('ORG-048');
  });
  it('dérive les modules référencés et publiés du catalogue et reflète ses modifications', async () => {
    const component = TestBed.runInInjectionContext(() => new DashboardComponent());
    const catalog = TestBed.inject(CatalogStore);
    await expect.poll(() => catalog.loaded()).toBe(true);
    expect(component.demo().modules).toEqual({
      total: 10,
      base: 4,
      complementary: 6,
      published: 10,
      available: 0,
    });
    await firstValueFrom(catalog.create(TEST_MODULE));
    expect(component.demo().modules.total).toBe(11);
    expect(component.demo().modules.published).toBe(10);
  });
  it('change la période du graphique et garde le total cohérent', () => {
    const component = dashboard();
    expect(component.series().length).toBe(6);
    expect(component.growth()).toBe(19);
    component.range.set(3);
    expect(component.series().length).toBe(3);
    expect(component.growth()).toBe(10);
    expect(component.points().at(-1)?.total).toBe(48);
  });
  it('reflète immédiatement une création et une modification du répertoire', async () => {
    const component = TestBed.runInInjectionContext(() => new DashboardComponent());
    const store = TestBed.inject(OrganizationStore);
    // Attend la lecture initiale du repository de démonstration.
    await new Promise((resolve) => setTimeout(resolve, 220));
    const { createOrganizationFixtures: fixtures } =
      await import('../organizations/organization.data');
    const information = { ...fixtures()[0]!, name: 'Nouvelle organisation démo' };
    const created = await firstValueFrom(store.create(information));
    expect(component.demo().organizations.total).toBe(49);
    expect(component.demo().organizations.preparing).toBe(4);
    expect(component.organizations()[0]?.name).toBe(information.name);
    expect(component.points().at(-1)?.total).toBe(49);
    await firstValueFrom(
      store.update(created.id, { ...information, name: 'Dénomination modifiée' }),
    );
    expect(component.organizations()[0]?.name).toBe('Dénomination modifiée');
    expect(component.activity()[0]?.title).toBe('Informations générales modifiées');
  });
});
