import type { DataAccessMode } from '../../../../core/services/data-access-mode';
import type { CatalogModule } from '../../catalog/catalog-module.model';
import type { License } from '../../licenses/license.model';
import { eligibilityIssues, licenseStatus } from '../../licenses/license.rules';
import type { Organization } from '../organization.model';

export type OpeningAction =
  | 'request_provisioning'
  | 'confirm_environment'
  | 'invite'
  | 'accept_invitation'
  | 'activate';
export interface OpeningCommand {
  readonly action: OpeningAction;
  readonly expectedHistoryLength: number;
  readonly expectedLicenseRevision: number;
  readonly administrator?: { readonly name: string; readonly email: string };
}
/** Hypothèses de parcours, sans valeur d'autorisation serveur. */
export function openingIssues(
  org: Organization,
  license: License | undefined,
  modules: readonly CatalogModule[],
  today: string,
  command: OpeningCommand,
  mode: DataAccessMode = 'api',
): readonly string[] {
  const issues: string[] = [];
  if (org.status !== 'preparing')
    issues.push('Seule une organisation en préparation peut poursuivre son ouverture.');
  if (
    org.history.length !== command.expectedHistoryLength ||
    license?.revision !== command.expectedLicenseRevision
  )
    issues.push('Le dossier a changé. Actualisez le parcours avant de réessayer.');
  if (!license || license.organizationId !== org.id)
    issues.push('Configurez une licence pour cette organisation.');
  else {
    if (!['active', 'expiring'].includes(licenseStatus(license, today)))
      issues.push('Une licence émise et actuellement valide est nécessaire.');
    issues.push(...eligibilityIssues(license, modules, mode));
  }
  switch (command.action) {
    case 'request_provisioning':
      if (org.provisioning !== 'not_started')
        issues.push('Une préparation a déjà été demandée. Consultez son état.');
      break;
    case 'confirm_environment':
      if (org.provisioning !== 'running')
        issues.push('La préparation doit être en cours avant confirmation.');
      break;
    case 'invite': {
      if (org.provisioning !== 'ready')
        issues.push('L’environnement doit être prêt avant l’invitation.');
      if (org.invitation !== 'not_sent')
        issues.push('Une invitation existe déjà pour cette organisation.');
      const admin = command.administrator;
      if (!admin?.name.trim() || admin.name.length > 120)
        issues.push('Renseignez le nom de l’administrateur (120 caractères maximum).');
      if (
        !admin?.email ||
        admin.email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(admin.email)
      )
        issues.push('Renseignez une adresse électronique valide pour l’administrateur.');
      break;
    }
    case 'accept_invitation':
      if (org.provisioning !== 'ready' || org.invitation !== 'pending' || !org.administrator)
        issues.push('Une invitation en attente et un environnement prêt sont nécessaires.');
      break;
    case 'activate':
      if (org.provisioning !== 'ready') issues.push('L’environnement n’est pas encore prêt.');
      if (org.invitation !== 'accepted')
        issues.push('L’invitation de l’administrateur doit être acceptée.');
      break;
    default:
      issues.push('Opération d’ouverture inconnue.');
  }
  return [...new Set(issues)];
}
export function openingStep(org: Organization, license: License | undefined): number {
  if (!license || license.state === 'draft') return 1;
  if (org.provisioning !== 'ready') return 2;
  return 3;
}
