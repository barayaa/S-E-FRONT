import {
  LICENSE_STATUSES,
  type LicenseStatus as CommercialLicenseStatus,
} from '../licenses/license.model';
import type { StatusTone } from '../../../shared/components/status-badge/status-badge.component';

/** Contrats et valeurs provisoires, à harmoniser avec Spring Boot. */
export type OrganizationStatus = 'preparing' | 'active' | 'suspended' | 'archived';
export type LicenseStatus = CommercialLicenseStatus | 'unconfigured';
export type ProvisioningStatus = 'not_started' | 'running' | 'ready' | 'failed';
export type InvitationStatus = 'not_sent' | 'pending' | 'accepted' | 'expired' | 'revoked';
export const ORGANIZATION_TYPES = [
  'ONG',
  'Association',
  'Fondation',
  'Institution publique',
  'Programme',
  'Autre',
] as const;
export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];
export interface OrganizationInformation {
  readonly name: string;
  readonly acronym: string;
  readonly type: OrganizationType;
  readonly country: string;
  readonly city: string;
  readonly address: string;
  readonly email: string;
  readonly phone: string;
  readonly website: string;
  readonly contactName: string;
  readonly contactRole: string;
  readonly contactEmail: string;
  readonly contactPhone: string;
}
export interface OrganizationLifecycle {
  readonly lastAction: 'suspend' | 'reactivate' | 'archive' | 'restore';
  readonly reason: string;
  readonly changedAt: string;
  readonly statusBeforeArchive?: 'preparing' | 'suspended';
}
export interface AdministrativeEvent {
  readonly transition?: { readonly from: OrganizationStatus; readonly to: OrganizationStatus };
  readonly id: string;
  readonly date: string;
  readonly title: string;
  readonly detail: string;
}
export interface Organization extends OrganizationInformation {
  readonly lifecycle?: OrganizationLifecycle;
  readonly invitationId?: string;
  readonly invitationExpiresAt?: string | null;
  readonly administrator?: { readonly name: string; readonly email: string };
  readonly id: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly status: OrganizationStatus;
  readonly license: LicenseStatus;
  readonly provisioning: ProvisioningStatus;
  readonly invitation: InvitationStatus;
  readonly modules: readonly string[];
  readonly history: readonly AdministrativeEvent[];
}
interface StatusPresentation {
  readonly label: string;
  readonly tone: StatusTone;
}
export const ORGANIZATION_STATUS: Record<OrganizationStatus, StatusPresentation> = {
  preparing: { label: 'En préparation', tone: 'info' },
  active: { label: 'Active', tone: 'success' },
  suspended: { label: 'Suspendue', tone: 'warning' },
  archived: { label: 'Archivée', tone: 'neutral' },
};
export const LICENSE_STATUS: Record<LicenseStatus, StatusPresentation> = {
  ...LICENSE_STATUSES,
  unconfigured: { label: 'À configurer', tone: 'neutral' },
};
export const PROVISIONING_STATUS: Record<ProvisioningStatus, StatusPresentation> = {
  not_started: { label: 'Non démarré', tone: 'neutral' },
  running: { label: 'En cours', tone: 'info' },
  ready: { label: 'Prêt', tone: 'success' },
  failed: { label: 'En échec', tone: 'danger' },
};
export const INVITATION_STATUS: Record<InvitationStatus, StatusPresentation> = {
  not_sent: { label: 'Non envoyée', tone: 'neutral' },
  pending: { label: 'En attente', tone: 'info' },
  revoked: { label: 'Révoquée', tone: 'neutral' },
  accepted: { label: 'Acceptée', tone: 'success' },
  expired: { label: 'Expirée', tone: 'warning' },
};
