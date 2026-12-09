import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { DemoTenantIdentity } from '../services/demo-session.service';

export interface AdministratorProfile {
  readonly name: string;
  readonly phone: string;
  readonly jobTitle: string;
}
export interface PublicAdministratorInvitation {
  readonly id: string;
  readonly revision: number;
  readonly organizationId: string;
  readonly organizationName: string;
  readonly name: string;
  readonly email: string;
  readonly status: 'pending' | 'accepted' | 'expired' | 'revoked';
  readonly expiresAt: string | null;
  readonly ready: boolean;
}
export interface AcceptAdministratorInvitation {
  readonly id: string;
  readonly expectedRevision: number;
  readonly profile: AdministratorProfile;
}
export interface AdministratorInvitationAccess {
  read(id: string, revision: number): Observable<PublicAdministratorInvitation>;
  accept(
    command: AcceptAdministratorInvitation,
  ): Observable<{ readonly identity: DemoTenantIdentity; readonly organizationActive: boolean }>;
}
/** Port public limité au destinataire, sans accès au registre d'administration. */
export const ADMINISTRATOR_INVITATION_ACCESS = new InjectionToken<AdministratorInvitationAccess>(
  'AdministratorInvitationAccess',
);
