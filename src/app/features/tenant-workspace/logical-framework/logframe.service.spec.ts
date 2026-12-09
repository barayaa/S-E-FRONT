import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { buildTree, type LogframeResult } from './logframe.model';
import { LogframeService } from './logframe.service';

const envelope = <T>(data: T) => ({ data, meta: { requestId: 'test', timestamp: '' } });

function result(
  id: string,
  level: LogframeResult['level'],
  parentResultId: string | null,
  sortOrder = 0,
): LogframeResult {
  return {
    id,
    logframeId: 'lf',
    parentResultId,
    level,
    code: id.toUpperCase(),
    title: id,
    description: null,
    sortOrder,
    verificationSources: null,
    activityIds: [],
    indicatorIds: [],
    riskIds: [],
    objectiveIds: [],
    assumptions: [],
  };
}

describe('Logical framework', () => {
  it('builds the Impact → Effects → Products tree in server order', () => {
    const tree = buildTree([
      result('p2', 'PRODUIT', 'e1', 2),
      result('e1', 'EFFET', 'i'),
      result('i', 'IMPACT', null),
      result('p1', 'PRODUIT', 'e1', 1),
    ]);

    expect(tree.map((branch) => branch.result.id)).toEqual(['i']);
    expect(tree[0]!.children[0]!.children.map((branch) => branch.result.id)).toEqual(['p1', 'p2']);
  });

  describe('LogframeService', () => {
    let http: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [provideHttpClient(), provideHttpClientTesting()],
      });
      http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('never sends a parent for the impact', async () => {
      const done = firstValueFrom(
        TestBed.inject(LogframeService).createResult('lf', {
          level: 'IMPACT',
          parentResultId: 'ignored',
          code: '',
          title: ' Sécurité alimentaire ',
          description: '',
          verificationSources: '',
        }),
      );

      const request = http.expectOne('/api/v1/logframes/lf/results');
      expect(request.request.body).toEqual({
        level: 'IMPACT',
        parentResultId: null,
        code: null,
        title: 'Sécurité alimentaire',
        description: null,
        verificationSources: null,
      });
      request.flush(envelope({}));
      await done;
    });

    it('returns a submitted version for correction with its reason', async () => {
      const done = firstValueFrom(
        TestBed.inject(LogframeService).returnForCorrection('lf', ' Effet 2 incomplet '),
      );

      const request = http.expectOne('/api/v1/logframes/lf/return');
      expect(request.request.body).toEqual({ reason: 'Effet 2 incomplet' });
      request.flush(envelope({ id: 'lf', status: 'DRAFT' }));
      await done;
    });
  });
});
