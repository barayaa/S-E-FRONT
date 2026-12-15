import type { DataAccessMode } from '../../../../core/services/data-access-mode';
import type { CatalogModule } from '../../catalog/catalog-module.model';
import type { License } from '../../licenses/license.model';
import { eligibilityIssues, licenseStatus } from '../../licenses/license.rules';
import type { Organization } from '../../organizations/organization.model';
import {
  centralInvitationStatus,
  type CentralInvitation,
  type CentralInvitationCommand,
} from './invitation.model';

export function invitationReadiness(
  org: Organization | undefined,
  license: License | undefined,
  modules: readonly CatalogModule[],
  today: string,
  mode: DataAccessMode = 'api',
): readonly string[] {
  if (!org) return ['Organisation introuvable.'];
  const issues: string[] = [];
  if (org.status !== 'preparing') issues.push('L’organisation doit être en préparation.');
  if (org.provisioning !== 'ready') issues.push('L’environnement doit être prêt.');
  if (
    !license ||
    license.organizationId !== org.id ||
    !['active', 'expiring'].includes(licenseStatus(license, today))
  )
    issues.push('Une licence émise et actuellement valide est nécessaire.');
  if (license) issues.push(...eligibilityIssues(license, modules, mode));
  return issues;
}
export function centralInvitationIssues(
  org: Organization | undefined,
  license: License | undefined,
  modules: readonly CatalogModule[],
  invitation: CentralInvitation | undefined,
  command: CentralInvitationCommand,
  now: string,
  mode: DataAccessMode = 'api',
): readonly string[] {
  if (!org || org.id !== command.organizationId) return ['Organisation introuvable.'];
  const issues: string[] = [];
  if (!command.reason.trim() || command.reason.length > 500)
    issues.push('Renseignez un motif de 1 à 500 caractères.');
  if (
    (invitation?.revision ?? 0) !== command.expectedRevision ||
    org.history.length !== command.expectedOrganizationHistoryLength ||
    (license?.revision ?? 0) !== command.expectedLicenseRevision
  )
    issues.push('Le dossier a changé. Actualisez avant de confirmer.');
  if (command.action !== 'revoke')
    issues.push(...invitationReadiness(org, license, modules, now.slice(0, 10), mode));
  switch (command.action) {
    case 'create':
      if (invitation || org.invitation !== 'not_sent')
        issues.push('Une invitation existe déjà. Ouvrez son dossier.');
      if (!command.recipient?.name.trim() || command.recipient.name.length > 120)
        issues.push('Renseignez un nom de 1 à 120 caractères.');
      if (
        !command.recipient?.email ||
        command.recipient.email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(command.recipient.email)
      )
        issues.push('Renseignez une adresse électronique valide.');
      break;
    case 'resend':
      if (!invitation || invitation.state === 'accepted')
        issues.push('Seule une invitation non acceptée peut être renouvelée.');
      break;
    case 'revoke':
      if (org.status === 'archived')
        issues.push('Restaurez le dossier avant de modifier l’invitation.');
      if (!invitation || !['pending', 'expired'].includes(centralInvitationStatus(invitation, now)))
        issues.push('Cette invitation ne peut plus être révoquée.');
      break;
    case 'activate':
      if (
        invitation?.state !== 'accepted' ||
        !invitation.setupCompletedAt ||
        !invitation.identityId
      )
        issues.push('L’invitation doit être acceptée et le compte configuré.');
      if (org.invitation !== 'accepted') issues.push('L’état de l’invitation n’est pas confirmé.');
      break;
    default:
      issues.push('Opération inconnue.');
  }
  return [...new Set(issues)];
}
