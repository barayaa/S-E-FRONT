import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ORGANIZATION_REPOSITORY } from '../organizations/organization.repository';
import { CATALOG_REPOSITORY } from '../catalog/catalog.repository';
import type { License, LicenseCommand, LicenseInformation, LicenseSnapshot } from './license.model';
import { LicenseClock } from './license.clock';
import {
  actionIssues,
  configurationIssues,
  organizationLicenseIssues,
  LicenseValidationError,
} from './license.rules';
import { assertDemoAdapter, DATA_ACCESS_MODE } from '../../../core/services/data-access-mode';
import { eligibilityIssues } from './license.rules';
import { createLicenseFixtures } from './license.data';

export interface LicenseRepository {
  list(): Observable<readonly License[]>;
  create(information: LicenseInformation): Observable<License>;
  update(
    id: string,
    information: LicenseInformation,
    expectedRevision: number,
    reason?: string,
  ): Observable<License>;
  execute(id: string, command: LicenseCommand): Observable<License>;
}
function copyInformation(value: LicenseInformation): LicenseInformation {
  return {
    organizationId: value.organizationId,
    startDate: value.startDate,
    endDate: value.endDate,
    moduleIds: [...value.moduleIds],
    conditions: value.conditions.trim(),
  };
}
function snapshot(value: License): LicenseSnapshot {
  return { ...copyInformation(value), state: value.state };
}
@Injectable({ providedIn: 'root' })
export class InMemoryLicenseRepository implements LicenseRepository {
  private readonly organizations = inject(ORGANIZATION_REPOSITORY);
  private readonly catalog = inject(CATALOG_REPOSITORY);
  private readonly clock = inject(LicenseClock);
  private readonly mode = inject(DATA_ACCESS_MODE);
  constructor() {
    assertDemoAdapter();
  }
  private records: readonly License[] | undefined;
  private nextId = 1;
  private context() {
    return forkJoin({
      organizations: this.organizations.list(),
      modules: this.catalog.list(),
    }).pipe(
      map((context) => {
        this.clock.refresh();
        if (!this.records) {
          this.records = createLicenseFixtures(
            context.organizations,
            context.modules,
            this.clock.today(),
          );
          this.nextId = this.records.length + 1;
        }
        return context;
      }),
    );
  }
  list(): Observable<readonly License[]> {
    return this.context().pipe(map(() => this.records ?? []));
  }
  create(value: LicenseInformation): Observable<License> {
    return this.context().pipe(
      map((context) => {
        const information = copyInformation(value);
        const issues = [...configurationIssues(information, context.modules)];
        if (!context.organizations.some((org) => org.id === information.organizationId))
          issues.push('Cette organisation n’existe pas.');
        issues.push(
          ...organizationLicenseIssues(
            context.organizations.find((org) => org.id === information.organizationId),
          ),
        );
        if (this.records?.some((item) => item.organizationId === information.organizationId))
          issues.push(
            'Cette organisation possède déjà une licence. Ouvrez sa fiche pour la modifier ou la renouveler.',
          );
        if (issues.length) throw new LicenseValidationError(issues);
        const now = new Date().toISOString();
        const id = `LIC-${String(this.nextId++).padStart(3, '0')}`;
        const license: License = {
          ...information,
          id,
          revision: 1,
          state: 'draft',
          legacySample: false,
          createdAt: now,
          updatedAt: now,
          history: [
            {
              id: `${id}-created`,
              date: now,
              title: 'Brouillon de licence créé',
              detail: 'Configuration initiale enregistrée.',
              after: { ...information, state: 'draft' },
            },
          ],
        };
        this.records = [...(this.records ?? []), license];
        return license;
      }),
    );
  }
  update(
    id: string,
    value: LicenseInformation,
    expectedRevision: number,
    reason = '',
  ): Observable<License> {
    return this.context().pipe(
      map((context) => {
        const previous = this.require(id);
        const information = copyInformation(value);
        const issues = [...configurationIssues(information, context.modules)];
        if (previous.revision !== expectedRevision)
          issues.push('Le dossier a été modifié. Rechargez la fiche avant de réessayer.');
        if (previous.state !== 'draft') {
          issues.push(...eligibilityIssues(information, context.modules, this.mode));
          if (!reason.trim() || reason.length > 500)
            issues.push(
              'Un motif de modification de 1 à 500 caractères est obligatoire pour une licence émise.',
            );
        }
        if (previous.organizationId !== information.organizationId)
          issues.push('L’organisation associée à une licence ne peut pas être remplacée.');
        if (!context.organizations.some((org) => org.id === information.organizationId))
          issues.push('L’organisation associée est introuvable.');
        issues.push(
          ...organizationLicenseIssues(
            context.organizations.find((org) => org.id === previous.organizationId),
          ),
        );
        if (issues.length) throw new LicenseValidationError(issues);
        return this.save(
          previous,
          { ...previous, ...information },
          previous.state === 'draft' ? 'Brouillon modifié' : 'Configuration de licence modifiée',
          reason.trim() || 'Configuration préparatoire mise à jour ; état de la licence conservé.',
        );
      }),
    );
  }
  execute(id: string, command: LicenseCommand): Observable<License> {
    return this.context().pipe(
      map((context) => {
        const previous = this.require(id);
        const issues = [
          ...actionIssues(previous, command, this.clock.today(), context.modules, this.mode),
        ];
        if (!context.organizations.some((org) => org.id === previous.organizationId))
          issues.push('L’organisation associée est introuvable.');
        if (issues.length) throw new LicenseValidationError(issues);
        const orgIssues = organizationLicenseIssues(
          context.organizations.find((org) => org.id === previous.organizationId),
        );
        if (orgIssues.length) throw new LicenseValidationError(orgIssues);
        const state =
          command.action === 'suspend'
            ? 'suspended'
            : command.action === 'renew'
              ? previous.state
              : 'issued';
        const next = {
          ...previous,
          state,
          endDate:
            command.action === 'renew' ? (command.endDate ?? previous.endDate) : previous.endDate,
        };
        const titles = {
          issue: 'Licence émise',
          suspend: 'Licence suspendue',
          reactivate: 'Licence réactivée',
          renew: 'Validité prolongée',
        };
        return this.save(previous, next, titles[command.action], command.reason.trim());
      }),
    );
  }
  private require(id: string): License {
    const license = this.records?.find((item) => item.id === id);
    if (!license) throw new LicenseValidationError(['Licence introuvable.']);
    return license;
  }
  private save(previous: License, next: License, title: string, detail: string): License {
    const now = new Date().toISOString();
    const license: License = {
      ...next,
      revision: previous.revision + 1,
      updatedAt: now,
      history: [
        {
          id: `${previous.id}-event-${previous.revision + 1}`,
          date: now,
          title,
          detail,
          before: snapshot(previous),
          after: snapshot(next),
        },
        ...previous.history,
      ],
    };
    this.records = this.records?.map((item) => (item.id === license.id ? license : item));
    return license;
  }
}
export const LICENSE_REPOSITORY = new InjectionToken<LicenseRepository>('LicenseRepository', {
  providedIn: 'root',
  factory: () => inject(InMemoryLicenseRepository),
});
