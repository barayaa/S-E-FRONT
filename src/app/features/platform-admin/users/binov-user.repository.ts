import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { assertDemoAdapter } from '../../../core/services/data-access-mode';
import { DemoSessionService } from '../../../core/services/demo-session.service';
import {
  roleName,
  type BinovUser,
  type BinovUserCommand,
  type BinovUserEvent,
  type BinovUserInput,
} from './binov-user.model';
import { userCommandIssues, userInputIssues } from './binov-user.rules';

export const CURRENT_BINOV_USER_ID = 'BINOV-USR-001';
export interface BinovUserRepository {
  list(): Observable<readonly BinovUser[]>;
  create(input: BinovUserInput): Observable<BinovUser>;
  update(
    id: string,
    input: Pick<BinovUserInput, 'name' | 'email'>,
    expectedRevision: number,
  ): Observable<BinovUser>;
  execute(id: string, command: BinovUserCommand): Observable<BinovUser>;
}
/** Registre local : ni mot de passe, ni jeton, ni persistance navigateur. */
@Injectable({ providedIn: 'root' })
export class InMemoryBinovUserRepository implements BinovUserRepository {
  private readonly session = inject(DemoSessionService);
  private nextId = 2;
  private records: readonly BinovUser[];
  constructor() {
    assertDemoAdapter();
    const now = new Date().toISOString();
    this.records = [
      {
        id: CURRENT_BINOV_USER_ID,
        name: 'Aïcha Moussa',
        email: 'aicha.moussa@binov.invalid',
        roleIds: ['super_admin'],
        state: 'active',
        revision: 1,
        createdAt: now,
        updatedAt: now,
        invitedAt: null,
        history: [
          {
            id: `${CURRENT_BINOV_USER_ID}-initial`,
            userId: CURRENT_BINOV_USER_ID,
            date: now,
            action: 'create',
            actorId: CURRENT_BINOV_USER_ID,
            actorName: 'Aïcha Moussa',
            title: 'Compte de la session BINOV enregistré',
            reason: 'Identité de la session centrale en cours.',
            after: { Rôles: roleName('super_admin'), Statut: 'Actif' },
          },
        ],
      },
    ];
  }
  private guard(): void {
    if (!this.session.isActive() || this.session.tenantIdentity())
      throw new Error('Cette opération est réservée à l’administration BINOV.');
  }
  private actor(): BinovUser | undefined {
    return this.records.find((item) => item.id === CURRENT_BINOV_USER_ID);
  }
  private event(
    user: Pick<BinovUser, 'id' | 'revision'>,
    partial: Pick<BinovUserEvent, 'action' | 'title' | 'reason'> & Partial<BinovUserEvent>,
  ): BinovUserEvent {
    const actor = this.actor();
    return {
      id: `${user.id}-event-${user.revision}`,
      userId: user.id,
      date: new Date().toISOString(),
      actorId: actor?.id ?? CURRENT_BINOV_USER_ID,
      actorName: actor?.name ?? 'Administration BINOV',
      ...partial,
    };
  }
  private store(user: BinovUser): BinovUser {
    this.records = [...this.records.filter((item) => item.id !== user.id), user];
    return structuredClone(user);
  }
  list(): Observable<readonly BinovUser[]> {
    return defer(() => {
      this.guard();
      return of(structuredClone(this.records));
    });
  }
  create(input: BinovUserInput): Observable<BinovUser> {
    return defer(() => {
      this.guard();
      const issues = [...userInputIssues(input, this.records)];
      if (!this.actor()?.roleIds.includes('super_admin') || this.actor()?.state !== 'active')
        issues.push('Seul un Super administrateur actif peut inviter un utilisateur BINOV.');
      if (issues.length) throw new Error(issues.join(' '));
      const now = new Date().toISOString();
      const id = `BINOV-USR-${String(this.nextId++).padStart(3, '0')}`;
      const user: BinovUser = {
        id,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        roleIds: [...input.roleIds],
        state: 'active',
        revision: 1,
        createdAt: now,
        updatedAt: now,
        invitedAt: now,
        history: [],
      };
      return of(
        this.store({
          ...user,
          history: [
            this.event(user, {
              action: 'create',
              title: 'Invitation locale enregistrée',
              reason: 'Création du compte BINOV.',
              after: { Rôles: input.roleIds.map(roleName).join(', '), Email: user.email },
            }),
          ],
        }),
      );
    });
  }
  update(
    id: string,
    input: Pick<BinovUserInput, 'name' | 'email'>,
    expectedRevision: number,
  ): Observable<BinovUser> {
    return defer(() => {
      this.guard();
      const previous = this.records.find((item) => item.id === id);
      if (!previous) throw new Error('Utilisateur introuvable.');
      const issues = [
        ...userInputIssues({ ...input, roleIds: previous.roleIds }, this.records, id),
      ];
      if (previous.revision !== expectedRevision)
        issues.push('La fiche a changé. Actualisez avant d’enregistrer.');
      if (issues.length) throw new Error(issues.join(' '));
      const next: BinovUser = {
        ...previous,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        revision: previous.revision + 1,
        updatedAt: new Date().toISOString(),
      };
      return of(
        this.store({
          ...next,
          history: [
            this.event(next, {
              action: 'update',
              title: 'Informations modifiées',
              reason: 'Nom ou email mis à jour.',
              before: { Nom: previous.name, Email: previous.email },
              after: { Nom: next.name, Email: next.email },
            }),
            ...previous.history,
          ],
        }),
      );
    });
  }
  execute(id: string, command: BinovUserCommand): Observable<BinovUser> {
    return defer(() => {
      this.guard();
      const previous = this.records.find((item) => item.id === id);
      if (!previous) throw new Error('Utilisateur introuvable.');
      const issues = userCommandIssues(previous, this.records, command, this.actor());
      if (issues.length) throw new Error(issues.join(' '));
      const reason = command.reason.trim();
      const now = new Date().toISOString();
      const base: BinovUser = { ...previous, revision: previous.revision + 1, updatedAt: now };
      const changed: Pick<BinovUserEvent, 'action' | 'title' | 'before' | 'after'> =
        command.action === 'roles'
          ? {
              action: 'roles',
              title: 'Rôles modifiés',
              before: { Rôles: previous.roleIds.map(roleName).join(', ') },
              after: { Rôles: (command.roleIds ?? []).map(roleName).join(', ') },
            }
          : command.action === 'deactivate'
            ? {
                action: 'deactivate',
                title: 'Compte désactivé',
                before: { Statut: 'Actif' },
                after: { Statut: 'Désactivé' },
              }
            : {
                action: 'activate',
                title: 'Compte réactivé',
                before: { Statut: 'Désactivé' },
                after: { Statut: 'Actif' },
              };
      const next: BinovUser = {
        ...base,
        ...(command.action === 'roles'
          ? { roleIds: [...(command.roleIds ?? [])] }
          : { state: command.action === 'activate' ? ('active' as const) : ('inactive' as const) }),
      };
      return of(
        this.store({
          ...next,
          history: [this.event(next, { ...changed, reason }), ...previous.history],
        }),
      );
    });
  }
}
export const BINOV_USER_REPOSITORY = new InjectionToken<BinovUserRepository>(
  'BinovUserRepository',
  { providedIn: 'root', factory: () => inject(InMemoryBinovUserRepository) },
);
