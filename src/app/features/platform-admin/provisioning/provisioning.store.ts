import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, tap } from 'rxjs';
import { CatalogStore } from '../catalog/catalog.store';
import { OrganizationStore } from '../organizations/organization.store';
import { PROVISIONING_REPOSITORY } from './provisioning.repository';
import { provisioningIssues } from './provisioning.rules';
import {
  provisioningProgress,
  type ProvisioningCommand,
  type ProvisioningOperation,
  type ProvisioningResult,
} from './provisioning.model';

@Injectable({ providedIn: 'root' })
export class ProvisioningStore {
  private readonly repository = inject(PROVISIONING_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  readonly organizations = inject(OrganizationStore);
  readonly catalog = inject(CatalogStore);
  private readonly records = signal<readonly ProvisioningOperation[]>([]);
  private revision = 0;
  private readonly writes = new Map<string, number>();
  readonly operations = computed(() =>
    [...this.records()].sort(
      (a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id),
    ),
  );
  readonly manualProgress = this.repository.manualProgress;
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal('');
  readonly busy = computed(
    () =>
      this.loading() ||
      this.organizations.loading() ||
      this.organizations.licenseStore.loading() ||
      this.catalog.loading(),
  );
  readonly dataError = computed(
    () =>
      this.error() ||
      this.organizations.error() ||
      this.organizations.licenseStore.error() ||
      this.catalog.error(),
  );
  readonly running = computed(
    () => this.operations().filter((operation) => operation.status === 'running').length,
  );
  readonly failed = computed(
    () => this.operations().filter((operation) => operation.status === 'failed').length,
  );
  constructor() {
    this.organizations.load();
    this.catalog.load();
    this.repository.changes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.accept(result));
    this.load();
  }
  load(force = false): void {
    if (this.loading() || (this.loaded() && !force)) return;
    const revision = this.revision;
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
            (item) => (this.writes.get(item.id) ?? 0) > revision,
          );
          this.records.set([
            ...new Map([...records, ...recent].map((item) => [item.id, item])).values(),
          ]);
          this.loaded.set(true);
        },
        error: () => this.error.set('Impossible de charger les opérations. Réessayez.'),
      });
  }
  refresh(): void {
    this.organizations.load(true);
    this.catalog.load(true);
    this.load(true);
  }
  find(id: string): ProvisioningOperation | undefined {
    return this.records().find((item) => item.id === id);
  }
  forOrganization(id: string): ProvisioningOperation | undefined {
    return this.records().find((item) => item.organizationId === id);
  }
  progress = provisioningProgress;
  issues(command: ProvisioningCommand): readonly string[] {
    const org = this.organizations.find(command.organizationId);
    const licenses = this.organizations.licenseStore;
    return provisioningIssues(
      org,
      licenses.forOrganization(command.organizationId),
      this.catalog.modules(),
      this.forOrganization(command.organizationId),
      command,
      licenses.clock.today(),
      licenses.commercial.mode,
      this.manualProgress,
    );
  }
  execute(command: ProvisioningCommand): Observable<ProvisioningResult> {
    return this.repository.execute(command).pipe(tap((result) => this.accept(result)));
  }
  private accept(result: ProvisioningResult): void {
    if (this.find(result.operation.id)?.revision !== result.operation.revision) {
      this.writes.set(result.operation.id, ++this.revision);
      this.records.update((records) => [
        ...records.filter((item) => item.id !== result.operation.id),
        result.operation,
      ]);
    }
    this.organizations.acceptProvisioningResult(result.organization);
  }
}
