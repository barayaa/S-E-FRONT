import { computed, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import {
  Router,
  type ActivatedRouteSnapshot,
  type CanActivateFn,
  type CanDeactivateFn,
  type UrlTree,
} from '@angular/router';
import { filter, map, take } from 'rxjs';
import { TenantAdministrationStore } from './tenant-administration.store';

/**
 * Masque les pages auxquelles l'utilisateur n'a pas droit. Ce n'est pas une frontière
 * de sécurité : chaque appel reste contrôlé par le backend.
 */
export const tenantAccessGuard: CanActivateFn = (route) => {
  const store = inject(TenantAdministrationStore);
  const router = inject(Router);
  const denied = () => router.createUrlTree(['/tenant-workspace/acces-refuse']);

  store.context.synchronizeIdentity();

  const evaluate = (): boolean | UrlTree => {
    const path = route.routeConfig?.path;
    if (path === 'acces-refuse' || path === '') return true;

    if (!store.context.canWork()) return denied();
    return hasAccess(route, store) ? true : denied();
  };

  // Contexte et droits arrivent du backend de façon asynchrone.
  const ready = computed(
    () => !store.context.loading() && (!store.context.canWork() || store.settled()),
  );

  return ready() ? evaluate() : toObservable(ready).pipe(filter(Boolean), take(1), map(evaluate));
};

function hasAccess(route: ActivatedRouteSnapshot, store: TenantAdministrationStore): boolean {
  const code = route.paramMap.get('code');
  const permission = code
    ? `module.${code}.read`
    : (route.data['permission'] as string | undefined);

  if (permission?.startsWith('module.')) {
    const modulePermission = permission.split('.').slice(0, 2).join('.');
    if (!store.can(`${modulePermission}.read`)) return false;
  }
  if (permission && !store.can(permission)) return false;
  if (code && !store.context.modules().some((module) => module.code === code)) return false;

  return true;
}

export interface UnsavedTenantEditor {
  hasUnsavedChanges(): boolean;
}

export const tenantUnsavedGuard: CanDeactivateFn<UnsavedTenantEditor> = (component) =>
  // `?.` : un composant qui n'implémente pas la méthode ne bloque pas la navigation.
  !component?.hasUnsavedChanges?.() ||
  globalThis.confirm('Quitter cette page sans enregistrer les modifications ?');
