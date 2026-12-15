import type { Routes } from '@angular/router';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';

export const INDICATOR_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./indicators-page/indicators-page.component').then(
        (module) => module.IndicatorsPageComponent,
      ),
  },
  {
    path: 'nouveau',
    data: { permission: 'module.M03.create' },
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./indicator-form/indicator-form.component').then(
        (module) => module.IndicatorFormComponent,
      ),
  },
  {
    path: ':id/modifier',
    data: { permission: 'module.M03.update' },
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./indicator-form/indicator-form.component').then(
        (module) => module.IndicatorFormComponent,
      ),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./indicator-view/indicator-view.component').then(
        (module) => module.IndicatorViewComponent,
      ),
  },
];
