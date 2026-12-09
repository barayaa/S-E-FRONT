import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, Subject, defer, forkJoin, map } from 'rxjs';
import { assertDemoAdapter, DATA_ACCESS_MODE } from '../../../core/services/data-access-mode';
import { InMemoryOrganizationRepository } from '../organizations/organization.repository';
import type { Organization } from '../organizations/organization.model';
import { LICENSE_REPOSITORY } from '../licenses/license.repository';
import { LicenseClock } from '../licenses/license.clock';
import { CATALOG_REPOSITORY } from '../catalog/catalog.repository';
import {
  PROVISIONING_FAILURES,
  PROVISIONING_STEPS,
  type ProvisioningCommand,
  type ProvisioningOperation,
  type ProvisioningResult,
  type ProvisioningStep,
  type ProvisioningError,
} from './provisioning.model';
import { provisioningIssues } from './provisioning.rules';

export interface ProvisioningRepository {
  readonly manualProgress: boolean;
  readonly changes$: Observable<ProvisioningResult>;
  list(): Observable<readonly ProvisioningOperation[]>;
  execute(command: ProvisioningCommand): Observable<ProvisioningResult>;
}
@Injectable({ providedIn: 'root' })
export class InMemoryProvisioningRepository implements ProvisioningRepository {
  private readonly organizations = inject(InMemoryOrganizationRepository);
  private readonly licenses = inject(LICENSE_REPOSITORY);
  private readonly catalog = inject(CATALOG_REPOSITORY);
  private readonly clock = inject(LicenseClock);
  private readonly mode = inject(DATA_ACCESS_MODE);
  private readonly changes = new Subject<ProvisioningResult>();
  readonly changes$ = this.changes.asObservable();
  readonly manualProgress = true;
  private records: readonly ProvisioningOperation[] = [];
  private nextId = 1;
  constructor() {
    assertDemoAdapter();
  }
  private seed(organizations: readonly Organization[]): void {
    for (const org of organizations) {
      if (
        org.provisioning === 'not_started' ||
        this.records.some((item) => item.organizationId === org.id)
      )
        continue;
      const id = `PROV-${String(this.nextId++).padStart(3, '0')}`;
      const status = org.provisioning === 'ready' ? 'succeeded' : org.provisioning;
      const steps: readonly ProvisioningStep[] = PROVISIONING_STEPS.map((step, index) => ({
        key: step.key,
        status:
          status === 'succeeded' || index < 2
            ? 'succeeded'
            : index === 2
              ? status === 'failed'
                ? 'failed'
                : 'running'
              : 'waiting',
        completedAt: null,
      }));
      const error: ProvisioningError | null =
        status === 'failed'
          ? {
              code: 'MIGRATION_BLOCKED',
              message: PROVISIONING_FAILURES.MIGRATION_BLOCKED.message,
              step: 'migrations',
              date: org.updatedAt,
            }
          : null;
      this.records = [
        ...this.records,
        {
          id,
          organizationId: org.id,
          status,
          revision: 1,
          attempt: 1,
          createdAt: org.createdAt,
          updatedAt: org.updatedAt,
          finishedAt: status === 'running' ? null : org.updatedAt,
          schemaVersion: null,
          steps,
          error,
          history: [
            {
              id: `${id}-initial`,
              date: org.updatedAt,
              title: 'État initial enregistré',
              detail:
                status === 'succeeded'
                  ? 'Environnement indiqué prêt.'
                  : status === 'failed'
                    ? 'Préparation interrompue au contrôle du schéma.'
                    : 'Préparation du schéma en cours.',
              attempt: 1,
              step: status === 'succeeded' ? null : 'migrations',
              error,
            },
          ],
        },
      ];
    }
  }
  list(): Observable<readonly ProvisioningOperation[]> {
    return this.organizations.list().pipe(
      map((orgs) => {
        this.seed(orgs);
        return structuredClone(this.records);
      }),
    );
  }
  execute(command: ProvisioningCommand): Observable<ProvisioningResult> {
    return defer(() =>
      forkJoin({
        organizations: this.organizations.list(),
        licenses: this.licenses.list(),
        modules: this.catalog.list(),
      }),
    ).pipe(
      map((context) => {
        this.seed(context.organizations);
        this.clock.refresh();
        const org = context.organizations.find((item) => item.id === command.organizationId);
        const license = context.licenses.find(
          (item) => item.organizationId === command.organizationId,
        );
        const previous = this.records.find(
          (item) => item.organizationId === command.organizationId,
        );
        const issues = provisioningIssues(
          org,
          license,
          context.modules,
          previous,
          command,
          this.clock.today(),
          this.mode,
          this.manualProgress,
        );
        if (issues.length || !org) throw new Error(issues.join(' ') || 'Organisation introuvable.');
        const now = new Date().toISOString();
        const base: ProvisioningOperation = previous ?? {
          id: `PROV-${String(this.nextId).padStart(3, '0')}`,
          organizationId: org.id,
          status: 'running',
          revision: 0,
          attempt: 1,
          createdAt: now,
          updatedAt: now,
          finishedAt: null,
          schemaVersion: null,
          error: null,
          steps: PROVISIONING_STEPS.map((step, index) => ({
            key: step.key,
            status: index ? 'waiting' : 'running',
            completedAt: null,
          })),
          history: [],
        };
        const current = base.steps.find(
          (step) => step.status === 'running' || step.status === 'failed',
        );
        let steps = base.steps;
        let error: ProvisioningError | null = base.error;
        let status = base.status;
        let attempt = base.attempt;
        const titles = {
          request: 'Préparation demandée',
          retry: 'Préparation relancée',
          advance: 'Étape de préparation confirmée',
          complete: 'Préparation confirmée',
          fail: 'Préparation interrompue',
        };
        if (command.action === 'retry') {
          attempt += 1;
          error = null;
          status = 'running';
          let resumed = false;
          steps = base.steps.map((step) =>
            step.status === 'succeeded'
              ? step
              : !resumed
                ? ((resumed = true), { ...step, status: 'running' as const, completedAt: null })
                : { ...step, status: 'waiting' as const, completedAt: null },
          );
        } else if (command.action === 'advance' || command.action === 'complete') {
          const index = base.steps.findIndex((step) => step.status === 'running');
          steps = base.steps.map((step, position) =>
            step.status === 'succeeded'
              ? step
              : command.action === 'complete' || position === index
                ? { ...step, status: 'succeeded' as const, completedAt: step.completedAt ?? now }
                : position === index + 1
                  ? { ...step, status: 'running' as const }
                  : step,
          );
          status = steps.every((step) => step.status === 'succeeded') ? 'succeeded' : 'running';
          error = null;
        } else if (command.action === 'fail') {
          const code = command.failureCode!;
          error = {
            code,
            message: PROVISIONING_FAILURES[code].message,
            step: current!.key,
            date: now,
          };
          status = 'failed';
          steps = base.steps.map((step) =>
            step.key === current?.key ? { ...step, status: 'failed' as const } : step,
          );
        }
        const operation: ProvisioningOperation = {
          ...base,
          steps,
          status,
          error,
          attempt,
          revision: base.revision + 1,
          updatedAt: now,
          finishedAt: status === 'running' ? null : now,
          history: [
            {
              id: `${base.id}-event-${base.revision + 1}`,
              date: now,
              title: status === 'succeeded' ? 'Environnement prêt' : titles[command.action],
              detail: command.reason.trim(),
              attempt,
              step: current?.key ?? 'checks',
              error,
            },
            ...base.history,
          ],
        };
        const organization = this.organizations.applyOpening(
          org.id,
          command.expectedOrganizationHistoryLength,
          { provisioning: status === 'succeeded' ? 'ready' : status },
          status === 'succeeded' ? 'Environnement prêt' : titles[command.action],
        );
        if (!previous) this.nextId += 1;
        this.records = [...this.records.filter((item) => item.id !== operation.id), operation];
        const result = structuredClone({ operation, organization });
        this.changes.next(result);
        return result;
      }),
    );
  }
}
export const PROVISIONING_REPOSITORY = new InjectionToken<ProvisioningRepository>(
  'ProvisioningRepository',
  { providedIn: 'root', factory: () => inject(InMemoryProvisioningRepository) },
);
