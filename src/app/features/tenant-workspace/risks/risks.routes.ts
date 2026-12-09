import type { Routes } from '@angular/router';
import { provideNotConnected } from '../data-source.providers';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';
import { RISKS_REPOSITORY } from './risks.repository';
import { RisksStore } from './risks.store';
export const RISKS_ROUTES: Routes = [
  {
    path: '',
    providers: [provideNotConnected(RISKS_REPOSITORY, 'Risques'), RisksStore],
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () => import('./risks.component').then((module) => module.RisksComponent),
  },
];
