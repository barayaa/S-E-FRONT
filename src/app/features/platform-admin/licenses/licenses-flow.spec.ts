import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { routes } from '../../../app.routes';
import { DemoSessionService } from '../../../core/services/demo-session.service';
import { InMemoryOrganizationRepository } from '../organizations/organization.repository';
import { TEST_INFORMATION } from '../organizations/organization.testing';
import { OrganizationFormComponent } from '../organizations/organization-form/organization-form.component';
import { OrganizationStore } from '../organizations/organization.store';
import { DashboardComponent } from '../dashboard/dashboard.component';
import { CATALOG_REPOSITORY } from '../catalog/catalog.repository';
import { LicenseStore } from './license.store';
import { LicenseFormComponent } from './license-form/license-form.component';
import { LicenseListComponent } from './license-list/license-list.component';
import { LicenseDetailComponent } from './license-detail/license-detail.component';
import { LICENSE_DATE } from './license.clock';
import { LICENSE_REPOSITORY, LicenseRepository } from './license.repository';
import { TEST_LICENSE, TEST_LICENSE_INFORMATION, AVAILABLE_MODULES } from './license.testing';

function configure(available = false, repository?: LicenseRepository): void {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      { provide: LICENSE_DATE, useValue: () => '2026-12-01' },
      ...(available
        ? [{ provide: CATALOG_REPOSITORY, useValue: { list: () => of(AVAILABLE_MODULES) } }]
        : []),
      ...(repository ? [{ provide: LICENSE_REPOSITORY, useValue: repository }] : []),
    ],
  });
  TestBed.inject(DemoSessionService).enter();
}
function component<T>(harness: RouterTestingHarness, type: new (...args: never[]) => T): T {
  const find = (debug: typeof harness.fixture.debugElement): T | undefined => {
    if (debug.componentInstance instanceof type) return debug.componentInstance as T;
    for (const child of debug.children) {
      const result = find(child);
      if (result) return result;
    }
    return undefined;
  };
  const result = find(harness.fixture.debugElement);
  if (!result) throw new Error('Composant absent');
  return result;
}
async function ready(harness: RouterTestingHarness): Promise<void> {
  await expect
    .poll(() => TestBed.inject(LicenseStore).loaded() && TestBed.inject(OrganizationStore).loaded())
    .toBe(true);
  harness.detectChanges();
  await harness.fixture.whenStable();
}
describe('Parcours de gestion des licences', () => {
  it('ouvre le registre depuis le menu et combine recherche, filtres et pagination', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/licences');
    await ready(harness);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Licences');
    const list = component(harness, LicenseListComponent);
    expect(list.rows().length).toBe(10);
    list.page.set(5);
    expect(list.rows().length).toBe(8);
    list.filters.controls.status.setValue('expiring');
    harness.detectChanges();
    expect(list.page()).toBe(1);
    expect(list.filtered().length).toBe(5);
    list.filters.controls.search.setValue('solidarite');
    harness.detectChanges();
    expect(list.filtered().length).toBe(1);
    list.filters.controls.search.setValue('inconnu');
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Aucune licence trouvée');
    list.reset();
    expect(list.filtered().length).toBe(48);
  });
  it('crée et modifie un brouillon, puis le retrouve dans l’organisation sans activation', async () => {
    configure();
    const org = await firstValueFrom(
      TestBed.inject(InMemoryOrganizationRepository).create(TEST_INFORMATION),
    );
    const harness = await RouterTestingHarness.create(
      `/platform-admin/licences/nouvelle?organisation=${org.id}`,
    );
    await ready(harness);
    const editor = component(harness, LicenseFormComponent);
    expect(editor.form.controls.organizationId.value).toBe(org.id);
    expect(editor.form.controls.moduleIds.value.length).toBe(4);
    editor.form.patchValue({
      startDate: '2026-12-01',
      endDate: '2027-11-30',
      conditions: 'Proposition sans prix',
    });
    expect(editor.duration()).toBe(365);
    expect(editor.eligibility()).toEqual([]);
    editor.submit();
    await expect.poll(() => TestBed.inject(Router).url).toContain('/licences/LIC-049');
    harness.detectChanges();
    await harness.fixture.whenStable();
    const store = TestBed.inject(LicenseStore);
    const license = store.forOrganization(org.id)!;
    expect(license.state).toBe('draft');
    expect(harness.routeNativeElement?.textContent).toContain('Brouillon');
    await harness.navigateByUrl(`/platform-admin/licences/${license.id}/modifier`);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const editing = component(harness, LicenseFormComponent);
    editing.toggle('MOD-004');
    editing.form.controls.conditions.setValue('Proposition révisée');
    editing.submit();
    await expect.poll(() => store.find(license.id)?.revision).toBe(2);
    await harness.fixture.whenStable();
    expect(store.find(license.id)?.moduleIds.length).toBe(5);
    await harness.navigateByUrl(`/platform-admin/organisations/${org.id}?section=license`);
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(license.id);
    expect(TestBed.inject(OrganizationStore).find(org.id)?.status).toBe('preparing');
    expect(TestBed.inject(OrganizationStore).find(org.id)?.license).toBe('draft');
  });
  it('crée une organisation, émet sa licence et modifie les modules et dates après émission', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/organisations/nouvelle');
    await ready(harness);
    const organizationEditor = component(harness, OrganizationFormComponent);
    organizationEditor.form.setValue(TEST_INFORMATION);
    organizationEditor.submit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const organizations = TestBed.inject(OrganizationStore);
    const org = organizations
      .organizations()
      .find((entry) => entry.name === TEST_INFORMATION.name)!;
    await harness.navigateByUrl(`/platform-admin/licences/nouvelle?organisation=${org.id}`);
    await ready(harness);
    const editor = component(harness, LicenseFormComponent);
    editor.form.patchValue({ startDate: '2026-12-01', endDate: '2027-11-30' });
    for (const module of editor.otherModules()) editor.toggle(module.id);
    expect(editor.issues()).toEqual([]);
    expect(editor.eligibility()).toEqual([]);
    editor.submit();
    const store = TestBed.inject(LicenseStore);
    await expect.poll(() => store.forOrganization(org.id)).toBeDefined();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const license = store.forOrganization(org.id)!;
    const detail = component(harness, LicenseDetailComponent);
    expect(detail.store.status(license)).toBe('draft');
    detail.openAction('issue');
    detail.actionForm.controls.reason.setValue('Ouverture de la licence');
    detail.confirmAction();
    await expect.poll(() => store.find(license.id)?.state).toBe('issued');
    expect(store.status(store.find(license.id)!)).toBe('active');
    expect(organizations.find(org.id)?.license).toBe('active');
    expect(organizations.find(org.id)?.modules).toHaveLength(10);
    expect(organizations.find(org.id)?.status).toBe('preparing');
    await harness.navigateByUrl(`/platform-admin/licences/${license.id}/modifier`);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const amendment = component(harness, LicenseFormComponent);
    amendment.form.patchValue({
      endDate: '2028-11-30',
      moduleIds: ['MOD-001', 'MOD-002', 'MOD-003', 'MOD-005', 'MOD-006'],
    });
    amendment.submit();
    expect(amendment.form.controls.changeReason.invalid).toBe(true);
    amendment.form.controls.changeReason.setValue('Adaptation du périmètre convenu');
    amendment.submit();
    await expect.poll(() => store.find(license.id)?.revision).toBe(3);
    expect(store.find(license.id)?.state).toBe('issued');
    expect(store.find(license.id)?.endDate).toBe('2028-11-30');
    expect(organizations.find(org.id)?.modules).toHaveLength(5);
    expect(store.find(license.id)?.history[0]?.before?.moduleIds).toHaveLength(10);
    expect(store.find(license.id)?.history[0]?.after.moduleIds).toHaveLength(5);
  });
  it('ne surcharge pas les écrans avec les mentions de prototype', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/licences');
    await ready(harness);
    for (const path of [
      '/platform-admin/licences',
      '/platform-admin/organisations',
      '/platform-admin/catalogue',
      '/platform-admin',
      '/platform-admin/licences/LIC-048',
    ]) {
      await harness.navigateByUrl(path);
      await harness.fixture.whenStable();
      harness.detectChanges();
      expect(harness.routeNativeElement?.textContent ?? '').not.toMatch(
        /démonstration|données fictives|simul[ée]|v0\.1/i,
      );
    }
  });
  it('contrôle les dates, le socle et l’émission dans une confirmation explicite', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/licences/LIC-046/modifier');
    await ready(harness);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const editor = component(harness, LicenseFormComponent);
    editor.form.patchValue({ startDate: '2027-02-01', endDate: '2027-01-01', moduleIds: [] });
    editor.submit();
    harness.detectChanges();
    expect(editor.issues().join(' ')).toContain('postérieure');
    expect(editor.issues().join(' ')).toContain('socle commercial');
    await harness.navigateByUrl('/platform-admin/licences/LIC-046');
    await harness.fixture.whenStable();
    harness.detectChanges();
    const detail = component(harness, LicenseDetailComponent);
    detail.openAction('issue');
    detail.actionForm.controls.reason.setValue('Vérification du dossier');
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(detail.actionBlockers()).toEqual([]);
    expect(
      document.querySelector<HTMLButtonElement>('.modal-actions button[type="submit"]')?.disabled,
    ).toBe(false);
    detail.closeAction();
  });
  it('enregistre une suspension avec motif et actualise le dashboard sans suspendre l’organisation', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/licences/LIC-048');
    await ready(harness);
    const detail = component(harness, LicenseDetailComponent);
    detail.openAction('suspend');
    detail.actionForm.controls.reason.setValue('Demande administrative fictive');
    harness.detectChanges();
    expect(detail.actionBlockers()).toEqual([]);
    detail.confirmAction();
    await expect.poll(() => detail.store.find('LIC-048')?.state).toBe('suspended');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(detail.action()).toBeNull();
    expect(detail.success()).toContain('enregistrée');
    detail.section.set('history');
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Demande administrative fictive');
    expect(TestBed.inject(OrganizationStore).find('ORG-048')?.status).toBe('active');
    await harness.navigateByUrl('/platform-admin');
    await harness.fixture.whenStable();
    harness.detectChanges();
    const dashboard = component(harness, DashboardComponent);
    expect(dashboard.demo().licenses.active).toBe(41);
    expect(dashboard.demo().licenses.expiringWithin30Days).toBe(4);
  });
  it('réalise émission, prolongation et réactivation avec les données de démonstration par défaut', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/licences/LIC-046');
    await ready(harness);
    const detail = component(harness, LicenseDetailComponent);
    detail.openAction('issue');
    detail.actionForm.controls.reason.setValue('Conditions de test validées');
    detail.confirmAction();
    await expect.poll(() => detail.store.find('LIC-046')?.state).toBe('issued');
    detail.openAction('suspend');
    detail.actionForm.controls.reason.setValue('Pause de test');
    detail.confirmAction();
    await expect.poll(() => detail.store.find('LIC-046')?.state).toBe('suspended');
    detail.openAction('renew');
    detail.actionForm.setValue({ reason: 'Extension de test', endDate: '2028-01-01' });
    detail.confirmAction();
    await expect.poll(() => detail.store.find('LIC-046')?.endDate).toBe('2028-01-01');
    expect(detail.store.find('LIC-046')?.state).toBe('suspended');
    detail.openAction('reactivate');
    detail.actionForm.controls.reason.setValue('Reprise de test');
    detail.confirmAction();
    await expect.poll(() => detail.store.find('LIC-046')?.state).toBe('issued');
    expect(detail.store.find('LIC-046')?.history.length).toBe(5);
  });
  it('préserve les saisies et n’affiche pas de succès en cas d’échec d’écriture', async () => {
    configure(false, {
      list: () => of([]),
      create: () => throwError(() => new Error()),
      update: () => throwError(() => new Error()),
      execute: () => throwError(() => new Error()),
    });
    const harness = await RouterTestingHarness.create('/platform-admin/licences/nouvelle');
    await ready(harness);
    const editor = component(harness, LicenseFormComponent);
    editor.form.patchValue({ ...TEST_LICENSE_INFORMATION, organizationId: 'ORG-001' });
    editor.submit();
    harness.detectChanges();
    expect(editor.error()).toContain('échoué');
    expect(editor.savedId()).toBe('');
    expect(editor.form.controls.endDate.value).toBe('2027-11-30');
  });
  it('n’annonce aucun succès si une opération confirmée échoue', async () => {
    const issued = { ...TEST_LICENSE, organizationId: 'ORG-001', state: 'issued' as const };
    configure(false, {
      list: () => of([issued]),
      create: () => of(issued),
      update: () => of(issued),
      execute: () => throwError(() => new Error('Échec de test')),
    });
    const harness = await RouterTestingHarness.create(`/platform-admin/licences/${issued.id}`);
    await ready(harness);
    const detail = component(harness, LicenseDetailComponent);
    detail.openAction('suspend');
    detail.actionForm.controls.reason.setValue('Pause demandée');
    detail.confirmAction();
    harness.detectChanges();
    expect(detail.error()).toContain('échoué');
    expect(detail.success()).toBe('');
    expect(detail.action()).toBe('suspend');
    expect(detail.store.find(issued.id)?.state).toBe('issued');
    expect(detail.saving()).toBe(false);
    detail.closeAction();
  });
  it('traite les erreurs de lecture, le registre vide et les fiches absentes', async () => {
    let fail = true;
    configure(false, {
      list: () => (fail ? throwError(() => new Error()) : of([])),
      create: () => of(TEST_LICENSE),
      update: () => of(TEST_LICENSE),
      execute: () => of(TEST_LICENSE),
    });
    const harness = await RouterTestingHarness.create('/platform-admin/licences');
    await expect.poll(() => TestBed.inject(OrganizationStore).loaded()).toBe(true);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Licences indisponibles');
    fail = false;
    TestBed.inject(LicenseStore).load(true);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Aucune licence enregistrée');
    await harness.navigateByUrl('/platform-admin/licences/inconnue');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Licence introuvable');
  });
});
