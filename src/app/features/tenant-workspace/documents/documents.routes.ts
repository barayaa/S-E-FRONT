import type { Routes } from '@angular/router';

export const DOCUMENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./documents-page/documents-page.component').then(
        (module) => module.DocumentsPageComponent,
      ),
  },
];
