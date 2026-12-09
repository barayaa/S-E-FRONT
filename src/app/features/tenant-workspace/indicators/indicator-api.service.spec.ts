import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { disaggregationValues } from './indicator-api.model';
import { IndicatorApiService } from './indicator-api.service';

const envelope = <T>(data: T) => ({ data, meta: { requestId: 'test', timestamp: '' } });

describe('IndicatorApiService', () => {
  let http: HttpTestingController;
  let service: IndicatorApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(IndicatorApiService);
  });

  afterEach(() => http.verify());

  it('drops the breakdown value when no disaggregation is chosen', async () => {
    const done = firstValueFrom(
      service.createRealisation('i1', {
        value: 120,
        periodStart: '2026-01-01',
        periodEnd: '2026-03-31',
        source: ' Listes ',
        justification: '',
        zoneLabel: '',
        disaggregationId: '',
        disaggregationValue: 'Femmes',
      }),
    );

    const request = http.expectOne('/api/v1/indicators/i1/realisations');
    expect(request.request.body).toEqual({
      value: 120,
      periodStart: '2026-01-01',
      periodEnd: '2026-03-31',
      source: 'Listes',
      justification: null,
      zoneLabel: null,
      disaggregationId: null,
      disaggregationValue: null,
    });
    request.flush(envelope({ id: 'r1', status: 'SUBMITTED' }));
    await done;
  });

  it('keeps showing indicators whose performance cannot be computed', async () => {
    const done = firstValueFrom(service.getPerformances(['a', 'b']));

    http.expectOne('/api/v1/indicators/a/performance').flush(envelope({ achievementRate: 40 }));
    http
      .expectOne('/api/v1/indicators/b/performance')
      .flush({ code: 'NOT_FOUND' }, { status: 404, statusText: 'Not Found' });

    const result = await done;
    expect(result['a']?.achievementRate).toBe(40);
    expect(result['b']).toBeNull();
  });

  it('sends a rejection reason trimmed', async () => {
    const done = firstValueFrom(service.rejectRealisation('r1', '  Pièce manquante  '));

    const request = http.expectOne('/api/v1/realisations/r1/reject');
    expect(request.request.body).toEqual({ reason: 'Pièce manquante' });
    request.flush(envelope({ id: 'r1', status: 'REJECTED' }));
    await done;
  });

  it('reads breakdown values from JSON or a comma-separated list', () => {
    const base = { id: 'd', indicatorId: 'i', dimension: 'Sexe' };
    expect(disaggregationValues({ ...base, valuesJson: '["Femmes","Hommes"]' })).toEqual([
      'Femmes',
      'Hommes',
    ]);
    expect(disaggregationValues({ ...base, valuesJson: 'Femmes, Hommes' })).toEqual([
      'Femmes',
      'Hommes',
    ]);
    expect(disaggregationValues({ ...base, valuesJson: null })).toEqual([]);
  });
});
