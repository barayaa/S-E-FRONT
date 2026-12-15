import type { Routes } from '@angular/router';

export const REPORTING_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./reporting-page/reporting-page.component').then(
        (module) => module.ReportingPageComponent,
      ),
  },
];
