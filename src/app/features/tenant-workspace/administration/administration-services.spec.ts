import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuditService } from './tenant-audit/audit.service';
import { GeographyService } from './geography/geography.service';
import { RoleAdminService } from './tenant-roles/role-admin.service';
import { OrganizationSettingsService } from './tenant-settings/organization-settings.service';
import { UserAdminService } from './tenant-users/user-admin.service';

const envelope = <T>(data: T) => ({ data, meta: { requestId: 'test', timestamp: '' } });
const page = <T>(content: T[]) =>
  envelope({
    content,
    page: { page: 0, size: 100, totalElements: content.length, totalPages: 1, sort: null },
  });

describe('Administration services', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('creates an account in the organization with a normalised email', async () => {
    const result = firstValueFrom(
      TestBed.inject(UserAdminService).create('org-1', {
        email: ' Agent@Binov.dev ',
        firstName: 'Moussa',
        lastName: 'Abdou',
        phone: '',
      }),
    );

    const request = http.expectOne('/api/v1/users');
    expect(request.request.body).toEqual({
      email: 'agent@binov.dev',
      firstName: 'Moussa',
      lastName: 'Abdou',
      phone: null,
      organizationId: 'org-1',
    });
    request.flush(envelope({ id: 'u1', temporaryPassword: 'T3mp' }));
    await result;
  });

  it('scopes a role assignment to a single project', async () => {
    const result = firstValueFrom(
      TestBed.inject(UserAdminService).assignRole('u1', {
        roleId: 'r1',
        level: 'project',
        organizationId: 'org-1',
        targetId: 'p1',
      }),
    );

    const request = http.expectOne('/api/v1/users/u1/roles');
    expect(request.request.body).toEqual({
      roleId: 'r1',
      organizationId: 'org-1',
      projectId: 'p1',
      regionId: null,
    });
    request.flush(envelope({}));
    await result;
  });

  it('creates a role then replaces its permissions', async () => {
    const result = firstValueFrom(
      TestBed.inject(RoleAdminService).create({
        code: 'resp_zone',
        name: 'Responsable de zone',
        description: '',
        permissions: ['project:read'],
      }),
    );

    const create = http.expectOne('/api/v1/roles');
    expect(create.request.body).toEqual({
      code: 'RESP_ZONE',
      name: 'Responsable de zone',
      description: null,
    });
    create.flush(envelope({ id: 'r9' }));

    const permissions = http.expectOne('/api/v1/roles/r9/permissions');
    expect(permissions.request.method).toBe('PUT');
    expect(permissions.request.body).toEqual({ permissionCodes: ['project:read'] });
    permissions.flush(envelope({ id: 'r9', permissions: ['project:read'] }));
    await result;
  });

  it('lists the departments of the selected region only', async () => {
    const result = firstValueFrom(
      TestBed.inject(GeographyService).getChildren('department', 'reg-1'),
    );

    const request = http.expectOne(
      (req) =>
        req.url === '/api/v1/referentials/departments' && req.params.get('regionId') === 'reg-1',
    );
    request.flush(
      page([{ id: 'd1', regionId: 'reg-1', code: 'NIA-1', name: 'Niamey I', active: true }]),
    );

    expect(await result).toEqual([
      { id: 'd1', code: 'NIA-1', name: 'Niamey I', active: true, parentId: 'reg-1' },
    ]);
  });

  it('stores display preferences under ui.* keys and falls back to defaults', async () => {
    const service = TestBed.inject(OrganizationSettingsService);
    const result = firstValueFrom(service.get());
    http
      .expectOne('/api/v1/settings')
      .flush(envelope([{ key: 'ui.displayName', value: 'ONG Binov' }]));

    const settings = await result;
    expect(settings.displayName).toBe('ONG Binov');
    expect(settings.timezone).toBe('Africa/Niamey');
  });

  it('sends full-day bounds to the audit log', async () => {
    const result = firstValueFrom(
      TestBed.inject(AuditService).getPage({
        from: '2026-12-01',
        to: '2026-12-09',
        page: 0,
        size: 20,
      }),
    );

    const request = http.expectOne((req) => req.url === '/api/v1/audit');
    expect(request.request.params.get('from')).toBe('2026-12-01T00:00:00Z');
    expect(request.request.params.get('to')).toBe('2026-12-09T23:59:59Z');
    request.flush(page([]));
    await result;
  });
});
