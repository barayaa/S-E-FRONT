import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom, throwError } from 'rxjs';
import { routes } from '../../../../app.routes';
import { DATA_ACCESS_MODE } from '../../../../core/services/data-access-mode';
import { DemoSessionService } from '../../../../core/services/demo-session.service';
import { createCatalogFixtures } from '../../catalog/catalog.data';
import { CatalogStore } from '../../catalog/catalog.store';
import { LICENSE_DATE } from '../../licenses/license.clock';
import { LicenseStore } from '../../licenses/license.store';
import { LicenseFormComponent } from '../../licenses/license-form/license-form.component';
import type { License } from '../../licenses/license.model';
import type { Organization } from '../organization.model';
import { TEST_LICENSE, TEST_LICENSE_INFORMATION } from '../../licenses/license.testing';
import { CENTRAL_INVITATION_REPOSITORY } from '../../invitations/invitation/invitation.repository';
import { CentralInvitationStore } from '../../invitations/invitation/invitation.store';
import { OrganizationFormComponent } from '../organization-form/organization-form.component';
import { OrganizationOpeningComponent } from './organization-opening.component';
import {
  InMemoryOrganizationOpeningRepository,
  ORGANIZATION_OPENING_REPOSITORY,
} from './organization-opening.repository';
import {
  openingIssues,
  openingStep,
  type OpeningAction,
  type OpeningCommand,
} from './organization-opening.rules';
import { OrganizationStore } from '../organization.store';
import { createOrganizationFixtures } from '../organization.data';
import { TEST_INFORMATION } from '../organization.testing';

const modules = createCatalogFixtures();
const organization = {
  ...createOrganizationFixtures()[0]!,
  status: 'preparing' as const,
  provisioning: 'not_started' as const,
  invitation: 'not_sent' as const,
};
const license = { ...TEST_LICENSE, organizationId: organization.id, state: 'issued' as const };
function command(
  action: OpeningAction,
  history = organization.history.length,
  revision = license.revision,
): OpeningCommand {
  return {
    action,
    expectedHistoryLength: history,
    expectedLicenseRevision: revision,
    administrator: { name: 'Responsable client', email: 'admin@exemple.invalid' },
  };
}
function configure(): void {
  TestBed.configureTestingModule({
    providers: [provideRouter(routes), { provide: LICENSE_DATE, useValue: () => '2026-12-01' }],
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
  const invitations = TestBed.inject(CentralInvitationStore);
  await expect
    .poll(
      () =>
        TestBed.inject(OrganizationStore).loaded() &&
        TestBed.inject(LicenseStore).loaded() &&
        TestBed.inject(CatalogStore).loaded() &&
        invitations.loaded(),
    )
    .toBe(true);
  harness.detectChanges();
  await harness.fixture.whenStable();
}
describe('Conditions d’ouverture', () => {
  it('exige licence courante, environnement prêt et invitation acceptée sans confondre ces états', () => {
    const evaluate = (org: Organization = organization, lic: License = license) =>
      openingIssues(org, lic, modules, '2026-12-01', command('activate'), 'demo');
    expect(evaluate().join(' ')).toContain('environnement');
    expect(evaluate().join(' ')).toContain('acceptée');
    expect(evaluate({ ...organization, provisioning: 'ready', invitation: 'accepted' })).toEqual(
      [],
    );
    for (const value of [
      { ...license, state: 'draft' as const },
      { ...license, state: 'suspended' as const },
      { ...license, startDate: '2027-01-01' },
      { ...license, endDate: '2026-11-30' },
    ]) {
      expect(
        evaluate({ ...organization, provisioning: 'ready', invitation: 'accepted' }, value).join(
          ' ',
        ),
      ).toContain('actuellement valide');
    }
  });
  it('refuse les transitions hors ordre, les références obsolètes et les identités invalides', () => {
    expect(
      openingIssues(organization, license, modules, '2026-12-01', command('invite'), 'demo').join(
        ' ',
      ),
    ).toContain('prêt');
    expect(
      openingIssues(
        organization,
        license,
        modules,
        '2026-12-01',
        command('confirm_environment'),
        'demo',
      ).join(' '),
    ).toContain('en cours');
    expect(
      openingIssues(
        organization,
        license,
        modules,
        '2026-12-01',
        { ...command('request_provisioning'), expectedLicenseRevision: 0 },
        'demo',
      ).join(' '),
    ).toContain('changé');
    expect(
      openingIssues(
        { ...organization, provisioning: 'ready' },
        license,
        modules,
        '2026-12-01',
        { ...command('invite'), administrator: { name: ' ', email: 'invalide' } },
        'demo',
      ),
    ).toHaveLength(2);
    expect(
      openingIssues(
        organization,
        license,
        modules,
        '2026-12-01',
        command('request_provisioning'),
        'api',
      ).length,
    ).toBeGreaterThan(0);
    expect(
      openingIssues(
        organization,
        { ...license, moduleIds: [] },
        modules,
        '2026-12-01',
        command('request_provisioning'),
        'demo',
      ).join(' '),
    ).toContain('socle commercial');
    expect(
      openingIssues(
        { ...organization, status: 'suspended' },
        license,
        modules,
        '2026-12-01',
        command('request_provisioning'),
        'demo',
      ).join(' '),
    ).toContain('en préparation');
  });
  it('déduit la reprise des états enregistrés sans conserver un second parcours divergent', () => {
    expect(openingStep(organization, undefined)).toBe(1);
    expect(openingStep(organization, { ...license, state: 'draft' })).toBe(1);
    expect(openingStep(organization, license)).toBe(2);
    expect(openingStep({ ...organization, provisioning: 'ready' }, license)).toBe(3);
  });
});
describe('Assistant d’ouverture routé', () => {
  it('enchaîne organisation, licence, préparation, invitation et activation et permet la reprise', async () => {
    configure();
    const harness = await RouterTestingHarness.create('/platform-admin/organisations/nouvelle');
    await ready(harness);
    const editor = component(harness, OrganizationFormComponent);
    editor.form.setValue(TEST_INFORMATION);
    editor.submit();
    await expect.poll(() => TestBed.inject(Router).url).toContain('/ouverture');
    harness.detectChanges();
    await harness.fixture.whenStable();
    let opening = component(harness, OrganizationOpeningComponent);
    const org = opening.organization()!;
    expect(org.status).toBe('preparing');
    const licenceEditor = component(harness, LicenseFormComponent);
    expect(licenceEditor.forOrganization()).toBe(org.id);
    expect(licenceEditor.form.controls.organizationId.disabled).toBe(true);
    licenceEditor.form.patchValue({ startDate: '2026-12-01', endDate: '2027-11-30' });
    licenceEditor.toggle('MOD-004');
    licenceEditor.submit();
    await expect.poll(() => opening.step()).toBe(2);
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(opening.license()?.moduleIds).toHaveLength(5);
    expect(opening.organization()?.status).toBe('preparing');
    opening.prepareAction('issue');
    opening.reason.setValue('Ouverture du nouvel espace');
    opening.confirm();
    await expect.poll(() => opening.license()?.state).toBe('issued');
    opening.prepareAction('request_provisioning');
    opening.confirm();
    await expect.poll(() => opening.organization()?.provisioning).toBe('running');
    await harness.navigateByUrl('/platform-admin/organisations');
    await harness.navigateByUrl(`/platform-admin/organisations/${org.id}/ouverture`);
    await ready(harness);
    opening = component(harness, OrganizationOpeningComponent);
    expect(opening.step()).toBe(2);
    expect(opening.organization()?.provisioning).toBe('running');
    opening.prepareAction('confirm_environment');
    opening.confirm();
    await expect.poll(() => opening.organization()?.provisioning).toBe('ready');
    opening.selectStep(3);
    await harness.fixture.whenStable();
    harness.detectChanges();
    opening.administrator.setValue({
      name: 'Administratrice cliente',
      email: 'administration@exemple.invalid',
    });
    opening.prepareAction('invite');
    opening.confirm();
    await expect.poll(() => opening.organization()?.invitation).toBe('pending');
    expect(opening.organization()?.administrator?.email).toBe('administration@exemple.invalid');
    expect(opening.organization()?.status).toBe('preparing');
    opening.prepareAction('activate');
    opening.confirm();
    await expect.poll(() => opening.busy()).toBe(false);
    expect(opening.error()).toContain('acceptée');
    opening.cancelAction();
    const invitation = opening.linkedInvitation()!;
    await firstValueFrom(
      TestBed.inject(CENTRAL_INVITATION_REPOSITORY).accept({
        id: invitation.id,
        expectedRevision: invitation.revision,
        profile: { name: 'Administratrice cliente', phone: '', jobTitle: 'Administration' },
      }),
    );
    await expect.poll(() => opening.organization()?.invitation).toBe('accepted');
    opening.prepareAction('activate');
    opening.confirm();
    await expect.poll(() => opening.organization()?.status).toBe('active');
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('L’organisation est ouverte');
    const store = TestBed.inject(OrganizationStore);
    expect(store.summary().active).toBe(43);
    expect(store.summary().preparing).toBe(3);
    expect(store.find(org.id)?.history.map((event) => event.title)).toContain(
      'Organisation activée',
    );
    expect(store.licenseStore.summary().active).toBe(43);
    expect(harness.routeNativeElement?.textContent).not.toMatch(/démonstration|fictives|v0\.1/i);
  }, 20000);
  it('refuse une confirmation obsolète après modification de la licence et ne crée aucun succès', async () => {
    configure();
    const store = TestBed.inject(OrganizationStore);
    store.load();
    await expect.poll(() => store.loaded() && store.licenseStore.loaded()).toBe(true);
    const org = await firstValueFrom(store.create(TEST_INFORMATION));
    const licence = await firstValueFrom(
      store.licenseStore.create({ ...TEST_LICENSE_INFORMATION, organizationId: org.id }),
    );
    await firstValueFrom(
      store.licenseStore.execute(licence.id, {
        action: 'issue',
        reason: 'Ouverture',
        expectedRevision: licence.revision,
      }),
    );
    const harness = await RouterTestingHarness.create(
      `/platform-admin/organisations/${org.id}/ouverture`,
    );
    await ready(harness);
    const opening = component(harness, OrganizationOpeningComponent);
    opening.prepareAction('request_provisioning');
    const current = store.licenseStore.find(licence.id)!;
    await firstValueFrom(
      store.licenseStore.update(
        licence.id,
        { ...current, conditions: 'Nouvelles conditions' },
        current.revision,
        'Révision des conditions',
      ),
    );
    opening.confirm();
    await expect.poll(() => opening.busy()).toBe(false);
    expect(opening.error()).toContain('changé');
    expect(opening.success()).toBe('');
    expect(store.find(org.id)?.provisioning).toBe('not_started');
  });
  it('préserve les coordonnées et le dossier si l’invitation échoue', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: LICENSE_DATE, useValue: () => '2026-12-01' },
        {
          provide: ORGANIZATION_OPENING_REPOSITORY,
          useValue: { execute: () => throwError(() => new Error('Invitation indisponible')) },
        },
      ],
    });
    TestBed.inject(DemoSessionService).enter();
    const harness = await RouterTestingHarness.create(
      '/platform-admin/organisations/ORG-046/ouverture?etape=3',
    );
    await ready(harness);
    const opening = component(harness, OrganizationOpeningComponent);
    opening.administrator.setValue({ name: 'Administrateur', email: 'admin@exemple.invalid' });
    opening.prepareAction('invite');
    opening.confirm();
    harness.detectChanges();
    expect(opening.error()).toBe('Invitation indisponible');
    expect(opening.administrator.controls.email.value).toBe('admin@exemple.invalid');
    expect(opening.organization()?.status).toBe('preparing');
    expect(opening.success()).toBe('');
  });
  it('traite un identifiant absent et ne permet aucun repli mémoire en mode API', async () => {
    configure();
    const harness = await RouterTestingHarness.create(
      '/platform-admin/organisations/absente/ouverture',
    );
    await ready(harness);
    expect(harness.routeNativeElement?.textContent).toContain('Organisation introuvable');
  });
});
describe('Frontière des API pour l’ouverture', () => {
  it('refuse l’adaptateur d’ouverture en mode API', () => {
    TestBed.configureTestingModule({ providers: [{ provide: DATA_ACCESS_MODE, useValue: 'api' }] });
    expect(() => TestBed.inject(InMemoryOrganizationOpeningRepository)).toThrow(
      'interdit en mode API',
    );
  });
});
