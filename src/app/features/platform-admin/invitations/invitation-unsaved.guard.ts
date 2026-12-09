import type { CanDeactivateFn } from '@angular/router';
export const invitationUnsavedGuard: CanDeactivateFn<{ hasUnsavedChanges(): boolean }> = (
  component,
) =>
  !component.hasUnsavedChanges() ||
  globalThis.confirm('Quitter sans enregistrer les modifications de l’invitation ?');
