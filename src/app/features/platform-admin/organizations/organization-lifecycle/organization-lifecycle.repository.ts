import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, Subject, defer, forkJoin, map } from 'rxjs';
import { assertDemoAdapter, DATA_ACCESS_MODE } from '../../../../core/services/data-access-mode';
import { DemoSessionService } from '../../../../core/services/demo-session.service';
import { LICENSE_REPOSITORY } from '../../licenses/license.repository';
import { CATALOG_REPOSITORY } from '../../catalog/catalog.repository';
import { CENTRAL_INVITATION_REPOSITORY } from '../../invitations/invitation/invitation.repository';
import { InvitationClock } from '../../invitations/invitation/invitation.model';
import { InMemoryOrganizationRepository } from '../organization.repository';
import type { Organization, OrganizationStatus } from '../organization.model';
import {
  organizationLifecycleIssues,
  type OrganizationLifecycleCommand,
} from './organization-lifecycle.rules';

export interface OrganizationLifecycleRepository {
  readonly changes$: Observable<Organization>;
  execute(command: OrganizationLifecycleCommand): Observable<Organization>;
}
@Injectable({ providedIn: 'root' })
export class InMemoryOrganizationLifecycleRepository implements OrganizationLifecycleRepository {
  private readonly organizations = inject(InMemoryOrganizationRepository);
  private readonly licenses = inject(LICENSE_REPOSITORY);
  private readonly catalog = inject(CATALOG_REPOSITORY);
  private readonly invitations = inject(CENTRAL_INVITATION_REPOSITORY);
  private readonly clock = inject(InvitationClock);
  private readonly mode = inject(DATA_ACCESS_MODE);
  private readonly session = inject(DemoSessionService);
  private readonly changes = new Subject<Organization>();
  readonly changes$ = this.changes.asObservable();
  constructor() {
    assertDemoAdapter();
  }
  execute(command: OrganizationLifecycleCommand): Observable<Organization> {
    return defer(() => {
      if (!this.session.isActive() || this.session.tenantIdentity())
        throw new Error('Cette opération est réservée à l’administration BINOV.');
      return forkJoin({
        organizations: this.organizations.list(),
        licenses: this.licenses.list(),
        modules: this.catalog.list(),
        invitations: this.invitations.list(),
      });
    }).pipe(
      map((context) => {
        this.clock.refresh();
        const org = context.organizations.find((item) => item.id === command.organizationId);
        const issues = organizationLifecycleIssues(
          org,
          context.licenses.find((item) => item.organizationId === command.organizationId),
          context.invitations.find((item) => item.organizationId === command.organizationId),
          context.modules,
          command,
          this.clock.now(),
          this.mode,
        );
        if (issues.length || !org) throw new Error(issues.join(' ') || 'Organisation introuvable.');
        const status: OrganizationStatus =
          command.action === 'suspend'
            ? 'suspended'
            : command.action === 'reactivate'
              ? 'active'
              : command.action === 'archive'
                ? 'archived'
                : org.lifecycle!.statusBeforeArchive!;
        const lifecycle: NonNullable<Organization['lifecycle']> = {
          ...org.lifecycle,
          lastAction: command.action,
          reason: command.reason.trim(),
          changedAt: this.clock.now(),
          ...(command.action === 'archive'
            ? { statusBeforeArchive: org.status as 'preparing' | 'suspended' }
            : {}),
        };
        const titles = {
          suspend: 'Organisation suspendue',
          reactivate: 'Organisation réactivée',
          archive: 'Organisation archivée',
          restore: 'Organisation restaurée',
        };
        const result = structuredClone(
          this.organizations.applyLifecycle(
            org.id,
            command.expectedHistoryLength,
            status,
            lifecycle,
            titles[command.action],
          ),
        );
        this.changes.next(result);
        return result;
      }),
    );
  }
}
export const ORGANIZATION_LIFECYCLE_REPOSITORY =
  new InjectionToken<OrganizationLifecycleRepository>('OrganizationLifecycleRepository', {
    providedIn: 'root',
    factory: () => inject(InMemoryOrganizationLifecycleRepository),
  });
