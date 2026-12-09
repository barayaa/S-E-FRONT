import { inject } from '@angular/core';
import { Router, type CanMatchFn } from '@angular/router';
import { DATA_ACCESS_MODE } from '../services/data-access-mode';
import { DemoSessionService } from '../services/demo-session.service';
/**
 * Espace « Administration BINOV », toujours en démonstration (le backend n'a pas de
 * gestion multi-organisations). Aucune autorisation serveur n'est déduite de ces guards.
 */
export const demoAccessGuard: CanMatchFn = () => {
  const session = inject(DemoSessionService);
  return (
    (inject(DATA_ACCESS_MODE) === 'demo' && session.isActive() && !session.tenantIdentity()) ||
    inject(Router).createUrlTree(['/connexion'])
  );
};
export const demoInvitationAccessGuard: CanMatchFn = () =>
  inject(DATA_ACCESS_MODE) === 'demo' || inject(Router).createUrlTree(['/connexion']);
