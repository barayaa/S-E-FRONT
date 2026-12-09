import { Injectable, inject } from '@angular/core';
import { map, switchMap, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient, type Query } from '../../../core/services/api-client';
import type {
  DashboardBreakdownView,
  DashboardSectionView,
  DashboardSeriesView,
} from '../home/dashboard/dashboard-api.model';
import type {
  AnalysisFilter,
  Dimension,
  IndicatorRow,
  ReportJob,
  ReportRequest,
  ReportShare,
} from './reporting-api.model';

/** Tableaux de bord consolidés (`/dashboards`) et rapports (`/reports`). */
@Injectable({ providedIn: 'root' })
export class ReportingApiService {
  private readonly api = inject(ApiClient);

  // Analyse ---------------------------------------------------------------------------------

  overview(filter: AnalysisFilter): Observable<DashboardSectionView> {
    return this.api.get<DashboardSectionView>('/dashboards/overview', toQuery(filter));
  }

  breakdown(filter: AnalysisFilter, groupBy: Dimension): Observable<DashboardBreakdownView> {
    return this.api.get<DashboardBreakdownView>('/dashboards/breakdown', {
      ...toQuery(filter),
      groupBy,
    });
  }

  series(filter: AnalysisFilter): Observable<DashboardSeriesView> {
    return this.api.get<DashboardSeriesView>('/dashboards/series', {
      ...toQuery(filter),
      granularity: 'MONTH',
    });
  }

  indicators(filter: AnalysisFilter): Observable<IndicatorRow[]> {
    return this.api.get<DashboardSectionView>('/dashboards/indicators', toQuery(filter)).pipe(
      map((section) => {
        const rows = (section.details['indicators'] ?? []) as Record<string, unknown>[];
        return rows.map(toIndicatorRow);
      }),
    );
  }

  /** L'export est produit tout de suite ; on télécharge le fichier dans la foulée. */
  exportAnalysis(filter: AnalysisFilter, section: string): Observable<Blob> {
    const filters = {
      projectIds: filter.projectIds,
      from: filter.from || null,
      to: filter.to || null,
    };
    return this.api
      .post<{ id: string }>('/dashboards/export', { format: 'CSV', filters, section })
      .pipe(switchMap((job) => this.api.blob(`/dashboards/exports/${job.id}/download`)));
  }

  // Rapports ----------------------------------------------------------------------------------

  reports(): Observable<ReportJob[]> {
    return this.api.all<ReportJob>('/reports');
  }

  generate(request: ReportRequest): Observable<ReportJob> {
    return this.api.post<ReportJob>('/reports/generate', {
      type: request.type,
      projectId: request.projectId || null,
      format: request.format,
      periodStart: request.periodStart || null,
      periodEnd: request.periodEnd || null,
      filters: {},
    });
  }

  submit(id: string, comment: string): Observable<ReportJob> {
    return this.review(id, 'submit', comment);
  }

  approve(id: string, comment: string): Observable<ReportJob> {
    return this.review(id, 'approve', comment);
  }

  reject(id: string, comment: string): Observable<ReportJob> {
    return this.review(id, 'reject', comment);
  }

  publish(id: string): Observable<ReportJob> {
    return this.api.post<ReportJob>(`/reports/${id}/publish`);
  }

  download(id: string): Observable<Blob> {
    return this.api.blob(`/reports/${id}/download`);
  }

  shares(id: string): Observable<ReportShare[]> {
    return this.api.get<ReportShare[]>(`/reports/${id}/shares`);
  }

  /** Partage nominatif en lecture, avec une date de fin facultative. */
  share(id: string, userId: string, expiresOn: string, note: string): Observable<ReportShare> {
    return this.api.post<ReportShare>(`/reports/${id}/shares`, {
      targetUserId: userId,
      permission: 'READ',
      expiresAt: expiresOn ? `${expiresOn}T23:59:59Z` : null,
      note: note.trim() || null,
    });
  }

  revokeShare(id: string, shareId: string): Observable<ReportShare> {
    return this.api.post<ReportShare>(`/reports/${id}/shares/${shareId}/revoke`);
  }

  private review(id: string, action: string, comment: string): Observable<ReportJob> {
    return this.api.post<ReportJob>(`/reports/${id}/${action}`, {
      comment: comment.trim() || null,
    });
  }
}

function toQuery(filter: AnalysisFilter): Query {
  return {
    projectIds: filter.projectIds,
    from: filter.from,
    to: filter.to,
  };
}

function toIndicatorRow(row: Record<string, unknown>): IndicatorRow {
  return {
    id: String(row['id']),
    code: String(row['code'] ?? ''),
    title: String(row['title'] ?? ''),
    level: (row['level'] as string | null) ?? null,
    unit: (row['unit'] as string | null) ?? null,
    target: apiNumber(row['target']),
    realised: apiNumber(row['realised']),
    rate: apiNumber(row['achievementRate']),
  };
}
