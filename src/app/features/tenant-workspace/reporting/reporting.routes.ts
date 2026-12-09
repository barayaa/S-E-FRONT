import type { Routes } from '@angular/router';
import { provideNotConnected } from '../data-source.providers';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';
import { REPORTING_REPOSITORY } from './reporting.repository';
import { ReportingStore } from './reporting.store';
export const REPORTING_ROUTES: Routes = [
  {
    path: '',
    providers: [provideNotConnected(REPORTING_REPOSITORY, 'Analyse et rapports'), ReportingStore],
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./reporting.component').then((module) => module.ReportingComponent),
  },
];
