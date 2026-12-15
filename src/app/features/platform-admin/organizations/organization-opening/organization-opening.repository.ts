import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, defer, map, switchMap } from 'rxjs';
import { assertDemoAdapter } from '../../../../core/services/data-access-mode';
import type { Organization } from '../organization.model';
import { CENTRAL_INVITATION_REPOSITORY } from '../../invitations/invitation/invitation.repository';
import { PROVISIONING_REPOSITORY } from '../../provisioning/provisioning.repository';
import { type OpeningCommand } from './organization-opening.rules';

export interface OrganizationOpeningRepository {
  execute(id: string, command: OpeningCommand): Observable<Organization>;
}
@Injectable({ providedIn: 'root' })
export class InMemoryOrganizationOpeningRepository implements OrganizationOpeningRepository {
  private readonly invitations = inject(CENTRAL_INVITATION_REPOSITORY);
  private readonly provisioning = inject(PROVISIONING_REPOSITORY);
  constructor() {
    assertDemoAdapter();
  }
  execute(id: string, command: OpeningCommand): Observable<Organization> {
    if (command.action === 'request_provisioning' || command.action === 'confirm_environment') {
      return this.provisioning
        .execute({
          action: command.action === 'request_provisioning' ? 'request' : 'complete',
          organizationId: id,
          expectedOrganizationHistoryLength: command.expectedHistoryLength,
          expectedLicenseRevision: command.expectedLicenseRevision,
          reason:
            command.action === 'request_provisioning'
              ? 'Demande depuis le parcours d’ouverture.'
              : 'Disponibilité confirmée depuis le parcours d’ouverture.',
        })
        .pipe(map((result) => result.organization));
    }
    if (command.action === 'accept_invitation')
      return defer(() => {
        throw new Error('Acceptez l’invitation depuis le parcours de configuration du compte.');
      });
    if (command.action !== 'invite' && command.action !== 'activate')
      return defer(() => {
        throw new Error('Opération d’ouverture inconnue.');
      });
    return this.invitations.list().pipe(
      map((items) => items.find((item) => item.organizationId === id)),
      switchMap((invitation) =>
        this.invitations.execute({
          action: command.action === 'invite' ? 'create' : 'activate',
          organizationId: id,
          expectedRevision: invitation?.revision ?? 0,
          expectedOrganizationHistoryLength: command.expectedHistoryLength,
          expectedLicenseRevision: command.expectedLicenseRevision,
          reason:
            command.action === 'invite'
              ? 'Invitation depuis le parcours d’ouverture.'
              : 'Activation depuis le parcours d’ouverture.',
          recipient: command.administrator,
        }),
      ),
      map((result) => result.organization),
    );
  }
}
export const ORGANIZATION_OPENING_REPOSITORY = new InjectionToken<OrganizationOpeningRepository>(
  'OrganizationOpeningRepository',
  {
    providedIn: 'root',
    factory: () => inject(InMemoryOrganizationOpeningRepository),
  },
);
