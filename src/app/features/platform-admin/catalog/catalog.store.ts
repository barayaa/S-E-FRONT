import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, tap } from 'rxjs';
import type {
  CatalogModule,
  DevelopmentStatus,
  ModuleCategory,
  ModuleInformation,
  PublicationStatus,
  TechnicalAvailability,
} from './catalog-module.model';
import { ModuleCommercialPolicy, commercialState } from './module-commercial-policy';
import type { DataAccessMode } from '../../../core/services/data-access-mode';
import { CATALOG_REPOSITORY } from './catalog.repository';

export interface CatalogFilters {
  readonly search: string;
  readonly category: ModuleCategory | '';
  readonly development: DevelopmentStatus | '';
  readonly publication: PublicationStatus | '';
  readonly availability: TechnicalAvailability | '';
}
export function filterCatalog(
  modules: readonly CatalogModule[],
  filters: CatalogFilters,
  mode: DataAccessMode = 'api',
): readonly CatalogModule[] {
  const normalize = (value: string): string =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('fr')
      .trim();
  const search = normalize(filters.search);
  return modules.filter(
    (item) =>
      (!search ||
        normalize(
          `${item.code} ${item.name} ${item.description} ${item.features.join(' ')}`,
        ).includes(search)) &&
      (!filters.category || item.category === filters.category) &&
      (!filters.development || item.development === filters.development) &&
      (!filters.publication || commercialState(item, mode).publication === filters.publication) &&
      (!filters.availability || item.availability === filters.availability),
  );
}
@Injectable({ providedIn: 'root' })
export class CatalogStore {
  readonly commercial = inject(ModuleCommercialPolicy);
  private readonly repository = inject(CATALOG_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  private readonly records = signal<readonly CatalogModule[]>([]);
  private revision = 0;
  private readonly writeRevisions = new Map<string, number>();
  readonly modules = computed(() =>
    [...this.records()].sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true })),
  );
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal('');
  readonly summary = computed(() => ({
    total: this.modules().length,
    base: this.modules().filter((item) => item.category === 'base').length,
    complementary: this.modules().filter((item) => item.category === 'complementary').length,
    published: this.modules().filter(
      (item) => this.commercial.state(item).publication === 'published',
    ).length,
    available: this.modules().filter((item) => item.availability === 'validated').length,
  }));
  load(force = false): void {
    if (this.loading() || (this.loaded() && !force)) return;
    const revisionAtStart = this.revision;
    this.loading.set(true);
    this.error.set('');
    this.repository
      .list()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (records) => {
          const recent = this.records().filter(
            (item) => (this.writeRevisions.get(item.id) ?? 0) > revisionAtStart,
          );
          this.records.set([
            ...new Map([...records, ...recent].map((item) => [item.id, item])).values(),
          ]);
          this.loaded.set(true);
        },
        error: () =>
          this.error.set('Impossible de charger le catalogue. Réessayez dans quelques instants.'),
      });
  }
  find(id: string): CatalogModule | undefined {
    return this.records().find((item) => item.id === id);
  }
  byCode(code: string): CatalogModule | undefined {
    return this.records().find((item) => item.code === code);
  }
  create(information: ModuleInformation): Observable<CatalogModule> {
    return this.repository.create(information).pipe(tap((item) => this.upsert(item)));
  }
  update(id: string, information: ModuleInformation): Observable<CatalogModule> {
    return this.repository.update(id, information).pipe(tap((item) => this.upsert(item)));
  }
  private upsert(module: CatalogModule): void {
    this.writeRevisions.set(module.id, ++this.revision);
    this.records.update((records) => [...records.filter((item) => item.id !== module.id), module]);
  }
}
