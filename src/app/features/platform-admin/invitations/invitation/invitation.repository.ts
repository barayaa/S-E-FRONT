import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, Subject, defer, forkJoin, map } from 'rxjs';
import { assertDemoAdapter, DATA_ACCESS_MODE } from '../../../../core/services/data-access-mode';
import { DemoSessionService } from '../../../../core/services/demo-session.service';
import { InMemoryOrganizationRepository } from '../../organizations/organization.repository';
import type { Organization } from '../../organizations/organization.model';
import { LICENSE_REPOSITORY } from '../../licenses/license.repository';
import { CATALOG_REPOSITORY } from '../../catalog/catalog.repository';
import { centralInvitationIssues, invitationReadiness } from './invitation.rules';
import {
  InvitationClock,
  INVITATION_VALIDITY_DAYS,
  centralInvitationStatus,
  type CentralInvitation,
  type CentralInvitationCommand,
  type InvitationResult,
  type PublicInvitation,
  type AcceptAdministratorInvitation,
  type AcceptedAdministratorInvitation,
} from './invitation.model';

export interface CentralInvitationRepository {
  readonly changes$: Observable<InvitationResult>;
  list(): Observable<readonly CentralInvitation[]>;
  execute(command: CentralInvitationCommand): Observable<InvitationResult>;
  readPublic(id: string, revision: number): Observable<PublicInvitation>;
  accept(command: AcceptAdministratorInvitation): Observable<AcceptedAdministratorInvitation>;
}
@Injectable({ providedIn: 'root' })
export class InMemoryCentralInvitationRepository implements CentralInvitationRepository {
  private readonly organizations = inject(InMemoryOrganizationRepository);
  private readonly licenses = inject(LICENSE_REPOSITORY);
  private readonly catalog = inject(CATALOG_REPOSITORY);
  private readonly clock = inject(InvitationClock);
  private readonly mode = inject(DATA_ACCESS_MODE);
  private readonly session = inject(DemoSessionService);
  private readonly changes = new Subject<InvitationResult>();
  readonly changes$ = this.changes.asObservable();
  private records: readonly CentralInvitation[] = [];
  private nextId = 1;
  constructor() {
    assertDemoAdapter();
  }
  private seed(orgs: readonly Organization[]): void {
    for (const org of orgs) {
      if (
        org.invitation === 'not_sent' ||
        this.records.some((invitation) => invitation.organizationId === org.id)
      )
        continue;
      const id = `INV-${String(this.nextId++).padStart(3, '0')}`;
      const accepted = org.invitation === 'accepted';
      this.records = [
        ...this.records,
        {
          id,
          organizationId: org.id,
          recipientName: org.administrator?.name ?? org.contactName,
          recipientEmail: org.administrator?.email ?? org.contactEmail,
          state: accepted ? 'accepted' : org.invitation === 'revoked' ? 'revoked' : 'pending',
          revision: 1,
          createdAt: org.createdAt,
          lastIssuedAt: org.updatedAt,
          expiresAt: accepted ? null : (org.invitationExpiresAt ?? org.updatedAt),
          acceptedAt: accepted ? org.updatedAt : null,
          setupCompletedAt: accepted && org.status !== 'preparing' ? org.updatedAt : null,
          identityId: accepted ? `PRINCIPAL-${org.id}` : null,
          profile: null,
          history: [
            {
              id: `${id}-initial`,
              title: 'État initial de l’invitation enregistré',
              date: org.updatedAt,
              reason: accepted
                ? 'Administrateur déjà déclaré dans le dossier.'
                : 'Invitation existante reprise.',
            },
          ],
        },
      ];
    }
  }
  private context() {
    return forkJoin({
      organizations: this.organizations.list(),
      licenses: this.licenses.list(),
      modules: this.catalog.list(),
    }).pipe(
      map((context) => {
        this.clock.refresh();
        this.seed(context.organizations);
        return context;
      }),
    );
  }
  list(): Observable<readonly CentralInvitation[]> {
    return defer(() => {
      this.assertAdministrator();
      return this.context();
    }).pipe(map(() => structuredClone(this.records)));
  }
  private assertAdministrator(): void {
    if (!this.session.isActive() || this.session.tenantIdentity())
      throw new Error('Cette opération est réservée à l’administration BINOV.');
  }
  execute(command: CentralInvitationCommand): Observable<InvitationResult> {
    return defer(() => {
      this.assertAdministrator();
      return this.context();
    }).pipe(
      map((context) => {
        const org = context.organizations.find((item) => item.id === command.organizationId);
        const license = context.licenses.find(
          (item) => item.organizationId === command.organizationId,
        );
        const previous = this.records.find(
          (item) => item.organizationId === command.organizationId,
        );
        const issues = centralInvitationIssues(
          org,
          license,
          context.modules,
          previous,
          command,
          this.clock.now(),
          this.mode,
        );
        if (issues.length || !org) throw new Error(issues.join(' ') || 'Organisation introuvable.');
        const now = this.clock.now();
        const expiresAt = new Date(
          Date.parse(now) + INVITATION_VALIDITY_DAYS * 86400000,
        ).toISOString();
        const id = previous?.id ?? `INV-${String(this.nextId).padStart(3, '0')}`;
        const titles = {
          create: 'Invitation administrateur enregistrée',
          resend: 'Invitation renouvelée',
          revoke: 'Invitation révoquée',
          activate: 'Organisation activée',
        };
        const base: CentralInvitation = previous ?? {
          id,
          organizationId: org.id,
          recipientName: command.recipient!.name.trim(),
          recipientEmail: command.recipient!.email.trim().toLowerCase(),
          revision: 0,
          state: 'pending',
          createdAt: now,
          lastIssuedAt: now,
          expiresAt,
          acceptedAt: null,
          setupCompletedAt: null,
          profile: null,
          identityId: null,
          history: [],
        };
        const invitation: CentralInvitation = {
          ...base,
          revision: base.revision + 1,
          ...(command.action === 'resend'
            ? { state: 'pending' as const, lastIssuedAt: now, expiresAt }
            : command.action === 'revoke'
              ? { state: 'revoked' as const }
              : {}),
          history: [
            {
              id: `${id}-event-${base.revision + 1}`,
              title: titles[command.action],
              date: now,
              reason: command.reason.trim(),
            },
            ...base.history,
          ],
        };
        const organization = this.organizations.applyOpening(
          org.id,
          command.expectedOrganizationHistoryLength,
          command.action === 'activate'
            ? { status: 'active' }
            : {
                invitation: invitation.state,
                invitationId: id,
                invitationExpiresAt: invitation.expiresAt,
                administrator: { name: invitation.recipientName, email: invitation.recipientEmail },
              },
          titles[command.action],
        );
        if (!previous) this.nextId += 1;
        this.records = [...this.records.filter((item) => item.id !== id), invitation];
        const result = structuredClone({ invitation, organization });
        this.changes.next(result);
        return result;
      }),
    );
  }
  readPublic(id: string, revision: number): Observable<PublicInvitation> {
    return defer(() => this.context()).pipe(
      map((context) => {
        const invitation = this.records.find((item) => item.id === id);
        if (!invitation || invitation.revision !== revision)
          throw new Error(
            'Ce lien est introuvable ou a été remplacé. Utilisez la dernière invitation reçue.',
          );
        const org = context.organizations.find((item) => item.id === invitation.organizationId);
        if (!org) throw new Error('Organisation introuvable.');
        const license = context.licenses.find((item) => item.organizationId === org.id);
        return {
          id,
          revision,
          organizationId: org.id,
          organizationName: org.name,
          name: invitation.recipientName,
          email: invitation.recipientEmail,
          status: centralInvitationStatus(invitation, this.clock.now()),
          expiresAt: invitation.expiresAt,
          ready:
            invitationReadiness(
              org,
              license,
              context.modules,
              this.clock.now().slice(0, 10),
              this.mode,
            ).length === 0,
        };
      }),
    );
  }
  accept(command: AcceptAdministratorInvitation): Observable<AcceptedAdministratorInvitation> {
    return defer(() => this.context()).pipe(
      map((context) => {
        const previous = this.records.find((item) => item.id === command.id);
        if (
          !previous ||
          previous.revision !== command.expectedRevision ||
          centralInvitationStatus(previous, this.clock.now()) !== 'pending'
        )
          throw new Error('Cette invitation n’est plus valide. Demandez une nouvelle invitation.');
        const org = context.organizations.find((item) => item.id === previous.organizationId);
        const license = context.licenses.find(
          (item) => item.organizationId === previous.organizationId,
        );
        const issues = [
          ...invitationReadiness(
            org,
            license,
            context.modules,
            this.clock.now().slice(0, 10),
            this.mode,
          ),
        ];
        const profile = {
          name: command.profile.name.trim(),
          phone: command.profile.phone.trim(),
          jobTitle: command.profile.jobTitle.trim(),
        };
        if (
          !profile.name ||
          profile.name.length > 120 ||
          profile.jobTitle.length > 120 ||
          (profile.phone && !/^(?=(?:\D*\d){7,20}\D*$)[+\d\s().-]{7,30}$/.test(profile.phone))
        )
          issues.push('Vérifiez les informations du profil.');
        if (issues.length || !org) throw new Error(issues.join(' ') || 'Organisation introuvable.');
        const now = this.clock.now();
        // Aucun mot de passe n'entre dans ce port ou dans les événements.
        const candidate = {
          id: this.session.findTenant(previous.recipientEmail)?.id ?? `PRINCIPAL-${previous.id}`,
          name: profile.name,
          email: previous.recipientEmail,
          organizationIds: [org.id],
          preferredOrganizationId: org.id,
          phone: profile.phone,
          jobTitle: profile.jobTitle,
        };
        const invitation: CentralInvitation = {
          ...previous,
          state: 'accepted',
          acceptedAt: now,
          setupCompletedAt: now,
          profile,
          identityId: candidate.id,
          revision: previous.revision + 1,
          history: [
            {
              id: `${previous.id}-event-${previous.revision + 1}`,
              title: 'Invitation acceptée et profil configuré',
              date: now,
              reason: 'Configuration initiale renseignée par le destinataire.',
            },
            ...previous.history,
          ],
        };
        const organization = this.organizations.applyOpening(
          org.id,
          org.history.length,
          {
            invitation: 'accepted',
            invitationId: previous.id,
            invitationExpiresAt: previous.expiresAt,
            administrator: { name: profile.name, email: previous.recipientEmail },
          },
          'Invitation administrateur acceptée',
        );
        this.records = this.records.map((item) => (item.id === previous.id ? invitation : item));
        const identity = this.session.registerTenant(candidate);
        const result = structuredClone({ invitation, organization, identity });
        this.changes.next(result);
        return result;
      }),
    );
  }
}
export const CENTRAL_INVITATION_REPOSITORY = new InjectionToken<CentralInvitationRepository>(
  'CentralInvitationRepository',
  { providedIn: 'root', factory: () => inject(InMemoryCentralInvitationRepository) },
);
