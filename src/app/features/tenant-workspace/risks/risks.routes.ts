import type { Routes } from '@angular/router';

export const RISKS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./risks-page/risks-page.component').then((module) => module.RisksPageComponent),
  },
  {
    path: ':riskId',
    loadComponent: () =>
      import('./risk-detail/risk-detail.component').then((module) => module.RiskDetailComponent),
  },
];
