import type { DataAccessMode } from '../../../../core/services/data-access-mode';
import type { CatalogModule } from '../../catalog/catalog-module.model';
import type { License } from '../../licenses/license.model';
import { eligibilityIssues, licenseStatus } from '../../licenses/license.rules';
import {
  centralInvitationStatus,
  type CentralInvitation,
} from '../../invitations/invitation/invitation.model';
import type { Organization, OrganizationStatus } from '../organization.model';

export type OrganizationLifecycleAction = 'suspend' | 'reactivate' | 'archive' | 'restore';
export interface OrganizationLifecycleCommand {
  readonly action: OrganizationLifecycleAction;
  readonly organizationId: string;
  readonly expectedHistoryLength: number;
  readonly expectedStatus: OrganizationStatus;
  readonly expectedLicenseRevision: number;
  readonly expectedInvitationRevision: number;
  readonly reason: string;
  readonly confirmationId?: string;
}
/** Conditions locales conservatrices et provisoires, à harmoniser avec Spring Boot. */
export function organizationLifecycleIssues(
  org: Organization | undefined,
  license: License | undefined,
  invitation: CentralInvitation | undefined,
  modules: readonly CatalogModule[],
  command: OrganizationLifecycleCommand,
  now: string,
  mode: DataAccessMode = 'api',
): readonly string[] {
  if (!org || org.id !== command.organizationId) return ['Organisation introuvable.'];
  const issues: string[] = [];
  if (!command.reason.trim() || command.reason.length > 500)
    issues.push('Renseignez un motif de 1 à 500 caractères.');
  if (
    org.history.length !== command.expectedHistoryLength ||
    org.status !== command.expectedStatus ||
    (license?.revision ?? 0) !== command.expectedLicenseRevision ||
    (invitation?.revision ?? 0) !== command.expectedInvitationRevision
  )
    issues.push('Le dossier a changé. Actualisez avant de confirmer.');
  switch (command.action) {
    case 'suspend':
      if (org.status !== 'active')
        issues.push('Seule une organisation active peut être suspendue.');
      break;
    case 'reactivate':
      if (org.status !== 'suspended')
        issues.push('Seule une organisation suspendue peut être réactivée.');
      if (org.provisioning !== 'ready') issues.push('L’environnement doit être prêt.');
      if (
        org.invitation !== 'accepted' ||
        invitation?.state !== 'accepted' ||
        !invitation.setupCompletedAt ||
        !invitation.identityId
      )
        issues.push(
          'L’administrateur principal doit avoir accepté son invitation et configuré son compte.',
        );
      if (
        !license ||
        license.organizationId !== org.id ||
        !['active', 'expiring'].includes(licenseStatus(license, now.slice(0, 10)))
      )
        issues.push('Une licence émise et actuellement valide est nécessaire.');
      if (license) issues.push(...eligibilityIssues(license, modules, mode));
      break;
    case 'archive':
      if (!['preparing', 'suspended'].includes(org.status))
        issues.push('Suspendez l’organisation avant de l’archiver.');
      if (org.provisioning === 'running')
        issues.push('La préparation de l’environnement est encore en cours.');
      if (
        license &&
        ['active', 'expiring', 'scheduled'].includes(licenseStatus(license, now.slice(0, 10)))
      )
        issues.push('La licence est encore active ou à venir. Suspendez-la avant l’archivage.');
      if (
        (invitation && centralInvitationStatus(invitation, now) === 'pending') ||
        (!invitation && org.invitation === 'pending')
      )
        issues.push('Révoquez l’invitation encore en attente avant l’archivage.');
      if (command.confirmationId?.trim() !== org.id)
        issues.push(`Saisissez ${org.id} pour confirmer l’archivage.`);
      break;
    case 'restore':
      if (org.status !== 'archived')
        issues.push('Seule une organisation archivée peut être restaurée.');
      if (
        !org.lifecycle?.statusBeforeArchive ||
        !['preparing', 'suspended'].includes(org.lifecycle.statusBeforeArchive)
      )
        issues.push('L’état de reprise du dossier n’est pas connu.');
      break;
    default:
      issues.push('Opération administrative inconnue.');
  }
  return [...new Set(issues)];
}
