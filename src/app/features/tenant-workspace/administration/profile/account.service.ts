import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type { SessionView } from '../../../../core/models/auth';
import { ApiClient } from '../../../../core/services/api-client';

export interface MfaStatus {
  readonly enabled: boolean;
  readonly verifiedAt: string | null;
}

/** Données d'enrôlement : affichées une seule fois, jamais conservées. */
export interface MfaEnrollment {
  readonly secret: string;
  readonly otpauthUri: string;
  readonly recoveryCodes: readonly string[];
}

/** Espace personnel : sessions ouvertes et double authentification (`/api/v1/auth`). */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly api = inject(ApiClient);

  // Sessions -------------------------------------------------------------------

  getSessions(): Observable<SessionView[]> {
    return this.api.get<SessionView[]>('/auth/sessions');
  }

  revokeSession(sessionId: string): Observable<unknown> {
    return this.api.delete(`/auth/sessions/${sessionId}`);
  }

  revokeOtherSessions(): Observable<unknown> {
    return this.api.post('/auth/sessions/revoke-others');
  }

  // Double authentification ---------------------------------------------------

  getMfaStatus(): Observable<MfaStatus> {
    return this.api.get<MfaStatus>('/auth/mfa/status');
  }

  startMfaEnrollment(): Observable<MfaEnrollment> {
    return this.api.post<MfaEnrollment>('/auth/mfa/enroll');
  }

  confirmMfa(code: string): Observable<MfaStatus> {
    return this.api.post<MfaStatus>('/auth/mfa/verify', { code: code.trim() });
  }

  disableMfa(code: string): Observable<unknown> {
    return this.api.post('/auth/mfa/disable', { code: code.trim() });
  }
}
