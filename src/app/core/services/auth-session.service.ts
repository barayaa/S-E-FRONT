import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { ApiClient } from './api-client';
import { ApiError } from '../models/api-response';
import type { LoginRequest, MeResponse, TokenResponse } from '../models/auth';
import { toWorkspacePermissions } from './permission-bridge';

/** Clé du refresh token : `sessionStorage`, donc limité à l'onglet et effacé à sa fermeture. */
const REFRESH_KEY = 'binov.session.refresh';
/** Marge avant expiration à partir de laquelle l'access token est renouvelé. */
const EARLY_REFRESH_MS = 30_000;

/**
 * Session réelle (mode API) : access token JWT en mémoire uniquement, refresh token
 * opaque en `sessionStorage` pour survivre à un rechargement de page. Le backend fait
 * tourner le refresh token à chaque usage ; un seul renouvellement est donc en vol à la fois.
 * Aucune décision d'autorisation n'est prise ici : le backend reste juge des permissions.
 */
@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly api = inject(ApiClient);
  private accessToken: string | null = null;
  private expiresAt = 0;
  private refreshing: Observable<string> | null = null;
  private readonly profile = signal<MeResponse | null>(null);
  readonly me = this.profile.asReadonly();
  readonly isAuthenticated = computed(() => this.profile() !== null);
  readonly permissions = computed(() => new Set(this.profile()?.permissions ?? []));

  /** Permissions traduites dans le vocabulaire d'affichage du front (`module.M01.read`…). */
  readonly workspacePermissions = computed(() => toWorkspacePermissions(this.permissions()));

  has(permission: string): boolean {
    return this.permissions().has(permission);
  }

  login(email: string, password: string, mfaCode?: string): Observable<MeResponse> {
    const body: LoginRequest = {
      email: email.trim(),
      password,
      deviceInfo: { deviceId: this.deviceId(), label: 'Navigateur web' },
      ...(mfaCode ? { mfaCode } : {}),
    };
    return this.api.post<TokenResponse>('/auth/login', body).pipe(
      tap((tokens) => this.store(tokens)),
      switchMap(() => this.loadProfile()),
      catchError((error) => {
        this.clear();
        return throwError(() => ApiError.from(error));
      }),
    );
  }

  /** Restaure la session après rechargement : renouvelle les jetons puis relit le profil. */
  restore(): Observable<boolean> {
    if (this.isAuthenticated()) return of(true);
    if (!this.storedRefresh()) return of(false);
    return this.refresh().pipe(
      switchMap(() => this.loadProfile()),
      map(() => true),
      catchError(() => {
        this.clear();
        return of(false);
      }),
    );
  }

  /** Access token valide, renouvelé si nécessaire. Erreur si la session n'est plus récupérable. */
  token(): Observable<string | null> {
    if (this.accessToken && Date.now() < this.expiresAt - EARLY_REFRESH_MS)
      return of(this.accessToken);
    return this.storedRefresh() ? this.refresh() : of(this.accessToken);
  }

  refresh(): Observable<string> {
    const refreshToken = this.storedRefresh();
    if (!refreshToken)
      return throwError(
        () => new ApiError(401, 'UNAUTHENTICATED', 'Votre session a expiré. Reconnectez-vous.'),
      );
    this.refreshing ??= this.api.post<TokenResponse>('/auth/refresh', { refreshToken }).pipe(
      tap((tokens) => this.store(tokens)),
      map((tokens) => tokens.accessToken),
      catchError((error) => {
        this.clear();
        return throwError(() => ApiError.from(error));
      }),
      finalize(() => {
        this.refreshing = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.refreshing;
  }

  /** Changement de mot de passe : les autres sessions sont révoquées, la courante est conservée. */
  changePassword(currentPassword: string, newPassword: string): Observable<MeResponse> {
    return this.api
      .post<void>('/auth/change-password', { currentPassword, newPassword })
      .pipe(switchMap(() => this.loadProfile()));
  }

  /** Coordonnées personnelles (B17) ; le profil en mémoire est rafraîchi. */
  updateProfile(input: {
    readonly firstName: string;
    readonly lastName: string;
    readonly phone: string;
  }): Observable<MeResponse> {
    return this.api
      .patch<MeResponse>('/auth/me', {
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        phone: input.phone.trim() || null,
      })
      .pipe(switchMap(() => this.loadProfile()));
  }

  loadProfile(): Observable<MeResponse> {
    return this.api.get<MeResponse>('/auth/me').pipe(tap((me) => this.profile.set(me)));
  }

  /** Révoque la session côté serveur si possible, puis efface tout état local. */
  logout(): Observable<void> {
    const pending = this.accessToken
      ? this.api.post<void>('/auth/logout').pipe(catchError(() => of(undefined)))
      : of(undefined);
    return pending.pipe(
      map(() => undefined),
      finalize(() => this.clear()),
    );
  }

  clear(): void {
    this.accessToken = null;
    this.expiresAt = 0;
    this.profile.set(null);
    try {
      sessionStorage.removeItem(REFRESH_KEY);
    } catch {
      /* stockage indisponible */
    }
  }

  private store(tokens: TokenResponse): void {
    this.accessToken = tokens.accessToken;
    this.expiresAt = Date.now() + tokens.expiresIn * 1000;
    try {
      sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    } catch {
      /* session limitée à la mémoire */
    }
  }
  private storedRefresh(): string | null {
    try {
      return sessionStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  }
  /** Identifiant d'appareil non personnel, utilisé par le backend pour lister les sessions. */
  private deviceId(): string {
    try {
      let id = localStorage.getItem('binov.device');
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem('binov.device', id);
      }
      return id;
    } catch {
      return 'web';
    }
  }
}
