import type { Routes } from '@angular/router';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';
import { ExecutionStore } from './execution.store';
export const EXECUTION_ROUTES: Routes = [
  {
    path: '',
    providers: [ExecutionStore],
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./execution.component').then((module) => module.ExecutionComponent),
  },
];
