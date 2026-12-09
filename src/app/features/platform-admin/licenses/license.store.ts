import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, tap } from 'rxjs';
import { LICENSE_REPOSITORY } from './license.repository';
import type { License, LicenseCommand, LicenseInformation, LicenseStatus } from './license.model';
import { LicenseClock } from './license.clock';
import { actionIssues, eligibilityIssues } from './license.rules';
import { ModuleCommercialPolicy } from '../catalog/module-commercial-policy';
import type { CatalogModule } from '../catalog/catalog-module.model';
import { daysBetween, licenseStatus } from './license.rules';

@Injectable({ providedIn: 'root' })
export class LicenseStore {
  private readonly repository = inject(LICENSE_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  private readonly records = signal<readonly License[]>([]);
  private revision = 0;
  private readonly writes = new Map<string, number>();
  readonly clock = inject(LicenseClock);
  readonly commercial = inject(ModuleCommercialPolicy);
  readonly licenses = computed(() =>
    [...this.records()].sort(
      (a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id),
    ),
  );
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal('');
  readonly summary = computed(() => {
    const statuses = this.licenses().map((item) => this.status(item));
    return {
      total: statuses.length,
      active: statuses.filter((status) => status === 'active' || status === 'expiring').length,
      expiring: statuses.filter((status) => status === 'expiring').length,
      draft: statuses.filter((status) => status === 'draft').length,
      suspended: statuses.filter((status) => status === 'suspended').length,
      expired: statuses.filter((status) => status === 'expired').length,
      scheduled: statuses.filter((status) => status === 'scheduled').length,
    };
  });
  readonly expiringLicenses = computed(() =>
    this.licenses()
      .filter((item) => this.status(item) === 'expiring')
      .sort((a, b) => a.endDate.localeCompare(b.endDate)),
  );
  constructor() {
    this.load();
  }
  eligibility(
    information: LicenseInformation,
    modules: readonly CatalogModule[],
  ): readonly string[] {
    return eligibilityIssues(information, modules, this.commercial.mode);
  }
  actionIssues(
    license: License,
    command: LicenseCommand,
    modules: readonly CatalogModule[],
  ): readonly string[] {
    return actionIssues(license, command, this.clock.today(), modules, this.commercial.mode);
  }
  status(license: License): LicenseStatus {
    return licenseStatus(license, this.clock.today());
  }
  remainingDays(license: License): number {
    return daysBetween(this.clock.today(), license.endDate);
  }
  find(id: string): License | undefined {
    return this.records().find((item) => item.id === id);
  }
  forOrganization(id: string): License | undefined {
    return this.records().find((item) => item.organizationId === id);
  }
  load(force = false): void {
    if (this.loading() || (this.loaded() && !force)) return;
    const revisionAtStart = this.revision;
    this.clock.refresh();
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
            (item) => (this.writes.get(item.id) ?? 0) > revisionAtStart,
          );
          this.records.set([
            ...new Map([...records, ...recent].map((item) => [item.id, item])).values(),
          ]);
          this.loaded.set(true);
        },
        error: () =>
          this.error.set('Impossible de charger les licences. Réessayez dans quelques instants.'),
      });
  }
  create(information: LicenseInformation): Observable<License> {
    return this.repository.create(information).pipe(tap((item) => this.upsert(item)));
  }
  update(
    id: string,
    information: LicenseInformation,
    expectedRevision: number,
    reason = '',
  ): Observable<License> {
    return this.repository
      .update(id, information, expectedRevision, reason)
      .pipe(tap((item) => this.upsert(item)));
  }
  execute(id: string, command: LicenseCommand): Observable<License> {
    return this.repository.execute(id, command).pipe(tap((item) => this.upsert(item)));
  }
  private upsert(license: License): void {
    this.writes.set(license.id, ++this.revision);
    this.records.update((records) => [
      ...records.filter((item) => item.id !== license.id),
      license,
    ]);
  }
}
