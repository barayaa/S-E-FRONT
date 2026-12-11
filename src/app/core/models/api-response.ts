import { HttpErrorResponse } from '@angular/common/http';

/** Enveloppe commune des réponses du backend S&E (`ApiResponse<T>` côté Spring Boot). */
export interface ApiResponse<T> {
  readonly data: T;
  readonly meta: { readonly requestId: string; readonly timestamp: string };
}

/** Page Spring (`PageResponse<T>`) : `page` est indexée à partir de 0. */
export interface ApiPage<T> {
  readonly content: readonly T[];
  readonly page: {
    readonly page: number;
    readonly size: number;
    readonly totalElements: number;
    readonly totalPages: number;
    readonly sort: string | null;
  };
}
export interface PageQuery {
  readonly page?: number;
  readonly size?: number;
  readonly sort?: string;
}

/** Codes d'erreur du backend (`com.ong.se.common.error.ErrorCode`). */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'MFA_REQUIRED'
  | 'INVALID_REFRESH_TOKEN'
  | 'INVALID_RESET_TOKEN'
  | 'ACCESS_DENIED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'METHOD_NOT_ALLOWED'
  | 'NOT_ACCEPTABLE'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'TOO_MANY_REQUESTS'
  | 'SERVICE_UNAVAILABLE'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'NOT_IMPLEMENTED'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR';

/** Corps RFC 7807 renvoyé par `ProblemDetailsFactory`. */
export interface ProblemDetail {
  readonly type?: string;
  readonly title?: string;
  readonly status?: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly code?: ApiErrorCode;
  readonly requestId?: string;
  readonly timestamp?: string;
  readonly fieldErrors?: readonly {
    readonly field: string;
    readonly code: string;
    readonly message: string;
  }[];
}

const MESSAGES: Partial<Record<ApiErrorCode, string>> = {
  VALIDATION_ERROR: 'Certaines informations sont invalides. Vérifiez les champs signalés.',
  UNAUTHENTICATED: 'Votre session a expiré. Reconnectez-vous.',
  INVALID_CREDENTIALS: 'Adresse e-mail ou mot de passe incorrect.',
  MFA_REQUIRED: 'Saisissez le code de double authentification.',
  INVALID_REFRESH_TOKEN: 'Votre session a expiré. Reconnectez-vous.',
  ACCESS_DENIED: 'Vous n’avez pas les droits nécessaires pour cette action.',
  NOT_FOUND: 'L’élément demandé est introuvable ou n’est plus accessible.',
  CONFLICT: 'Cet élément a été modifié entre-temps. Rechargez puis réessayez.',
  PAYLOAD_TOO_LARGE: 'Le fichier envoyé est trop volumineux.',
  TOO_MANY_REQUESTS: 'Trop de tentatives. Patientez quelques minutes avant de réessayer.',
  SERVICE_UNAVAILABLE: 'Le service est momentanément indisponible. Réessayez plus tard.',
  PASSWORD_CHANGE_REQUIRED: 'Vous devez changer votre mot de passe avant de continuer.',
  NOT_IMPLEMENTED: 'Cette fonctionnalité n’est pas encore disponible.',
  NETWORK_ERROR: 'Le serveur est injoignable. Vérifiez votre connexion.',
};

/** Erreur normalisée, prête à afficher : jamais de trace technique ni de secret. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly fieldErrors: Readonly<Record<string, string>> = {},
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static from(error: unknown): ApiError {
    if (error instanceof ApiError) return error;
    // Erreurs de validation locales (mode démonstration) : leur message est déjà rédigé.
    if (error instanceof Error && !(error instanceof HttpErrorResponse)) {
      return new ApiError(0, 'BAD_REQUEST', error.message);
    }
    if (!(error instanceof HttpErrorResponse))
      return new ApiError(0, 'INTERNAL_ERROR', 'Une erreur inattendue est survenue.');
    if (error.status === 0) return new ApiError(0, 'NETWORK_ERROR', MESSAGES.NETWORK_ERROR!);
    const body = (
      typeof error.error === 'object' && error.error ? error.error : {}
    ) as ProblemDetail;
    const code: ApiErrorCode =
      body.code ??
      (error.status === 401
        ? 'UNAUTHENTICATED'
        : error.status === 403
          ? 'ACCESS_DENIED'
          : error.status === 404
            ? 'NOT_FOUND'
            : error.status === 409
              ? 'CONFLICT'
              : error.status >= 500
                ? 'INTERNAL_ERROR'
                : 'BAD_REQUEST');
    const fields = Object.fromEntries(
      (body.fieldErrors ?? []).map((item) => [item.field, item.message]),
    );
    // Les messages métier (400/409/403) du backend sont rédigés pour l'utilisateur ; les 5xx restent génériques.
    // Une erreur de validation sans détail utile reprend les messages des champs, plus parlants.
    const fieldMessages = (body.fieldErrors ?? []).map((item) => item.message).filter(Boolean);
    if (code === 'VALIDATION_ERROR' && fieldMessages.length) {
      const text = fieldMessages.map((item) => item.charAt(0).toUpperCase() + item.slice(1));
      return new ApiError(error.status, code, text.join(' · ') + '.', fields, body.requestId);
    }
    const message =
      error.status < 500 &&
      body.detail &&
      code !== 'INVALID_CREDENTIALS' &&
      code !== 'UNAUTHENTICATED'
        ? body.detail
        : (MESSAGES[code] ?? 'Une erreur inattendue est survenue. Réessayez.');
    return new ApiError(error.status, code, message, fields, body.requestId);
  }
}

/** Les montants `BigDecimal` arrivent en nombre JSON ; on les normalise en `number | null`. */
export function apiNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
