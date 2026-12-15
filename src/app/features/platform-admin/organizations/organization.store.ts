import { Injector, DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, map, tap } from 'rxjs';
import {
  Organization,
  OrganizationInformation,
  OrganizationStatus,
  OrganizationType,
  LicenseStatus,
} from './organization.model';
import { LicenseStore } from '../licenses/license.store';
import { CatalogStore } from '../catalog/catalog.store';
import { CENTRAL_INVITATION_REPOSITORY } from '../invitations/invitation/invitation.repository';
import { InvitationClock } from '../invitations/invitation/invitation.model';
import { ORGANIZATION_OPENING_REPOSITORY } from './organization-opening/organization-opening.repository';
import type { OpeningCommand } from './organization-opening/organization-opening.rules';
import { ORGANIZATION_LIFECYCLE_REPOSITORY } from './organization-lifecycle/organization-lifecycle.repository';
import type { OrganizationLifecycleCommand } from './organization-lifecycle/organization-lifecycle.rules';
import { ORGANIZATION_REPOSITORY } from './organization.repository';

export interface OrganizationFilters {
  readonly search: string;
  readonly status: OrganizationStatus | '';
  readonly type: OrganizationType | '';
  readonly license: LicenseStatus | '';
}
export function filterOrganizations(
  records: readonly Organization[],
  filters: OrganizationFilters,
): readonly Organization[] {
  const normalize = (value: string): string =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('fr')
      .trim();
  const search = normalize(filters.search);
  return records.filter(
    (item) =>
      (!search || normalize(`${item.name} ${item.acronym} ${item.id}`).includes(search)) &&
      (!filters.status || item.status === filters.status) &&
      (!filters.type || item.type === filters.type) &&
      (!filters.license || item.license === filters.license),
  );
}
@Injectable({ providedIn: 'root' })
export class OrganizationStore {
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private revision = 0;
  private readonly writeRevisions = new Map<string, number>();
  private readonly repository = inject(ORGANIZATION_REPOSITORY);
  readonly licenseStore = inject(LicenseStore);
  private readonly invitationClock = inject(InvitationClock);
  private readonly catalog = inject(CatalogStore);
  private readonly records = signal<readonly Organization[]>([]);
  readonly organizations = computed(() =>
    this.records()
      .map((stored): Organization => {
        const org: Organization =
          stored.invitation === 'pending' &&
          stored.invitationExpiresAt &&
          stored.invitationExpiresAt <= this.invitationClock.now()
            ? { ...stored, invitation: 'expired' }
            : stored;
        if (!this.licenseStore.loaded()) return org; // Instantané initial, pendant le chargement uniquement.
        const license = this.licenseStore.forOrganization(org.id);
        return {
          ...org,
          license: license ? this.licenseStore.status(license) : 'unconfigured',
          modules: license
            ? license.moduleIds.flatMap((id) => {
                const module = this.catalog.find(id);
                return module ? [module.code] : [];
              })
            : [],
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)),
  );
  readonly loading = signal(false);
  readonly error = signal('');
  readonly loaded = signal(false);
  readonly summary = computed(() => {
    const records = this.organizations();
    return {
      total: records.length,
      active: records.filter((item) => item.status === 'active').length,
      suspended: records.filter((item) => item.status === 'suspended').length,
      preparing: records.filter((item) => item.status === 'preparing').length,
      archived: records.filter((item) => item.status === 'archived').length,
      licenses: records.filter((item) => ['active', 'expiring'].includes(item.license)).length,
      expiring: records.filter((item) => item.license === 'expiring').length,
      running: records.filter((item) => item.provisioning === 'running').length,
      failed: records.filter((item) => item.provisioning === 'failed').length,
    };
  });
  constructor() {
    this.catalog.load();
    inject(ORGANIZATION_LIFECYCLE_REPOSITORY)
      .changes$.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((organization) => this.acceptAdministrativeResult(organization));
    inject(CENTRAL_INVITATION_REPOSITORY)
      .changes$.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.acceptAdministrativeResult(result.organization));
  }
  load(force = false): void {
    this.catalog.load();
    if (this.licenseStore.error() || force) this.licenseStore.load(force);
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
          const recentWrites = this.records().filter(
            (item) => (this.writeRevisions.get(item.id) ?? 0) > revisionAtStart,
          );
          this.records.set([
            ...new Map([...records, ...recentWrites].map((item) => [item.id, item])).values(),
          ]);
          this.loaded.set(true);
        },
        error: () =>
          this.error.set(
            'Impossible de charger les organisations. Réessayez dans quelques instants.',
          ),
      });
  }
  find(id: string): Organization | undefined {
    return this.organizations().find((item) => item.id === id);
  }
  create(information: OrganizationInformation): Observable<Organization> {
    return this.repository.create(information).pipe(
      tap((item) => this.upsert(item)),
      map((item) => this.find(item.id) ?? item),
    );
  }
  update(id: string, information: OrganizationInformation): Observable<Organization> {
    return this.repository.update(id, information).pipe(
      tap((item) => this.upsert(item)),
      map((item) => this.find(item.id) ?? item),
    );
  }
  executeLifecycle(command: OrganizationLifecycleCommand): Observable<Organization> {
    return this.injector
      .get(ORGANIZATION_LIFECYCLE_REPOSITORY)
      .execute(command)
      .pipe(
        tap((item) => this.acceptAdministrativeResult(item)),
        map((item) => this.find(item.id) ?? item),
      );
  }
  executeOpening(id: string, command: OpeningCommand): Observable<Organization> {
    return this.injector
      .get(ORGANIZATION_OPENING_REPOSITORY)
      .execute(id, command)
      .pipe(
        tap((item) => this.upsert(item)),
        map((item) => this.find(item.id) ?? item),
      );
  }
  acceptAdministrativeResult(organization: Organization): void {
    this.acceptProvisioningResult(organization);
  }
  acceptProvisioningResult(organization: Organization): void {
    const previous = this.records().find((item) => item.id === organization.id);
    if (
      !previous ||
      previous.updatedAt !== organization.updatedAt ||
      previous.history.length !== organization.history.length
    )
      this.upsert(organization);
  }
  private upsert(organization: Organization): void {
    this.writeRevisions.set(organization.id, ++this.revision);
    this.records.update((records) => [
      ...records.filter((item) => item.id !== organization.id),
      organization,
    ]);
  }
}
