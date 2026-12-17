import { inject } from '@angular/core';
import { Router, type Routes } from '@angular/router';

export const ACCOUNTING_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./accounting-page/accounting-page.component').then(
        (module) => module.AccountingPageComponent,
      ),
  },
  // Les dépenses s'ouvrent en modale sur la page (`?depense=<id>`, `&modifier=1` pour le
  // formulaire) ; ces adresses restent valides pour les liens déjà partagés.
  {
    path: 'depenses/:id/modifier',
    redirectTo: ({ params }) =>
      inject(Router).createUrlTree(['/tenant-workspace/modules/M11'], {
        queryParams: { vue: 'depenses', depense: params['id'], modifier: 1 },
      }),
  },
  {
    path: 'depenses/:id',
    redirectTo: ({ params }) =>
      inject(Router).createUrlTree(['/tenant-workspace/modules/M11'], {
        queryParams: { vue: 'depenses', depense: params['id'] },
      }),
  },
  // Les écritures s'ouvrent en modale sur la page (`?vue=ecritures&ecriture=<id>`) ; ces
  // adresses restent valides pour les liens déjà partagés.
  {
    path: 'ecritures/:id',
    redirectTo: ({ params }) =>
      inject(Router).createUrlTree(['/tenant-workspace/modules/M11'], {
        queryParams: { vue: 'ecritures', ecriture: params['id'] },
      }),
  },
];
