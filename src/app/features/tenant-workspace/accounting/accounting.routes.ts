import type { Routes } from '@angular/router';

export const ACCOUNTING_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./accounting-page/accounting-page.component').then(
        (module) => module.AccountingPageComponent,
      ),
  },
  {
    path: 'depenses/nouvelle',
    data: { breadcrumb: 'Nouvelle demande' },
    loadComponent: () =>
      import('./expense-form/expense-form.component').then((module) => module.ExpenseFormComponent),
  },
  {
    path: 'depenses/:id/modifier',
    data: { breadcrumb: 'Modifier la demande' },
    loadComponent: () =>
      import('./expense-form/expense-form.component').then((module) => module.ExpenseFormComponent),
  },
  {
    path: 'depenses/:id',
    data: { breadcrumb: 'Dépense' },
    loadComponent: () =>
      import('./expense-detail/expense-detail.component').then(
        (module) => module.ExpenseDetailComponent,
      ),
  },
  {
    path: 'ecritures/nouvelle',
    data: { breadcrumb: 'Nouvelle écriture' },
    loadComponent: () =>
      import('./entry-editor/entry-editor.component').then((module) => module.EntryEditorComponent),
  },
  {
    path: 'ecritures/:id',
    data: { breadcrumb: 'Écriture' },
    loadComponent: () =>
      import('./entry-editor/entry-editor.component').then((module) => module.EntryEditorComponent),
  },
];
