import type { OrganizationStatus } from '../organizations/organization.model';
import type { CatalogModule } from '../catalog/catalog-module.model';
import {
  compareVersions,
  dependencyIssues,
  MODULE_VERSION_PATTERN,
} from '../catalog/catalog.rules';
import type { DataAccessMode } from '../../../core/services/data-access-mode';
import { moduleCommercialIssues } from '../catalog/module-commercial-policy';
import type { License, LicenseCommand, LicenseInformation, LicenseStatus } from './license.model';

export function isCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > '9999-12-31')
    return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function daysBetween(start: string, end: string): number {
  return Math.round(
    (Date.parse(`${end}T00:00:00.000Z`) - Date.parse(`${start}T00:00:00.000Z`)) / 86_400_000,
  );
}
export function addDays(date: string, count: number): string {
  return new Date(Date.parse(`${date}T00:00:00.000Z`) + count * 86_400_000)
    .toISOString()
    .slice(0, 10);
}
export function licenseStatus(license: License, today: string): LicenseStatus {
  if (license.state === 'draft') return 'draft';
  if (today > license.endDate) return 'expired';
  if (license.state === 'suspended') return 'suspended';
  if (today < license.startDate) return 'scheduled';
  return daysBetween(today, license.endDate) <= 30 ? 'expiring' : 'active';
}
export class LicenseValidationError extends Error {
  constructor(readonly issues: readonly string[]) {
    super(issues.join(' '));
    this.name = 'LicenseValidationError';
  }
}
/** Contrôle de configuration : les brouillons peuvent préparer des modules non publiés. */
export function configurationIssues(
  information: LicenseInformation,
  modules: readonly CatalogModule[],
): readonly string[] {
  const issues: string[] = [];
  if (!information.organizationId) issues.push('Choisissez une organisation.');
  if (!isCivilDate(information.startDate) || !isCivilDate(information.endDate))
    issues.push('Renseignez des dates civiles valides entre 1900 et 9999.');
  else if (information.endDate < information.startDate)
    issues.push('La date de fin doit être postérieure ou égale à la date de début.');
  if (information.conditions.length > 3000)
    issues.push('Les conditions et notes sont limitées à 3 000 caractères.');
  const selected = new Set(information.moduleIds);
  const byId = new Map(modules.map((module) => [module.id, module]));
  if (selected.size !== information.moduleIds.length)
    issues.push('La sélection contient un module en double.');
  for (const id of selected)
    if (!byId.has(id)) issues.push(`Le module ${id} n’existe plus dans le catalogue.`);
  const base = modules.filter((module) => module.systemDefined && module.category === 'base');
  if (base.length !== 4)
    issues.push(
      'Le socle commercial initial de quatre modules doit être disponible dans le référentiel.',
    );
  for (const module of base)
    if (!selected.has(module.id))
      issues.push(`${module.code} est inclus dans le socle commercial et doit être sélectionné.`);
  const visited = new Set<string>();
  const visit = (id: string): void => {
    if (visited.has(id)) return;
    visited.add(id);
    const module = byId.get(id);
    if (!module) return;
    for (const dependency of module.dependencies) {
      const target = byId.get(dependency.moduleId);
      if (!target) issues.push(`${module.code} référence un prérequis inexistant.`);
      else {
        if (!selected.has(target.id))
          issues.push(
            `${module.code} nécessite ${target.code} : ajoutez ce prérequis à la sélection.`,
          );
        if (
          dependency.minimumVersion &&
          (!MODULE_VERSION_PATTERN.test(dependency.minimumVersion) ||
            !MODULE_VERSION_PATTERN.test(target.version) ||
            compareVersions(target.version, dependency.minimumVersion) < 0)
        )
          issues.push(
            `La version de ${target.code} ne satisfait pas le prérequis de ${module.code}.`,
          );
        visit(target.id);
      }
    }
  };
  for (const id of selected) visit(id);
  const reachable = modules.filter((module) => visited.has(module.id));
  for (const message of dependencyIssues(reachable)) issues.push(message);
  return [...new Set(issues)];
}
export function eligibilityIssues(
  information: LicenseInformation,
  modules: readonly CatalogModule[],
  mode: DataAccessMode = 'api',
): readonly string[] {
  const issues = [...configurationIssues(information, modules)];
  for (const id of information.moduleIds) {
    const module = modules.find((item) => item.id === id);
    if (module) issues.push(...moduleCommercialIssues(module, mode));
  }
  return [...new Set(issues)];
}
export function actionIssues(
  license: License,
  command: LicenseCommand,
  today: string,
  modules: readonly CatalogModule[],
  mode: DataAccessMode = 'api',
): readonly string[] {
  const issues: string[] = [];
  if (command.expectedRevision !== license.revision)
    issues.push('Le dossier a été modifié depuis son ouverture. Rechargez-le avant de réessayer.');
  if (!command.reason.trim() || command.reason.length > 500)
    issues.push('Renseignez un motif de 1 à 500 caractères.');
  if (command.action === 'issue') {
    if (license.state !== 'draft') issues.push('Seul un brouillon peut être émis.');
    if (license.endDate < today) issues.push('Cette période est déjà terminée.');
  } else if (command.action === 'suspend') {
    if (license.state !== 'issued' || license.endDate < today)
      issues.push('Seule une licence émise et non expirée peut être suspendue.');
  } else if (command.action === 'reactivate') {
    if (license.state !== 'suspended') issues.push('Cette licence n’est pas suspendue.');
    if (license.endDate < today) issues.push('La licence expirée doit d’abord être renouvelée.');
  } else if (command.action === 'renew') {
    if (license.state === 'draft')
      issues.push('Modifiez les dates du brouillon avant son émission.');
    if (
      !command.endDate ||
      !isCivilDate(command.endDate) ||
      command.endDate <= license.endDate ||
      command.endDate < today
    ) {
      issues.push(
        'La nouvelle échéance doit être valide, ultérieure à l’échéance actuelle et non passée.',
      );
    }
  } else issues.push('Opération inconnue.');
  if (command.action !== 'suspend') issues.push(...eligibilityIssues(license, modules, mode));
  return [...new Set(issues)];
}

/** L’archive conserve le dossier commercial, mais ferme ses opérations d’écriture. */
export function organizationLicenseIssues(
  org: { readonly status: OrganizationStatus } | undefined,
): readonly string[] {
  return org?.status === 'archived'
    ? ['Restaurez le dossier de l’organisation avant de modifier sa licence.']
    : [];
}
