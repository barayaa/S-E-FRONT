import type { Routes } from '@angular/router';

export const BENEFICIARIES_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./beneficiaries-page/beneficiaries-page.component').then(
        (module) => module.BeneficiariesPageComponent,
      ),
  },
  {
    path: ':beneficiaryId',
    loadComponent: () =>
      import('./beneficiary-detail/beneficiary-detail.component').then(
        (module) => module.BeneficiaryDetailComponent,
      ),
  },
];
