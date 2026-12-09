import type { CatalogModule, ModuleInformation } from './catalog-module.model';
import { MODULE_ICONS } from './catalog-module.model';

export const MODULE_CODE_PATTERN = /^[A-Z][A-Z0-9_-]{1,19}$/;
/** Version déclarée simple x.y.z ; pas de plages ni de préversions dans cette tranche. */
export const MODULE_VERSION_PATTERN = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
export const normalizeModuleCode = (value: string): string => value.trim().toUpperCase();
export function compareVersions(left: string, right: string): number {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < 3; index++) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference) return Math.sign(difference);
  }
  return 0;
}
export interface CatalogIssue {
  readonly field: keyof ModuleInformation;
  readonly message: string;
}
export class CatalogValidationError extends Error {
  constructor(readonly issues: readonly CatalogIssue[]) {
    super(issues.map((issue) => issue.message).join(' '));
    this.name = 'CatalogValidationError';
  }
}

/** Contrôles locaux de conception. Les interactions facultatives ne participent pas au graphe obligatoire. */
export function dependencyIssues(
  modules: readonly Pick<CatalogModule, 'id' | 'code' | 'category' | 'version' | 'dependencies'>[],
): readonly string[] {
  const errors = new Set<string>();
  const byId = new Map(modules.map((item) => [item.id, item]));
  for (const module of modules) {
    const seen = new Set<string>();
    for (const dependency of module.dependencies) {
      const target = byId.get(dependency.moduleId);
      if (dependency.moduleId === module.id)
        errors.add(`${module.code} ne peut pas dépendre de lui-même.`);
      if (!target)
        errors.add(
          dependency.moduleId
            ? `${module.code} référence un module inexistant (${dependency.moduleId}).`
            : 'Sélectionnez un module pour chaque prérequis.',
        );
      if (seen.has(dependency.moduleId))
        errors.add(`${module.code} contient un prérequis en double.`);
      seen.add(dependency.moduleId);
      if (dependency.minimumVersion && !MODULE_VERSION_PATTERN.test(dependency.minimumVersion))
        errors.add(`La version minimale de ${module.code} doit respecter le format x.y.z.`);
      if (
        target &&
        dependency.minimumVersion &&
        MODULE_VERSION_PATTERN.test(dependency.minimumVersion) &&
        MODULE_VERSION_PATTERN.test(target.version) &&
        compareVersions(target.version, dependency.minimumVersion) < 0
      ) {
        errors.add(
          `${module.code} requiert ${target.code} en version ${dependency.minimumVersion} au minimum ; sa version déclarée est ${target.version}.`,
        );
      }
    }
  }
  const completed = new Set<string>();
  const visiting: string[] = [];
  const visit = (id: string): void => {
    const cycleStart = visiting.indexOf(id);
    if (cycleStart >= 0) {
      const cycle = [...visiting.slice(cycleStart), id]
        .map((key) => byId.get(key)?.code ?? key)
        .join(' vers ');
      errors.add(`Dépendance circulaire : ${cycle}.`);
      return;
    }
    if (completed.has(id)) return;
    visiting.push(id);
    for (const dependency of byId.get(id)?.dependencies ?? [])
      if (byId.has(dependency.moduleId)) visit(dependency.moduleId);
    visiting.pop();
    completed.add(id);
  };
  for (const module of modules) visit(module.id);
  // Le noyau doit rester utilisable sans complément, y compris via un chemin indirect.
  for (const module of modules.filter((item) => item.category === 'base')) {
    const checked = new Set<string>();
    const inspect = (id: string): void => {
      if (checked.has(id)) return;
      checked.add(id);
      for (const dependency of byId.get(id)?.dependencies ?? []) {
        const target = byId.get(dependency.moduleId);
        if (target?.category === 'complementary')
          errors.add(
            `${module.code} est un module de base : il ne peut pas nécessiter le complément ${target.code}.`,
          );
        if (target) inspect(target.id);
      }
    };
    inspect(module.id);
  }
  return [...errors];
}

export function moduleIssues(
  information: ModuleInformation,
  id: string,
  modules: readonly CatalogModule[],
): readonly CatalogIssue[] {
  const issues: CatalogIssue[] = [];
  const add = (field: keyof ModuleInformation, message: string): void => {
    issues.push({ field, message });
  };
  const code = normalizeModuleCode(information.code);
  const previous = modules.find((item) => item.id === id);
  if (!MODULE_CODE_PATTERN.test(code))
    add(
      'code',
      'Le code doit contenir 2 à 20 caractères : lettres majuscules, chiffres, tiret ou soulignement, avec une lettre initiale.',
    );
  if (modules.some((item) => item.id !== id && normalizeModuleCode(item.code) === code))
    add('code', 'Ce code fonctionnel est déjà utilisé.');
  if (previous && code !== previous.code)
    add('code', 'Le code est stable après déclaration et ne peut pas être modifié.');
  if (!information.name.trim() || information.name.length > 120)
    add('name', 'Le nom est obligatoire et limité à 120 caractères.');
  if (!information.description.trim() || information.description.length > 2000)
    add('description', 'La description est obligatoire et limitée à 2 000 caractères.');
  if (!information.objectives.trim() || information.objectives.length > 2000)
    add('objectives', 'Les objectifs sont obligatoires et limités à 2 000 caractères.');
  if (!['base', 'complementary'].includes(information.category))
    add('category', 'Sélectionnez une catégorie valide.');
  if (previous?.systemDefined && previous.category !== information.category)
    add('category', 'La classification des dix modules initiaux est conservée.');
  if (!MODULE_VERSION_PATTERN.test(information.version))
    add('version', 'Utilisez une version x.y.z, sans préversion (ex. : 0.1.0).');
  if (
    !information.features.length ||
    information.features.length > 20 ||
    information.features.some((item) => !item.trim() || item.length > 200)
  )
    add('features', 'Renseignez 1 à 20 fonctionnalités, de 200 caractères maximum chacune.');
  if (!MODULE_ICONS.some((item) => item.value === information.icon))
    add('icon', 'Sélectionnez une icône du catalogue.');
  const candidate = {
    id,
    code,
    category: information.category,
    version: information.version,
    dependencies: information.dependencies,
  };
  const graph = [...modules.filter((item) => item.id !== id), candidate];
  for (const message of dependencyIssues(graph)) add('dependencies', message);
  const relations = new Set<string>();
  for (const interaction of information.interactions) {
    if (interaction.moduleId === id)
      add('interactions', 'Une interaction doit concerner un autre module.');
    if (!modules.some((item) => item.id === interaction.moduleId))
      add('interactions', 'Une interaction référence un module inexistant.');
    if (!['consumes', 'provides'].includes(interaction.direction))
      add('interactions', 'Le sens de l’échange est invalide.');
    if (!interaction.description.trim() || interaction.description.length > 500)
      add('interactions', 'Décrivez chaque interaction en 500 caractères maximum.');
    const key = `${interaction.moduleId}:${interaction.direction}`;
    if (relations.has(key))
      add('interactions', 'Cette interaction est déjà renseignée dans ce sens.');
    relations.add(key);
  }
  return issues;
}

/** Préparation de la future décision de publication, aucune transition disponible ici. */
export function publicationBlockers(
  module: CatalogModule,
  modules: readonly CatalogModule[],
): readonly string[] {
  const reasons: string[] = [];
  if (module.development !== 'tested')
    reasons.push('Le développement et les tests métier ne sont pas attestés.');
  if (module.availability !== 'validated')
    reasons.push('La disponibilité technique de la version n’est pas validée.');
  if (module.dependencies.some((dependency) => dependency.validation !== 'confirmed'))
    reasons.push('Les prérequis obligatoires restent des propositions à valider.');
  if (
    module.dependencies.some((dependency) => {
      const target = modules.find((item) => item.id === dependency.moduleId);
      return !target || target.availability !== 'validated' || target.publication !== 'published';
    })
  )
    reasons.push('Les prérequis ne sont pas tous disponibles, validés et publiés.');
  if (dependencyIssues(modules).length)
    reasons.push('Le graphe des prérequis comporte des incompatibilités.');
  return reasons;
}
