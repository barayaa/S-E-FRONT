import { HttpErrorResponse, type HttpInterceptorFn, type HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { APP_CONFIGURATION } from '../services/app-configuration';
import { AuthSessionService } from '../services/auth-session.service';
import { environment } from '../../../environments/environment';

/** Routes publiques : elles ne portent jamais de jeton et ne déclenchent pas de renouvellement. */
const PUBLIC = [
  '/v1/auth/login',
  '/v1/auth/refresh',
  '/v1/auth/password/forgot',
  '/v1/auth/password/reset',
];

const withToken = (request: HttpRequest<unknown>, token: string | null) =>
  token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;

/**
 * Ajoute `Authorization: Bearer` aux seuls appels du backend S&E. Sur un 401, tente un
 * unique renouvellement puis rejoue la requête ; en cas d'échec, la session locale est
 * effacée et l'utilisateur revient à la connexion. Le tenant est porté par le JWT.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const base = (inject(APP_CONFIGURATION, { optional: true }) ?? environment).apiBaseUrl;
  if (
    !request.url.startsWith(base) ||
    PUBLIC.some((path) => request.url.startsWith(`${base}${path}`))
  )
    return next(request);
  const auth = inject(AuthSessionService);
  const router = inject(Router);
  const expire = (error: unknown) => {
    auth.clear();
    void router.navigate(['/connexion'], { queryParams: { session: 'expiree' } });
    return throwError(() => error);
  };
  return auth.token().pipe(
    catchError(expire),
    switchMap((token) =>
      next(withToken(request, token)).pipe(
        catchError((error) => {
          if (
            !(error instanceof HttpErrorResponse) ||
            error.status !== 401 ||
            request.url.endsWith('/v1/auth/logout')
          )
            return throwError(() => error);
          return auth.refresh().pipe(
            catchError(expire),
            switchMap((fresh) => next(withToken(request, fresh))),
          );
        }),
      ),
    ),
  );
};
