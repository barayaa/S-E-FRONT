import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { DemoSessionService } from './core/services/demo-session.service';

describe('BINOV demonstration navigation', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient()] }),
  );

  it('redirects a direct admin visit to the demonstration login', async () => {
    const harness = await RouterTestingHarness.create('/platform-admin');
    expect(TestBed.inject(Router).url).toBe('/connexion');
    expect(harness.routeNativeElement?.querySelector('form')).not.toBeNull();
  });

  it('opens the dashboard after entering the local demonstration', async () => {
    TestBed.inject(DemoSessionService).enter();
    const harness = await RouterTestingHarness.create('/platform-admin');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Tableau de bord');
    await expect
      .poll(() => {
        harness.detectChanges();
        return harness.routeNativeElement?.querySelectorAll('tbody tr').length ?? 0;
      })
      .toBeGreaterThan(4);
  });

  it('opens the provisioning register through the shared layout', async () => {
    TestBed.inject(DemoSessionService).enter();
    const harness = await RouterTestingHarness.create('/platform-admin/provisionnement');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Provisionnement');
    expect(harness.routeNativeElement?.textContent).toContain('Opérations de préparation');
  });

  it('returns to login after leaving the demonstration', async () => {
    const session = TestBed.inject(DemoSessionService);
    session.enter();
    const harness = await RouterTestingHarness.create('/platform-admin');
    session.leave();
    await harness.navigateByUrl('/platform-admin/audit');
    expect(TestBed.inject(Router).url).toBe('/connexion');
  });

  it('sends a visitor without a server session back to the login page', async () => {
    sessionStorage.clear();
    await RouterTestingHarness.create('/tenant-workspace');
    expect(TestBed.inject(Router).url).toBe('/connexion');
  });
});
