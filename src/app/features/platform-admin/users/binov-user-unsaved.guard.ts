import type { CanDeactivateFn } from '@angular/router';
export const binovUserUnsavedGuard: CanDeactivateFn<{ hasUnsavedChanges(): boolean }> = (
  component,
) =>
  !component.hasUnsavedChanges() ||
  globalThis.confirm('Quitter sans enregistrer vos modifications ?');
