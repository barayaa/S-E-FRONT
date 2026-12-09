import type { Routes } from '@angular/router';
import { provideNotConnected } from '../data-source.providers';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';
import { BENEFICIARIES_REPOSITORY } from './beneficiaries.repository';
import { BeneficiariesStore } from './beneficiaries.store';
export const BENEFICIARIES_ROUTES: Routes = [
  {
    path: '',
    providers: [provideNotConnected(BENEFICIARIES_REPOSITORY, 'Bénéficiaires'), BeneficiariesStore],
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./beneficiaries.component').then((module) => module.BeneficiariesComponent),
  },
];
