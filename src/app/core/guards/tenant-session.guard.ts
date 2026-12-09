import { inject } from '@angular/core';
import { Router, type CanMatchFn } from '@angular/router';
import { map } from 'rxjs';
import { AuthSessionService } from '../services/auth-session.service';

/**
 * Espace organisation : exige une session réelle, restaurée si besoin grâce au refresh
 * token. Ce n'est pas une frontière de sécurité : chaque appel reste contrôlé par le backend.
 */
export const tenantSessionGuard: CanMatchFn = () => {
  const router = inject(Router);

  return inject(AuthSessionService)
    .restore()
    .pipe(map((authenticated) => authenticated || router.createUrlTree(['/connexion'])));
};
