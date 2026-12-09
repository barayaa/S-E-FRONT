import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, catchError, expand, map, reduce, throwError, type Observable } from 'rxjs';
import { APP_CONFIGURATION } from './app-configuration';
import { environment } from '../../../environments/environment';
import { ApiError, type ApiPage, type ApiResponse, type PageQuery } from '../models/api-response';

/** Taille de page maximale acceptée par le backend (`PageRequestFactory`). */
const MAX_PAGE_SIZE = 100;

export type QueryValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly (string | number)[];
export type Query = Readonly<Record<string, QueryValue>>;

/**
 * Accès HTTP commun au backend S&E : préfixe `/api/v1`, déballage de `ApiResponse<T>`,
 * pagination Spring et erreurs normalisées en `ApiError`. Les dépôts HTTP des modules
 * s'appuient sur ce client plutôt que sur `HttpClient` directement.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  readonly baseUrl = `${(inject(APP_CONFIGURATION, { optional: true }) ?? environment).apiBaseUrl}/v1`;

  get<T>(path: string, query: Query = {}): Observable<T> {
    return this.unwrap(this.http.get<ApiResponse<T>>(this.url(path), { params: params(query) }));
  }
  page<T>(path: string, query: Query & PageQuery = {}): Observable<ApiPage<T>> {
    return this.get<ApiPage<T>>(path, query);
  }

  /** Parcourt toutes les pages d'une liste (le backend limite une page à 100 éléments). */
  all<T>(path: string, query: Query = {}): Observable<T[]> {
    const load = (page: number) => this.page<T>(path, { ...query, page, size: MAX_PAGE_SIZE });

    return load(0).pipe(
      expand((current) =>
        current.page.page + 1 < current.page.totalPages ? load(current.page.page + 1) : EMPTY,
      ),
      reduce((items, current) => [...items, ...current.content], [] as T[]),
    );
  }
  post<T>(path: string, body: unknown = {}, query: Query = {}): Observable<T> {
    return this.unwrap(
      this.http.post<ApiResponse<T>>(this.url(path), body, { params: params(query) }),
    );
  }
  put<T>(path: string, body: unknown): Observable<T> {
    return this.unwrap(this.http.put<ApiResponse<T>>(this.url(path), body));
  }
  /** `version` alimente l'en-tête `If-Match` : le backend refuse (409) une version périmée. */
  patch<T>(path: string, body: unknown, version?: number): Observable<T> {
    const headers = version === undefined ? undefined : { 'If-Match': `"${version}"` };
    return this.unwrap(this.http.patch<ApiResponse<T>>(this.url(path), body, { headers }));
  }
  delete<T = void>(path: string): Observable<T> {
    return this.unwrap(this.http.delete<ApiResponse<T>>(this.url(path)));
  }
  /** Téléchargement binaire (exports, pièces jointes). */
  blob(path: string, query: Query = {}): Observable<Blob> {
    return this.http
      .get(this.url(path), { params: params(query), responseType: 'blob' })
      .pipe(catchError((error) => throwError(() => ApiError.from(error))));
  }

  url(path: string): string {
    return `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }
  private unwrap<T>(request: Observable<ApiResponse<T>>): Observable<T> {
    return request.pipe(
      map((response) => response?.data as T),
      catchError((error) => throwError(() => ApiError.from(error))),
    );
  }
}

/** Les listes sont envoyées séparées par des virgules, format accepté par les contrôleurs. */
export function params(query: Query): HttpParams {
  let result = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) result = result.set(key, value.join(','));
    } else result = result.set(key, String(value));
  }
  return result;
}
