import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type { ApiPage } from '../../../../core/models/api-response';
import { ApiClient } from '../../../../core/services/api-client';

export interface AuditEvent {
  readonly id: string;
  readonly occurredAt: string;
  readonly action: string;
  readonly entityType: string | null;
  readonly entityId: string | null;
  readonly outcome: 'SUCCESS' | 'FAILURE';
  readonly reason: string | null;
  readonly actorId: string | null;
  readonly actorType: string | null;
  readonly requestId: string | null;
  readonly beforeData: string | null;
  readonly afterData: string | null;
}

export interface AuditQuery {
  readonly entityType?: string;
  readonly outcome?: '' | 'SUCCESS' | 'FAILURE';
  readonly from?: string;
  readonly to?: string;
  readonly page: number;
  readonly size: number;
}

/** Catégories filtrables (valeurs `entityType` enregistrées par le backend). */
export const AUDIT_ENTITY_TYPES: Readonly<Record<string, string>> = {
  AUTH_SESSION: 'Connexions et sessions',
  USER: 'Utilisateurs',
  ROLE: 'Rôles',
  PROJECT: 'Projets',
  DONOR: 'Bailleurs',
  PARTNER: 'Partenaires',
  BudgetLine: 'Budget',
  OrganizationSetting: 'Paramètres',
};

/** Préfixes d'actions traduits ; le code complet reste visible sous le libellé. */
const ACTION_LABELS: Readonly<Record<string, string>> = {
  AUTH_LOGIN_SUCCESS: 'Connexion réussie',
  AUTH_LOGIN_FAILED: 'Échec de connexion',
  AUTH_LOGOUT: 'Déconnexion',
  AUTH_REFRESH_ROTATED: 'Session prolongée',
  AUTH_PASSWORD_CHANGED: 'Mot de passe changé',
  USER_CREATED: 'Compte créé',
  USER_UPDATED: 'Compte modifié',
  USER_ACTIVATED: 'Compte réactivé',
  USER_DEACTIVATED: 'Compte désactivé',
  USER_UNLOCKED: 'Compte déverrouillé',
  USER_ROLE_ASSIGNED: 'Rôle attribué',
  USER_ROLE_REVOKED: 'Rôle retiré',
  ROLE_CREATED: 'Rôle créé',
  ROLE_UPDATED: 'Rôle modifié',
  ROLE_PERMISSIONS_UPDATED: 'Permissions du rôle modifiées',
  SETTINGS_UPDATED: 'Paramètres modifiés',
  DONOR_CREATED: 'Bailleur créé',
  DONOR_UPDATED: 'Bailleur modifié',
  DONOR_ARCHIVED: 'Bailleur archivé',
  DONOR_RESTORED: 'Bailleur restauré',
  PARTNER_CREATED: 'Partenaire créé',
  PARTNER_UPDATED: 'Partenaire modifié',
  PARTNER_ARCHIVED: 'Partenaire archivé',
  PARTNER_RESTORED: 'Partenaire restauré',
};

export function auditActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replaceAll('_', ' ').toLowerCase();
}

/** Journal d'audit central (`/api/v1/audit`). */
@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly api = inject(ApiClient);

  getPage(query: AuditQuery): Observable<ApiPage<AuditEvent>> {
    return this.api.page<AuditEvent>('/audit', {
      entityType: query.entityType,
      outcome: query.outcome,
      // Bornes de journée complètes, au format ISO-8601 attendu par le backend.
      from: query.from ? `${query.from}T00:00:00Z` : undefined,
      to: query.to ? `${query.to}T23:59:59Z` : undefined,
      page: query.page,
      size: query.size,
      sort: 'occurredAt,desc',
    });
  }
}
