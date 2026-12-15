import type { Routes } from '@angular/router';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';

export const LOGICAL_FRAMEWORK_ROUTES: Routes = [
  {
    path: '',
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./logframe-page/logframe-page.component').then(
        (module) => module.LogframePageComponent,
      ),
  },
];
