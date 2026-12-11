import type { Routes } from '@angular/router';

export const ACCOUNTING_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./accounting-page.component').then((module) => module.AccountingPageComponent),
  },
  {
    path: 'ecritures/nouvelle',
    data: { breadcrumb: 'Nouvelle écriture' },
    loadComponent: () =>
      import('./entry-editor.component').then((module) => module.EntryEditorComponent),
  },
  {
    path: 'ecritures/:id',
    data: { breadcrumb: 'Écriture' },
    loadComponent: () =>
      import('./entry-editor.component').then((module) => module.EntryEditorComponent),
  },
];
