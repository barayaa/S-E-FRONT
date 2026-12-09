import type { DataAccessMode } from '../../../core/services/data-access-mode';
import type { CatalogModule } from '../catalog/catalog-module.model';
import type { License } from '../licenses/license.model';
import { eligibilityIssues, licenseStatus } from '../licenses/license.rules';
import type { Organization } from '../organizations/organization.model';
import {
  PROVISIONING_FAILURES,
  PROVISIONING_FAILURE_STEP,
  type ProvisioningCommand,
  type ProvisioningOperation,
} from './provisioning.model';

export function provisioningIssues(
  org: Organization | undefined,
  license: License | undefined,
  modules: readonly CatalogModule[],
  operation: ProvisioningOperation | undefined,
  command: ProvisioningCommand,
  today: string,
  mode: DataAccessMode = 'api',
  manualProgress = false,
): readonly string[] {
  if (!org || org.id !== command.organizationId) return ['L’organisation est introuvable.'];
  const issues: string[] = [];
  if (!command.reason.trim() || command.reason.length > 500)
    issues.push('Renseignez un motif de 1 à 500 caractères.');
  if (
    org.history.length !== command.expectedOrganizationHistoryLength ||
    (license?.revision ?? 0) !== command.expectedLicenseRevision ||
    (command.expectedRevision !== undefined &&
      (operation?.revision ?? 0) !== command.expectedRevision)
  )
    issues.push('La configuration a changé. Actualisez le dossier avant de confirmer.');
  if (org.status !== 'preparing')
    issues.push('Cette organisation ne relève plus du parcours de préparation initiale.');
  if (command.action !== 'fail') {
    if (
      !license ||
      license.organizationId !== org.id ||
      !['active', 'expiring'].includes(licenseStatus(license, today))
    )
      issues.push('Une licence émise et actuellement valide est nécessaire.');
    if (license) issues.push(...eligibilityIssues(license, modules, mode));
  }
  if (['advance', 'complete', 'fail'].includes(command.action) && !manualProgress)
    issues.push('La progression est pilotée par le service de provisionnement.');
  switch (command.action) {
    case 'request':
      if (operation || org.provisioning !== 'not_started')
        issues.push('Une opération existe déjà. Consultez-la plutôt que recréer l’environnement.');
      break;
    case 'retry':
      if (operation?.status !== 'failed' || org.provisioning !== 'failed')
        issues.push('Seule une opération en échec peut être relancée.');
      break;
    case 'advance':
    case 'complete':
    case 'fail':
      if (operation?.status !== 'running' || org.provisioning !== 'running')
        issues.push('L’opération doit être en cours.');
      if (!operation?.steps.some((step) => step.status === 'running'))
        issues.push('Aucune étape en cours à traiter.');
      if (
        command.action === 'fail' &&
        (!command.failureCode || !(command.failureCode in PROVISIONING_FAILURES))
      )
        issues.push('Choisissez une catégorie d’erreur.');
      else if (
        command.action === 'fail' &&
        PROVISIONING_FAILURE_STEP[command.failureCode!] !==
          operation?.steps.find((step) => step.status === 'running')?.key
      )
        issues.push('La catégorie d’erreur ne correspond pas à l’étape en cours.');
      break;
    default:
      issues.push('Opération inconnue.');
  }
  return [...new Set(issues)];
}
