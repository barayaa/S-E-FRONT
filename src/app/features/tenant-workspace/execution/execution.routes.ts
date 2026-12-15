import type { Routes } from '@angular/router';

export const EXECUTION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./execution-page/execution-page.component').then(
        (module) => module.ExecutionPageComponent,
      ),
  },
  {
    path: 'activites/:activityId',
    loadComponent: () =>
      import('./activity-execution/activity-execution.component').then(
        (module) => module.ActivityExecutionComponent,
      ),
  },
];
