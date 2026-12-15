import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { routes } from '../../../app.routes';
import { DemoSessionService } from '../../../core/services/demo-session.service';
import { CatalogFormComponent } from './catalog-form/catalog-form.component';
import { CatalogListComponent } from './catalog-list/catalog-list.component';
import { CatalogDetailComponent } from './catalog-detail/catalog-detail.component';
import { CatalogStore } from './catalog.store';
import { CATALOG_REPOSITORY, CatalogRepository } from './catalog.repository';
import { createCatalogFixtures } from './catalog.data';
import { TEST_MODULE } from './catalog.testing';
import { DashboardComponent } from '../dashboard/dashboard.component';

function configure(repository?: CatalogRepository): void {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      ...(repository ? [{ provide: CATALOG_REPOSITORY, useValue: repository }] : []),
    ],
  });
  TestBed.inject(DemoSessionService).enter();
}
function component<T>(harness: RouterTestingHarness, type: new (...args: never[]) => T): T {
  const find = (debug: typeof harness.fixture.debugElement): T | undefined => {
    if (debug.componentInstance instanceof type) return debug.componentInstance as T;
    for (const child of debug.children) {
      const match = find(child);
      if (match) return match;
    }
    return undefined;
  };
  const result = find(harness.fixture.debugElement);
  if (!result) throw new Error('Composant absent');
  return result;
}
async function loaded(harness: RouterTestingHarness): Promise<void> {
  await expect.poll(() => TestBed.inject(CatalogStore).loaded()).toBe(true);
  harness.detectChanges();
  await harness.fixture.whenStable();
}
function fill(editor: CatalogFormComponent): void {
  editor.form.patchValue({
    ...TEST_MODULE,
    featureText: TEST_MODULE.features.join('\n'),
    dependencies: [],
    interactions: [],
  });
}
describe('Parcours du catalogue central', () => {
  it('ouvre le catalogue depuis le menu et présente dix fiches avec publication simulée et état technique réel', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin');
    harness.routeNativeElement
      ?.querySelector<HTMLAnchorElement>('a[href="/platform-admin/catalogue"]')
      ?.click();
    await expect
      .poll(() => {
        harness.detectChanges();
        return harness.routeNativeElement?.querySelector('h1')?.textContent;
      })
      .toBe('Catalogue des modules');
    await loaded(harness);
    expect(harness.routeNativeElement?.querySelectorAll('.module-card').length).toBe(10);
    const list = component(harness, CatalogListComponent);
    list.filters.controls.category.setValue('base');
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelectorAll('.module-card').length).toBe(4);
    list.filters.controls.publication.setValue('published');
    harness.detectChanges();
    expect(list.filtered().length).toBe(4);
    list.filters.controls.publication.setValue('unpublished');
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Aucun module trouvé');
    list.reset();
    expect(list.filtered().length).toBe(10);
  });
  it('déclare, consulte et modifie un module avec des dépendances proposées', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/catalogue/nouveau');
    await loaded(harness);
    let editor = component(harness, CatalogFormComponent);
    fill(editor);
    editor.addDependency();
    editor.form.controls.dependencies
      .at(0)
      .setValue({ moduleId: 'MOD-003', minimumVersion: '0.1.0' });
    editor.submit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const store = TestBed.inject(CatalogStore);
    const created = store.byCode('M11')!;
    expect(TestBed.inject(Router).url).toContain(`/catalogue/${created.id}`);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(TEST_MODULE.name);
    expect(created.publication).toBe('unpublished');
    expect(created.availability).toBe('unavailable');
    const detail = component(harness, CatalogDetailComponent);
    detail.selectSection('dependencies');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('M03');
    expect(harness.routeNativeElement?.textContent).toContain('Proposition à valider');
    expect(harness.routeNativeElement?.querySelector('.graph-edge')).not.toBeNull();
    await harness.navigateByUrl(
      `/platform-admin/catalogue/${created.id}/modifier?section=dependencies`,
    );
    await harness.fixture.whenStable();
    harness.detectChanges();
    editor = component(harness, CatalogFormComponent);
    expect(editor.section()).toBe('relations');
    expect(editor.form.controls.dependencies.length).toBe(1);
    editor.form.controls.description.setValue('Description modifiée pour cette capacité.');
    editor.submit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(store.byCode('M11')?.description).toBe('Description modifiée pour cette capacité.');
    expect(store.byCode('M11')?.history.length).toBe(2);
    await harness.navigateByUrl('/platform-admin');
    await harness.fixture.whenStable();
    const dashboard = component(harness, DashboardComponent);
    expect(dashboard.demo().modules.total).toBe(11);
    expect(dashboard.demo().modules.published).toBe(10);
  });
  it('bloque une auto-dépendance injectée et les codes dupliqués dans le formulaire', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/catalogue/nouveau');
    await loaded(harness);
    const editor = component(harness, CatalogFormComponent);
    editor.submit();
    harness.detectChanges();
    expect(editor.form.invalid).toBe(true);
    expect(
      harness.routeNativeElement?.querySelectorAll('[aria-invalid="true"]').length,
    ).toBeGreaterThan(3);
    fill(editor);
    editor.form.controls.code.setValue('M01');
    editor.submit();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('déjà utilisé');
    expect(TestBed.inject(CatalogStore).modules().length).toBe(10);
    await harness.navigateByUrl('/platform-admin/catalogue/MOD-004/modifier?section=dependencies');
    await harness.fixture.whenStable();
    harness.detectChanges();
    const editing = component(harness, CatalogFormComponent);
    editing.addDependency();
    editing.form.controls.dependencies.at(0).setValue({ moduleId: 'MOD-004', minimumVersion: '' });
    editing.submit();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('lui-même');
    expect(TestBed.inject(CatalogStore).find('MOD-004')?.dependencies).toEqual([]);
  });
  it('montre les trois états distincts, les conditions et une publication indisponible', async () => {
    configure();
    const harness = await RouterTestingHarness.create(
      '/platform-admin/catalogue/MOD-001?section=availability',
    );
    await loaded(harness);
    expect(harness.routeNativeElement?.textContent).toContain('Non disponible');
    expect(harness.routeNativeElement?.textContent).toContain('Publié');
    expect(TestBed.inject(CatalogStore).find('MOD-001')?.publication).toBe('unpublished');
    expect(harness.routeNativeElement?.textContent).toContain('Déclaré');
    const publish = [
      ...(harness.routeNativeElement?.querySelectorAll<HTMLButtonElement>('button') ?? []),
    ].find((button) => button.textContent?.includes('Publication réelle non disponible'));
    expect(publish?.disabled).toBe(true);
    expect(TestBed.inject(CatalogStore).summary().published).toBe(10);
  });
  it('calcule les sources et consommateurs facultatifs dans les deux sens', async () => {
    configure();
    const harness = await RouterTestingHarness.create(
      '/platform-admin/catalogue/MOD-003?section=dependencies',
    );
    await loaded(harness);
    const detail = component(harness, CatalogDetailComponent);
    expect(detail.sources().map((exchange) => exchange.target.code)).toContain('M04');
    expect(detail.consumers().map((exchange) => exchange.target.code)).toContain('M06');
    expect(detail.module()?.dependencies).toEqual([]);
    await harness.navigateByUrl('/platform-admin/catalogue/MOD-008?section=dependencies');
    expect(
      component(harness, CatalogDetailComponent)
        .consumers()
        .map((exchange) => exchange.target.code),
    ).toContain('M06');
  });
  it('gère une erreur de lecture, une liste vide et un identifiant absent', async () => {
    let fail = true;
    configure({
      list: () => (fail ? throwError(() => new Error()) : of([])),
      create: () => throwError(() => new Error()),
      update: () => throwError(() => new Error()),
    });
    const harness = await RouterTestingHarness.create('/platform-admin/catalogue');
    expect(harness.routeNativeElement?.textContent).toContain('Catalogue indisponible');
    fail = false;
    TestBed.inject(CatalogStore).load(true);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Le catalogue est vide');
    await harness.navigateByUrl('/platform-admin/catalogue/absent');
    expect(harness.routeNativeElement?.textContent).toContain('Module introuvable');
  });
  it('conserve la saisie après échec d’enregistrement et ne crée aucun faux succès', async () => {
    configure({
      list: () => of(createCatalogFixtures()),
      create: () => throwError(() => new Error()),
      update: () => throwError(() => new Error()),
    });
    const harness = await RouterTestingHarness.create('/platform-admin/catalogue/nouveau');
    const editor = component(harness, CatalogFormComponent);
    fill(editor);
    editor.submit();
    harness.detectChanges();
    expect(editor.error()).toContain('L’enregistrement a échoué');
    expect(editor.savedId()).toBe('');
    expect(editor.form.controls.name.value).toBe(TEST_MODULE.name);
    expect(editor.saving()).toBe(false);
    expect(TestBed.inject(CatalogStore).modules().length).toBe(10);
  });
});
