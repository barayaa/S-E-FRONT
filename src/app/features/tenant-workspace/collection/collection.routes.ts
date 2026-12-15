import type { Routes } from '@angular/router';

export const COLLECTION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./collection-page/collection-page.component').then(
        (module) => module.CollectionPageComponent,
      ),
  },
  {
    path: 'formulaires/:formId',
    loadComponent: () =>
      import('./form-designer/form-designer.component').then(
        (module) => module.FormDesignerComponent,
      ),
  },
  {
    path: 'formulaires/:formId/saisie',
    loadComponent: () =>
      import('./submission-page/submission-page.component').then(
        (module) => module.SubmissionPageComponent,
      ),
  },
  {
    path: 'collectes/:submissionId',
    loadComponent: () =>
      import('./submission-page/submission-page.component').then(
        (module) => module.SubmissionPageComponent,
      ),
  },
];
