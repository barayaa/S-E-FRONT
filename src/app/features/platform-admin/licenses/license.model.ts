import type { StatusTone } from '../../../shared/components/status-badge/status-badge.component';

/** Valeurs provisoires. Une licence commerciale n'est ni un droit utilisateur ni un tenant actif. */
export type LicenseState = 'draft' | 'issued' | 'suspended';
export type LicenseStatus = 'draft' | 'scheduled' | 'active' | 'expiring' | 'suspended' | 'expired';
export type LicenseAction = 'issue' | 'suspend' | 'reactivate' | 'renew';
export interface LicenseInformation {
  readonly organizationId: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly moduleIds: readonly string[];
  readonly conditions: string;
}
export interface LicenseSnapshot extends LicenseInformation {
  readonly state: LicenseState;
}
export interface LicenseEvent {
  readonly id: string;
  readonly date: string;
  readonly title: string;
  readonly detail: string;
  readonly before?: LicenseSnapshot;
  readonly after: LicenseSnapshot;
}
export interface License extends LicenseInformation {
  readonly id: string;
  readonly revision: number;
  readonly state: LicenseState;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly legacySample: boolean;
  readonly history: readonly LicenseEvent[];
}
export interface LicenseCommand {
  readonly action: LicenseAction;
  readonly reason: string;
  readonly endDate?: string;
  readonly expectedRevision: number;
}
export const LICENSE_STATUSES: Record<
  LicenseStatus,
  { readonly label: string; readonly tone: StatusTone }
> = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  scheduled: { label: 'À venir', tone: 'info' },
  active: { label: 'Active', tone: 'success' },
  expiring: { label: 'À échéance', tone: 'warning' },
  suspended: { label: 'Suspendue', tone: 'warning' },
  expired: { label: 'Expirée', tone: 'danger' },
};
export const LICENSE_ACTION_LABELS: Record<LicenseAction, string> = {
  issue: 'Émettre la licence',
  suspend: 'Suspendre la licence',
  reactivate: 'Réactiver la licence',
  renew: 'Prolonger la validité',
};
