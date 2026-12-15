import { Injectable, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timer } from 'rxjs';
import type { Organization } from '../../organizations/organization.model';
import type { DemoTenantIdentity } from '../../../../core/services/demo-session.service';
import type { StatusTone } from '../../../../shared/components/status-badge/status-badge.component';

export const INVITATION_VALIDITY_DAYS = 7;
import type {
  AdministratorProfile,
  AcceptAdministratorInvitation,
  PublicAdministratorInvitation,
} from '../../../../core/models/administrator-invitation';
export type { AdministratorProfile, AcceptAdministratorInvitation };
export type PublicInvitation = PublicAdministratorInvitation;
export interface CentralInvitation {
  readonly id: string;
  readonly organizationId: string;
  readonly recipientName: string;
  readonly recipientEmail: string;
  readonly state: 'pending' | 'accepted' | 'revoked';
  readonly revision: number;
  readonly createdAt: string;
  readonly lastIssuedAt: string;
  readonly expiresAt: string | null;
  readonly acceptedAt: string | null;
  readonly setupCompletedAt: string | null;
  readonly profile: AdministratorProfile | null;
  readonly identityId: string | null;
  readonly history: readonly {
    readonly id: string;
    readonly title: string;
    readonly date: string;
    readonly reason: string;
  }[];
}
export type CentralInvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked';
export const CENTRAL_INVITATION_STATUS: Record<
  CentralInvitationStatus,
  { readonly label: string; readonly tone: StatusTone }
> = {
  pending: { label: 'En attente', tone: 'info' },
  accepted: { label: 'Acceptée', tone: 'success' },
  expired: { label: 'Expirée', tone: 'warning' },
  revoked: { label: 'Révoquée', tone: 'neutral' },
};
export function centralInvitationStatus(
  invitation: Pick<CentralInvitation, 'state' | 'expiresAt'>,
  now: string,
): CentralInvitationStatus {
  return invitation.state === 'pending' && invitation.expiresAt && invitation.expiresAt <= now
    ? 'expired'
    : invitation.state;
}
export interface CentralInvitationCommand {
  readonly action: 'create' | 'resend' | 'revoke' | 'activate';
  readonly organizationId: string;
  readonly expectedRevision: number;
  readonly expectedOrganizationHistoryLength: number;
  readonly expectedLicenseRevision: number;
  readonly reason: string;
  readonly recipient?: { readonly name: string; readonly email: string };
}
export interface InvitationResult {
  readonly invitation: CentralInvitation;
  readonly organization: Organization;
}
export interface AcceptedAdministratorInvitation extends InvitationResult {
  readonly identity: DemoTenantIdentity;
}
@Injectable({ providedIn: 'root' })
export class InvitationClock {
  private readonly nowValue = signal(new Date().toISOString());
  readonly now = this.nowValue.asReadonly();
  constructor() {
    timer(60000, 60000)
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.refresh());
  }
  refresh(): void {
    this.nowValue.set(new Date().toISOString());
  }
}
