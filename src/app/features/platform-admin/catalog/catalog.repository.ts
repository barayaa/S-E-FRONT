import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, defer, map, of, timer } from 'rxjs';
import type { CatalogModule, ModuleInformation } from './catalog-module.model';
import { assertDemoAdapter } from '../../../core/services/data-access-mode';
import { createCatalogFixtures } from './catalog.data';
import { CatalogValidationError, moduleIssues, normalizeModuleCode } from './catalog.rules';

export interface CatalogRepository {
  list(): Observable<readonly CatalogModule[]>;
  create(information: ModuleInformation): Observable<CatalogModule>;
  update(id: string, information: ModuleInformation): Observable<CatalogModule>;
}
/** Copie explicite des seules métadonnées modifiables. Aucune déclaration de disponibilité par formulaire. */
function copyInformation(value: ModuleInformation): ModuleInformation {
  return {
    code: normalizeModuleCode(value.code),
    name: value.name.trim(),
    description: value.description.trim(),
    objectives: value.objectives.trim(),
    category: value.category,
    version: value.version.trim(),
    features: value.features.map((item) => item.trim()),
    icon: value.icon,
    dependencies: value.dependencies.map((item) => ({
      moduleId: item.moduleId,
      minimumVersion: item.minimumVersion.trim(),
      validation: 'proposed',
    })),
    interactions: value.interactions.map((item) => ({
      moduleId: item.moduleId,
      direction: item.direction,
      description: item.description.trim(),
      validation: 'proposed',
    })),
  };
}
@Injectable({ providedIn: 'root' })
export class InMemoryCatalogRepository implements CatalogRepository {
  private records = createCatalogFixtures();
  private nextId = 11;
  constructor() {
    assertDemoAdapter();
  }
  list(): Observable<readonly CatalogModule[]> {
    return timer(120).pipe(map(() => this.records));
  }
  create(value: ModuleInformation): Observable<CatalogModule> {
    return defer(() => {
      const information = copyInformation(value);
      const id = `MOD-${String(this.nextId).padStart(3, '0')}`;
      this.assertValid(information, id);
      const now = new Date().toISOString();
      const module: CatalogModule = {
        ...information,
        id,
        development: 'declared',
        availability: 'unavailable',
        publication: 'unpublished',
        permissions: [],
        demoCommercial: { available: false, publication: 'unpublished' },
        systemDefined: false,
        createdAt: now,
        updatedAt: now,
        history: [
          {
            id: `${id}-created`,
            date: now,
            title: 'Module déclaré',
            detail: 'Informations générales enregistrées.',
          },
        ],
      };
      this.nextId++;
      this.records = [...this.records, module];
      return of(module);
    });
  }
  update(id: string, value: ModuleInformation): Observable<CatalogModule> {
    return defer(() => {
      const previous = this.records.find((item) => item.id === id);
      if (!previous) throw new Error('Module introuvable.');
      const information = copyInformation(value);
      this.assertValid(information, id);
      const now = new Date().toISOString();
      const dependencyChanged =
        JSON.stringify(previous.dependencies) !== JSON.stringify(information.dependencies);
      const module: CatalogModule = {
        ...previous,
        ...information,
        updatedAt: now,
        history: [
          {
            id: `${id}-edit-${previous.history.length}`,
            date: now,
            title: dependencyChanged
              ? 'Prérequis proposés mis à jour'
              : 'Informations du module modifiées',
            detail: 'Informations du module mises à jour.',
          },
          ...previous.history,
        ],
      };
      this.records = this.records.map((item) => (item.id === id ? module : item));
      return of(module);
    });
  }
  private assertValid(information: ModuleInformation, id: string): void {
    const issues = moduleIssues(information, id, this.records);
    if (issues.length) throw new CatalogValidationError(issues);
  }
}
export const CATALOG_REPOSITORY = new InjectionToken<CatalogRepository>('CatalogRepository', {
  providedIn: 'root',
  factory: () => inject(InMemoryCatalogRepository),
});
