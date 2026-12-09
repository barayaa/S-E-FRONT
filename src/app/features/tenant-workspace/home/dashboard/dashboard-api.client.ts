import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, forkJoin, map, of, type Observable } from 'rxjs';
import type { ApiResponse } from '../../../../core/models/api-response';
import { APP_CONFIGURATION } from '../../../../core/services/app-configuration';
import { environment } from '../../../../../environments/environment';
import type {
  DashboardBreakdownView,
  DashboardProfileView,
  DashboardQuery,
  DashboardSectionView,
  DashboardSeriesView,
} from './dashboard-api.model';
import { mapApiDashboard, type ProjectDashboard } from './project-dashboard.model';

/**
 * Client HTTP du module M6 (`/api/v1/dashboards`). Utilisé uniquement en mode API.
 * Le jeton d'accès sera ajouté par l'intercepteur d'authentification (tranche auth) ;
 * le tenant est porté par le JWT côté backend, aucun en-tête tenant n'est envoyé.
 */
@Injectable({ providedIn: 'root' })
export class DashboardApiClient {
  private readonly http = inject(HttpClient);
  private readonly base = `${(inject(APP_CONFIGURATION, { optional: true }) ?? environment).apiBaseUrl}/v1/dashboards`;

  me(): Observable<DashboardProfileView> {
    return this.get<DashboardProfileView>('/me');
  }
  overview(query: DashboardQuery = {}): Observable<DashboardSectionView> {
    return this.get('/overview', query);
  }
  portfolio(query: DashboardQuery = {}): Observable<DashboardSectionView> {
    return this.get('/portfolio', query);
  }
  project(projectId: string, query: DashboardQuery = {}): Observable<DashboardSectionView> {
    return this.get(`/projects/${encodeURIComponent(projectId)}`, query);
  }
  section(
    name:
      | 'indicators'
      | 'activities'
      | 'beneficiaries'
      | 'risks'
      | 'evaluations'
      | 'geography'
      | 'zones'
      | 'periods'
      | 'budget'
      | 'trends',
    query: DashboardQuery = {},
  ): Observable<DashboardSectionView> {
    return this.get(`/${name}`, query);
  }
  series(query: DashboardQuery = {}): Observable<DashboardSeriesView> {
    return this.get('/series', query);
  }
  breakdown(query: DashboardQuery): Observable<DashboardBreakdownView> {
    return this.get('/breakdown', query);
  }

  /**
   * Agrège les trois appels nécessaires à la vue d'ensemble d'un projet.
   * Séries et répartition sont secondaires : une permission manquante (403) ne bloque pas la section projet.
   */
  projectDashboard(projectId: string): Observable<ProjectDashboard> {
    const scope: DashboardQuery = { projectIds: [projectId] };
    return forkJoin({
      section: this.project(projectId),
      series: this.series({ ...scope, granularity: 'MONTH' }).pipe(catchError(() => of(null))),
      zones: this.breakdown({ ...scope, groupBy: 'ZONE' }).pipe(catchError(() => of(null))),
    }).pipe(map(({ section, series, zones }) => mapApiDashboard(section, series, zones)));
  }

  private get<T>(path: string, query: DashboardQuery = {}): Observable<T> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      params = Array.isArray(value)
        ? value.length
          ? params.set(key, value.join(','))
          : params
        : params.set(key, String(value));
    }
    return this.http
      .get<ApiResponse<T>>(`${this.base}${path}`, { params })
      .pipe(map((response) => response.data));
  }
}
