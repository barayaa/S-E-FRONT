import type { CanDeactivateFn } from '@angular/router';
export const organizationDetailUnsavedGuard: CanDeactivateFn<{ hasUnsavedChanges(): boolean }> = (
  component,
) =>
  !component.hasUnsavedChanges() ||
  globalThis.confirm('Quitter sans enregistrer le motif de cette opération ?');
