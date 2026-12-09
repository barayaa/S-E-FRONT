import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { DemoSessionService } from '../../../core/services/demo-session.service';
import { LoginComponent } from './login.component';

const envelope = <T>(data: T) => ({ data, meta: { requestId: 'test', timestamp: '' } });

const profile = {
  id: 'u1',
  email: 'coord@binov.dev',
  firstName: 'Ibrahim',
  lastName: 'Sani',
  phone: null,
  active: true,
  mustChangePassword: false,
  lastLoginAt: null,
  passwordChangedAt: null,
  roles: [],
  permissions: ['project:read'],
};

describe('LoginComponent', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  /** Récupéré à la demande : `overrideProvider` doit précéder toute injection. */
  const http = () => TestBed.inject(HttpTestingController);

  function createLogin(): LoginComponent {
    return TestBed.createComponent(LoginComponent).componentInstance;
  }

  it('rejects an invalid email and an empty password without calling the server', () => {
    const component = createLogin();
    component.form.setValue({ email: 'incorrect', password: '' });
    component.submit();

    expect(component.emailInvalid).toBe(true);
    expect(component.passwordInvalid).toBe(true);
    expect(component.loading()).toBe(false);
  });

  it('signs in to the organization through the backend by default', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const component = createLogin();
    expect(component.workspace.value).toBe('tenant');

    component.form.setValue({ email: 'coord@binov.dev', password: 'secret-password' });
    component.submit();
    expect(component.loading()).toBe(true);

    http()
      .expectOne('/api/v1/auth/login')
      .flush(
        envelope({
          accessToken: 'A1',
          refreshToken: 'R1',
          tokenType: 'Bearer',
          expiresIn: 900,
          user: { id: 'u1', fullName: 'Ibrahim Sani', roles: ['COORD'] },
        }),
      );
    http().expectOne('/api/v1/auth/me').flush(envelope(profile));
    await Promise.resolve();

    expect(navigate).toHaveBeenCalledWith('/tenant-workspace');
    expect(component.form.getRawValue()).toEqual({ email: '', password: '' });
  });

  it('shows the server message when the credentials are refused', () => {
    const component = createLogin();
    component.form.setValue({ email: 'coord@binov.dev', password: 'wrong-password' });
    component.submit();

    http()
      .expectOne('/api/v1/auth/login')
      .flush(
        { code: 'INVALID_CREDENTIALS', detail: 'Identifiants invalides.' },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Adresse e-mail ou mot de passe incorrect.');
    expect(component.form.controls.password.value).toBe('');
  });

  it('still opens the BINOV administration demonstration when chosen', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const component = createLogin();
    component.workspace.setValue('admin');
    component.form.setValue({ email: 'admin@binov.example', password: 'test-local' });
    component.submit();
    await Promise.resolve();

    expect(navigate).toHaveBeenCalledWith('/platform-admin');
    expect(TestBed.inject(DemoSessionService).isActive()).toBe(true);
  });

  it('asks the backend for a reset link and answers neutrally', () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { data: { recovery: true }, queryParamMap: { get: () => null } } },
    });
    const component = createLogin();
    component.form.controls.email.setValue('coord@binov.dev');
    component.submit();

    const request = http().expectOne('/api/v1/auth/forgot-password');
    expect(request.request.body).toEqual({ email: 'coord@binov.dev' });
    request.flush(envelope(null));

    expect(component.sent()).toBe(true);
    expect(component.loading()).toBe(false);
  });
});
