import { Injectable, inject } from '@angular/core';
import { DATA_ACCESS_MODE, type DataAccessMode } from '../../../core/services/data-access-mode';
import { PUBLICATION_STATUS, type CatalogModule } from './catalog-module.model';

/** La même politique est utilisée par les formulaires, stores et adaptateurs mémoire. */
export function commercialState(module: CatalogModule, mode: DataAccessMode) {
  return mode === 'demo'
    ? module.demoCommercial
    : {
        available: module.development === 'tested' && module.availability === 'validated',
        publication: module.publication,
      };
}
export function moduleCommercialIssues(
  module: CatalogModule,
  mode: DataAccessMode,
): readonly string[] {
  const state = commercialState(module, mode);
  const issues: string[] = [];
  if (!state.available || state.publication !== 'published')
    issues.push(
      mode === 'demo'
        ? `${module.code} n’est pas disponible et publié dans le catalogue.`
        : `${module.code} n’est pas testé, disponible et publié commercialement.`,
    );
  // Les propositions restent visibles, mais ne nécessitent pas une validation backend pour tester la démo.
  // Graphe, références, versions et sélection des prérequis sont toujours contrôlés dans les règles métier.
  if (
    mode !== 'demo' &&
    module.dependencies.some((dependency) => dependency.validation !== 'confirmed')
  )
    issues.push(`Les prérequis de ${module.code} restent des propositions à valider.`);
  return issues;
}
@Injectable({ providedIn: 'root' })
export class ModuleCommercialPolicy {
  readonly mode = inject(DATA_ACCESS_MODE);
  readonly contextLabel = 'Publication commerciale';
  readonly publishedCountLabel = 'publiés';
  state(module: CatalogModule) {
    return commercialState(module, this.mode);
  }
  publicationBadge(module: CatalogModule) {
    const status = PUBLICATION_STATUS[this.state(module).publication];
    return { ...status, label: status.label };
  }
  availabilityLabel(module: CatalogModule): string {
    return this.state(module).available ? 'Disponible' : 'Non disponible commercialement';
  }
  issues(module: CatalogModule): readonly string[] {
    return moduleCommercialIssues(module, this.mode);
  }
}
