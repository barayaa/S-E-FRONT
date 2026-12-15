import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { FundingPartnersService } from '../partners/funding-partners/funding-partners.service';
import { ProjectDetailsService } from './project-details.service';

const envelope = <T>(data: T) => ({ data, meta: { requestId: 'test', timestamp: '' } });

describe('Project details and partners services', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('replaces the whole calendar, in date order, with milestones on a single day', async () => {
    const service = TestBed.inject(ProjectDetailsService);
    const result = firstValueFrom(
      service.replaceCalendar('p1', [
        {
          label: 'Revue',
          description: '',
          startDate: '2026-06-01',
          endDate: '',
          milestone: true,
          sortOrder: 0,
        },
      ]),
    );

    const request = http.expectOne('/api/v1/projects/p1/calendar');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      items: [
        {
          label: 'Revue',
          description: null,
          startDate: '2026-06-01',
          endDate: '2026-06-01',
          milestone: true,
          sortOrder: 0,
        },
      ],
    });
    request.flush(envelope([]));
    await result;
  });

  it('creates an activity attached to its project and sub-component', async () => {
    const service = TestBed.inject(ProjectDetailsService);
    const result = firstValueFrom(
      service.createActivity('p1', {
        subcomponentId: 's1',
        code: ' A1 ',
        name: 'Former 300 producteurs',
        description: '',
        startDate: '2026-03-01',
        endDate: '2026-06-30',
        quantity: 300,
        unit: 'producteurs',
        weight: null,
        responsibleId: '',
        blocked: false,
        blockedReason: 'ignoré',
      }),
    );

    const request = http.expectOne('/api/v1/activities');
    expect(request.request.body).toMatchObject({
      projectId: 'p1',
      subcomponentId: 's1',
      code: 'A1',
      responsibleId: null,
      blockedReason: null,
    });
    request.flush(envelope({ id: 'a1' }));
    await result;
  });

  it('normalises a budget line before sending it', async () => {
    const service = TestBed.inject(ProjectDetailsService);
    const result = firstValueFrom(
      service.createBudgetLine('p1', {
        code: '',
        label: ' Formation ',
        plannedAmount: 1000,
        committedAmount: null,
        actualAmount: null,
        currency: 'xof',
        periodLabel: '',
      }),
    );

    const request = http.expectOne('/api/v1/projects/p1/budget-lines');
    expect(request.request.body).toEqual({
      code: null,
      label: 'Formation',
      plannedAmount: 1000,
      committedAmount: null,
      actualAmount: null,
      currency: 'XOF',
      periodLabel: null,
    });
    request.flush(envelope({ id: 'l1' }));
    await result;
  });

  it('archives a partner with an optional reason', async () => {
    const service = TestBed.inject(FundingPartnersService);
    const result = firstValueFrom(service.archive('partners', 'x1', '  '));

    const request = http.expectOne('/api/v1/partners/x1/archive');
    expect(request.request.body).toEqual({ reason: null });
    request.flush(envelope({ id: 'x1', active: false }));
    await result;
  });
});
