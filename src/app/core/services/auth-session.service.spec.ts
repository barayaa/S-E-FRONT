import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { ApiError } from '../models/api-response';
import { ApiClient } from './api-client';
import { AuthSessionService } from './auth-session.service';
import { DATA_ACCESS_MODE } from './data-access-mode';
import { toWorkspacePermissions } from './permission-bridge';

@Component({ template: '' })
class LoginStub {}
const tokens = (access: string, refresh: string) => ({
  data: {
    accessToken: access,
    refreshToken: refresh,
    tokenType: 'Bearer',
    expiresIn: 900,
    user: { id: 'u1', fullName: 'Awa Traoré', roles: ['COORD'] },
  },
  meta: { requestId: 'r', timestamp: '' },
});
const me = {
  data: {
    id: 'u1',
    email: 'awa@ong.org',
    firstName: 'Awa',
    lastName: 'Traoré',
    phone: null,
    active: true,
    mustChangePassword: false,
    lastLoginAt: null,
    passwordChangedAt: null,
    roles: [],
    permissions: ['project:read', 'indicator:validate_realisation', 'user:read'],
  },
  meta: { requestId: 'r', timestamp: '' },
};

describe('API session and interceptor', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'connexion', component: LoginStub }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: DATA_ACCESS_MODE, useValue: 'api' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function signIn(auth: AuthSessionService): Promise<void> {
    const done = firstValueFrom(auth.login('awa@ong.org', 'secret'));
    const login = http.expectOne('/api/v1/auth/login');
    expect(login.request.headers.has('Authorization')).toBe(false);
    login.flush(tokens('A1', 'R1'));
    const profile = http.expectOne('/api/v1/auth/me');
    expect(profile.request.headers.get('Authorization')).toBe('Bearer A1');
    profile.flush(me);
    await done;
  }

  it('logs in, attaches the bearer token and keeps only the refresh token in session storage', async () => {
    const auth = TestBed.inject(AuthSessionService);
    await signIn(auth);
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.workspacePermissions()).toEqual(
      expect.arrayContaining(['module.M01.read', 'module.M03.validate', 'users.read']),
    );
    expect(sessionStorage.getItem('binov.session.refresh')).toBe('R1');
    expect(JSON.stringify(sessionStorage)).not.toContain('A1');
  });

  it('refreshes once on 401 and replays the request with the new token', async () => {
    const auth = TestBed.inject(AuthSessionService);
    const api = TestBed.inject(ApiClient);
    await signIn(auth);
    const result = firstValueFrom(api.get<{ ok: boolean }>('/projects'));
    http
      .expectOne('/api/v1/projects')
      .flush({ code: 'UNAUTHENTICATED' }, { status: 401, statusText: 'Unauthorized' });
    const refresh = http.expectOne('/api/v1/auth/refresh');
    expect(refresh.request.body).toEqual({ refreshToken: 'R1' });
    refresh.flush(tokens('A2', 'R2'));
    const replay = http.expectOne('/api/v1/projects');
    expect(replay.request.headers.get('Authorization')).toBe('Bearer A2');
    replay.flush({ data: { ok: true }, meta: {} });
    expect(await result).toEqual({ ok: true });
    expect(sessionStorage.getItem('binov.session.refresh')).toBe('R2');
  });

  it('clears the session when the refresh token is rejected', async () => {
    const auth = TestBed.inject(AuthSessionService);
    const api = TestBed.inject(ApiClient);
    await signIn(auth);
    const result = firstValueFrom(api.get('/projects')).catch((error) => error);
    http.expectOne('/api/v1/projects').flush({}, { status: 401, statusText: 'Unauthorized' });
    http
      .expectOne('/api/v1/auth/refresh')
      .flush({ code: 'INVALID_REFRESH_TOKEN' }, { status: 401, statusText: 'Unauthorized' });
    expect(await result).toBeInstanceOf(ApiError);
    expect(auth.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('binov.session.refresh')).toBeNull();
  });
});

describe('API error normalisation', () => {
  it('keeps business messages and field errors but hides credential details and server errors', () => {
    const conflict = ApiError.from(
      new HttpErrorResponse({
        status: 409,
        error: { code: 'CONFLICT', detail: 'Le code projet existe déjà.' },
      }),
    );
    expect(conflict.message).toBe('Le code projet existe déjà.');
    const invalid = ApiError.from(
      new HttpErrorResponse({
        status: 400,
        error: {
          code: 'VALIDATION_ERROR',
          detail: 'x',
          fieldErrors: [{ field: 'name', code: 'NotBlank', message: 'Obligatoire' }],
        },
      }),
    );
    expect(invalid.fieldErrors).toEqual({ name: 'Obligatoire' });
    expect(
      ApiError.from(
        new HttpErrorResponse({
          status: 401,
          error: { code: 'INVALID_CREDENTIALS', detail: 'Identifiants invalides.' },
        }),
      ).message,
    ).toBe('Adresse e-mail ou mot de passe incorrect.');
    expect(
      ApiError.from(
        new HttpErrorResponse({ status: 500, error: { detail: 'NullPointerException at ...' } }),
      ).message,
    ).not.toContain('NullPointer');
    expect(ApiError.from(new HttpErrorResponse({ status: 0 })).code).toBe('NETWORK_ERROR');
  });

  it('maps backend permissions to display permissions only when granted', () => {
    expect(toWorkspacePermissions(['risk:read', 'settings:update'])).toEqual([
      'module.M09.read',
      'settings.manage',
    ]);
    expect(toWorkspacePermissions([])).toEqual([]);
  });
});
