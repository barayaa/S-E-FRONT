import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../../../core/models/api-response';
import { HttpProjectRepository } from './http-project.repository';
import { transitionCall, unsupportedFields } from './project-api.mapper';
import type { ApiProjectDetail } from './project-api.model';
import type { ProjectInformation } from './project.model';

const PROJECT_ID = '5ce4c260-7105-4c50-8053-afe63b108366';
const REGION_ID = 'a0a0a0a0-0000-4000-8000-000000000001';

const envelope = <T>(data: T) => ({ data, meta: { requestId: 'test', timestamp: '' } });
const page = <T>(content: T[]) =>
  envelope({
    content,
    page: { page: 0, size: 100, totalElements: content.length, totalPages: 1, sort: null },
  });

const detail: ApiProjectDetail = {
  id: PROJECT_ID,
  code: 'SAN-NIA',
  name: 'Sécurité alimentaire Niamey',
  description: 'Accompagnement de ménages agricoles.',
  status: 'EN_PREPARATION',
  organizationId: 'org-1',
  organizationName: 'BINOV Démo',
  donorId: null,
  donorName: null,
  budget: 250_000_000,
  currency: 'XOF',
  startDate: '2026-01-01',
  endDate: '2027-12-31',
  generalObjective: 'Réduire l’insécurité alimentaire',
  beneficiariesTarget: 1200,
  directHouseholdsTarget: null,
  managerId: null,
  managerName: null,
  suspensionReason: null,
  closureNote: null,
  createdAt: '2026-12-09T00:00:00Z',
  updatedAt: '2026-12-09T00:00:00Z',
  version: 3,
};

const input: ProjectInformation = {
  kind: 'project',
  code: 'san-nia',
  name: 'Sécurité alimentaire Niamey',
  description: 'Accompagnement de ménages agricoles.',
  objective: 'Réduire l’insécurité alimentaire',
  startDate: '2026-01-01',
  endDate: '2027-12-31',
  programId: '',
  zoneIds: [REGION_ID],
  sectorIds: [],
  partnerIds: [],
  fundingIds: [],
  budget: 250_000_000,
  currency: 'XOF',
  beneficiaryTarget: 1200,
  leaderId: '',
  teamIds: [],
  milestones: [],
  structure: [],
};

describe('HttpProjectRepository', () => {
  let http: HttpTestingController;
  let repository: HttpProjectRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), HttpProjectRepository],
    });
    http = TestBed.inject(HttpTestingController);
    repository = TestBed.inject(HttpProjectRepository);
  });

  afterEach(() => http.verify());

  /** Répond aux quatre appels qui composent une fiche projet. */
  function flushRecord(): void {
    http.expectOne(`/api/v1/projects/${PROJECT_ID}`).flush(envelope(detail));
    http
      .expectOne(`/api/v1/projects/${PROJECT_ID}/zones`)
      .flush(envelope([{ id: 'z1', level: 'REGION', regionId: REGION_ID }]));
    http.expectOne(`/api/v1/projects/${PROJECT_ID}/partners`).flush(envelope([]));
    http.expectOne(`/api/v1/projects/${PROJECT_ID}/components`).flush(envelope([]));
  }

  it('loads the portfolio and maps the backend workflow to front statuses', async () => {
    const result = firstValueFrom(repository.load('org-1'));

    http
      .expectOne((request) => request.url === '/api/v1/projects')
      .flush(page([{ id: PROJECT_ID }]));
    flushRecord();

    const { records, directory } = await result;
    expect(records[0]).toMatchObject({
      code: 'SAN-NIA',
      status: 'draft',
      revision: 3,
      zoneIds: [REGION_ID],
      objective: 'Réduire l’insécurité alimentaire',
    });
    expect(directory.projects.map((project) => project.id)).toEqual([PROJECT_ID]);
  });

  it('creates a project with its zones, then reloads it', async () => {
    const result = firstValueFrom(repository.save('org-1', null, 0, input));

    const create = http.expectOne('/api/v1/projects');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({
      code: 'SAN-NIA',
      generalObjective: 'Réduire l’insécurité alimentaire',
      zones: [{ regionId: REGION_ID }],
      objectives: [{ type: 'GENERAL', text: 'Réduire l’insécurité alimentaire' }],
      donorId: null,
    });
    create.flush(envelope(detail));

    http.expectOne(`/api/v1/projects/${PROJECT_ID}/partners`).flush(envelope([]));
    flushRecord();

    expect((await result).id).toBe(PROJECT_ID);
  });

  it('sends the known version in If-Match when updating', async () => {
    const result = firstValueFrom(
      repository.save('org-1', PROJECT_ID, 3, { ...input, structure: undefined }),
    );

    const update = http.expectOne(`/api/v1/projects/${PROJECT_ID}`);
    expect(update.request.method).toBe('PATCH');
    expect(update.request.headers.get('If-Match')).toBe('"3"');
    update.flush(envelope(detail));

    http.expectOne(`/api/v1/projects/${PROJECT_ID}/zones`).flush(envelope([]));
    http
      .expectOne(`/api/v1/projects/${PROJECT_ID}/objectives`)
      .flush(envelope([{ id: 'o1', type: 'GENERAL', text: input.objective, sortOrder: 0 }]));
    http.expectOne(`/api/v1/projects/${PROJECT_ID}/partners`).flush(envelope([]));
    flushRecord();

    await result;
  });

  it('refuses what the backend cannot store instead of dropping it silently', async () => {
    const error = await firstValueFrom(
      repository.save('org-1', null, 0, { ...input, sectorIds: ['agriculture'] }),
    ).catch((failure: unknown) => failure);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toContain('les secteurs');
  });
});

describe('project API mapping', () => {
  it('maps each allowed transition to its backend action', () => {
    expect(transitionCall('p', 'draft', 'submitted', '')?.path).toBe('/projects/p/submit');
    expect(transitionCall('p', 'submitted', 'draft', 'Pièces manquantes')).toEqual({
      path: '/projects/p/return',
      body: { reason: 'Pièces manquantes' },
    });
    expect(transitionCall('p', 'active', 'completed', 'Fin')?.body).toEqual({ note: 'Fin' });
    expect(transitionCall('p', 'draft', 'active', '')).toBeNull();
  });

  it('lists the unsupported parts of a project form', () => {
    expect(unsupportedFields(input)).toEqual([]);
    expect(unsupportedFields({ ...input, kind: 'program', fundingIds: ['a', 'b'] })).toEqual([
      'les programmes',
      'plusieurs sources de financement',
    ]);
  });
});
