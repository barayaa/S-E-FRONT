import { inject } from '@angular/core';
import { map } from 'rxjs';
import type { AdministratorInvitationAccess } from './core/models/administrator-invitation';
import { CENTRAL_INVITATION_REPOSITORY } from './features/platform-admin/invitations/invitation/invitation.repository';

/** Composition du parcours destinataire sans importer l'administration dans auth. */
export function createAdministratorInvitationAccess(): AdministratorInvitationAccess {
  const repository = inject(CENTRAL_INVITATION_REPOSITORY);
  return {
    read: (id, revision) => repository.readPublic(id, revision),
    accept: (command) =>
      repository.accept(command).pipe(
        map((result) => ({
          identity: result.identity,
          organizationActive: result.organization.status === 'active',
        })),
      ),
  };
}
