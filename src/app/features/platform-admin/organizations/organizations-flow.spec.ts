import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { routes } from '../../../app.routes';
import { DemoSessionService } from '../../../core/services/demo-session.service';
import { OrganizationFormComponent } from './organization-form/organization-form.component';
import { OrganizationListComponent } from './organization-list/organization-list.component';
import { OrganizationDetailComponent } from './organization-detail/organization-detail.component';
import { OrganizationStore } from './organization.store';
import { ORGANIZATION_REPOSITORY, OrganizationRepository } from './organization.repository';
import { createOrganizationFixtures } from './organization.data';
import { TEST_INFORMATION } from './organization.testing';

function configure(repository?: OrganizationRepository): void {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      ...(repository ? [{ provide: ORGANIZATION_REPOSITORY, useValue: repository }] : []),
    ],
  });
  TestBed.inject(DemoSessionService).enter();
}
async function settle(harness: RouterTestingHarness): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 220));
  harness.detectChanges();
  await harness.fixture.whenStable();
}
// Le layout est la route racine ; on vérifie le parcours par son DOM public.
function routedComponent<T>(harness: RouterTestingHarness, type: new (...args: never[]) => T): T {
  const find = (debug: typeof harness.fixture.debugElement): T | undefined => {
    if (debug.componentInstance instanceof type) return debug.componentInstance as T;
    for (const child of debug.children) {
      const match = find(child);
      if (match) return match;
    }
    return undefined;
  };
  const result = find(harness.fixture.debugElement);
  if (!result) throw new Error('Composant de fonctionnalité absent');
  return result;
}
describe('Parcours Organisations', () => {
  it('enregistre, retrouve, consulte et modifie un dossier via les routes lazy', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/organisations/nouvelle');
    await settle(harness);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(
      'Nouvelle organisation',
    );
    let editor = routedComponent(harness, OrganizationFormComponent);
    editor.form.setValue(TEST_INFORMATION);
    editor.submit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const store = TestBed.inject(OrganizationStore);
    const created = store.organizations().find((item) => item.name === TEST_INFORMATION.name)!;
    expect(TestBed.inject(Router).url).toContain(`/organisations/${created.id}`);
    expect(TestBed.inject(Router).url).toContain('/ouverture');
    await harness.navigateByUrl(`/platform-admin/organisations/${created.id}`);
    expect(harness.routeNativeElement?.textContent).toContain('Avant l’activation');
    expect(harness.routeNativeElement?.textContent).toContain('À configurer');
    expect(harness.routeNativeElement?.textContent).toContain('Non démarré');
    await harness.navigateByUrl('/platform-admin/organisations');
    const list = routedComponent(harness, OrganizationListComponent);
    list.filters.controls.search.setValue('AEL');
    harness.detectChanges();
    expect(list.filtered().map((item) => item.id)).toEqual([created.id]);
    expect(harness.routeNativeElement?.textContent).toContain(TEST_INFORMATION.name);
    await harness.navigateByUrl(`/platform-admin/organisations/${created.id}/modifier`);
    await harness.fixture.whenStable();
    harness.detectChanges();
    editor = routedComponent(harness, OrganizationFormComponent);
    expect(editor.form.controls.name.value).toBe(TEST_INFORMATION.name);
    editor.form.controls.name.setValue('Association Élan modifiée');
    editor.submit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(
      'Association Élan modifiée',
    );
    expect(store.find(created.id)?.status).toBe('preparing');
    const detail = routedComponent(harness, OrganizationDetailComponent);
    detail.selectSection('information');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(TEST_INFORMATION.contactName);
    detail.selectSection('history');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Informations générales modifiées');
  });
  it('valide les champs obligatoires, adresses et numéros avant toute écriture', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/organisations/nouvelle');
    await settle(harness);
    const editor = routedComponent(harness, OrganizationFormComponent);
    editor.submit();
    harness.detectChanges();
    expect(editor.form.invalid).toBe(true);
    expect(
      harness.routeNativeElement?.querySelectorAll('[aria-invalid="true"]').length,
    ).toBeGreaterThan(4);
    expect(TestBed.inject(OrganizationStore).organizations().length).toBe(48);
    editor.form.setValue({
      ...TEST_INFORMATION,
      name: '   ',
      website: 'javascript:alert(1)',
      email: 'adresse-invalide',
      phone: '123',
    });
    editor.submit();
    expect(editor.form.controls.name.hasError('required')).toBe(true);
    expect(editor.form.controls.website.hasError('website')).toBe(true);
    expect(editor.form.controls.email.hasError('email')).toBe(true);
    expect(editor.form.controls.phone.hasError('pattern')).toBe(true);
    editor.form.setValue({ ...TEST_INFORMATION, website: '', phone: '' });
    expect(editor.form.valid).toBe(true);
  });
  it('affiche la pagination, remet la page à 1 après filtrage et gère aucun résultat', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/organisations');
    await settle(harness);
    const list = routedComponent(harness, OrganizationListComponent);
    expect(list.rows().length).toBe(10);
    list.page.set(5);
    expect(list.rows().length).toBe(8);
    list.filters.controls.status.setValue('preparing');
    harness.detectChanges();
    expect(list.page()).toBe(1);
    expect(list.rows().length).toBe(3);
    list.filters.controls.search.setValue('introuvable');
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Aucune organisation trouvée');
    list.reset();
    harness.detectChanges();
    expect(list.filtered().length).toBe(48);
  });
  it('conserve la saisie et n’affiche pas de succès en cas d’échec d’enregistrement', async () => {
    const repository: OrganizationRepository = {
      list: () => of(createOrganizationFixtures()),
      create: () => throwError(() => new Error('Échec simulé')),
      update: () => throwError(() => new Error('Échec simulé')),
    };
    configure(repository);
    const harness = await RouterTestingHarness.create('/platform-admin/organisations/nouvelle');
    const editor = routedComponent(harness, OrganizationFormComponent);
    editor.form.setValue(TEST_INFORMATION);
    editor.submit();
    harness.detectChanges();
    expect(editor.form.controls.name.value).toBe(TEST_INFORMATION.name);
    expect(editor.saving()).toBe(false);
    expect(editor.savedId()).toBe('');
    expect(harness.routeNativeElement?.textContent).toContain('L’enregistrement a échoué');
    expect(TestBed.inject(OrganizationStore).organizations().length).toBe(48);
  });
  it('affiche une erreur de liste et permet une nouvelle lecture réussie', async () => {
    let failed = true;
    configure({
      list: () =>
        failed ? throwError(() => new Error('Indisponible')) : of(createOrganizationFixtures()),
      create: () => throwError(() => new Error()),
      update: () => throwError(() => new Error()),
    });
    const harness = await RouterTestingHarness.create('/platform-admin/organisations');
    expect(harness.routeNativeElement?.textContent).toContain('Chargement indisponible');
    failed = false;
    TestBed.inject(OrganizationStore).load(true);
    await settle(harness);
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelectorAll('tbody tr').length).toBe(10);
  });
  it('traite une fiche inconnue et réagit à un changement d’identifiant sur la même route', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/organisations/inconnu');
    await settle(harness);
    expect(harness.routeNativeElement?.textContent).toContain('Organisation introuvable');
    await harness.navigateByUrl('/platform-admin/organisations/ORG-043?section=provisioning');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Association Espoir');
    expect(harness.routeNativeElement?.textContent).toContain('En échec');
    expect(harness.routeNativeElement?.textContent).toContain('Consulter l’opération');
    await harness.navigateByUrl('/platform-admin/organisations/ORG-048');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(
      'ONG Solidarité Sahel',
    );
  });
});
