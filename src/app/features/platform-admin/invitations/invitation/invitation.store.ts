import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, tap } from 'rxjs';
import { CatalogStore } from '../../catalog/catalog.store';
import { OrganizationStore } from '../../organizations/organization.store';
import { CENTRAL_INVITATION_REPOSITORY } from './invitation.repository';
import { centralInvitationIssues } from './invitation.rules';
import {
  InvitationClock,
  centralInvitationStatus,
  type CentralInvitation,
  type CentralInvitationCommand,
  type InvitationResult,
} from './invitation.model';

@Injectable({ providedIn: 'root' })
export class CentralInvitationStore {
  private readonly repository = inject(CENTRAL_INVITATION_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  readonly organizations = inject(OrganizationStore);
  readonly catalog = inject(CatalogStore);
  readonly clock = inject(InvitationClock);
  private readonly records = signal<readonly CentralInvitation[]>([]);
  private revision = 0;
  private readonly writes = new Map<string, number>();
  readonly invitations = computed(() =>
    [...this.records()].sort(
      (a, b) => b.lastIssuedAt.localeCompare(a.lastIssuedAt) || b.id.localeCompare(a.id),
    ),
  );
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
  constructor() {
    this.organizations.load();
    this.catalog.load();
    this.repository.changes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.accept(result));
    this.load();
  }
  status(invitation: CentralInvitation) {
    return centralInvitationStatus(invitation, this.clock.now());
  }
  find(id: string): CentralInvitation | undefined {
    return this.records().find((item) => item.id === id);
  }
  forOrganization(id: string): CentralInvitation | undefined {
    return this.records().find((item) => item.organizationId === id);
  }
  load(force = false): void {
    if (this.loading() || (this.loaded() && !force)) return;
    const revision = this.revision;
    this.loading.set(true);
    this.error.set('');
    this.clock.refresh();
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
        error: () => this.error.set('Impossible de charger les invitations. Réessayez.'),
      });
  }
  refresh(): void {
    this.organizations.load(true);
    this.catalog.load(true);
    this.load(true);
  }
  issues(command: CentralInvitationCommand): readonly string[] {
    const licenses = this.organizations.licenseStore;
    return centralInvitationIssues(
      this.organizations.find(command.organizationId),
      licenses.forOrganization(command.organizationId),
      this.catalog.modules(),
      this.forOrganization(command.organizationId),
      command,
      this.clock.now(),
      licenses.commercial.mode,
    );
  }
  execute(command: CentralInvitationCommand): Observable<InvitationResult> {
    return this.repository.execute(command).pipe(tap((result) => this.accept(result)));
  }
  private accept(result: InvitationResult): void {
    if (this.find(result.invitation.id)?.revision !== result.invitation.revision) {
      this.writes.set(result.invitation.id, ++this.revision);
      this.records.update((records) => [
        ...records.filter((item) => item.id !== result.invitation.id),
        result.invitation,
      ]);
    }
    this.organizations.acceptAdministrativeResult(result.organization);
  }
}
