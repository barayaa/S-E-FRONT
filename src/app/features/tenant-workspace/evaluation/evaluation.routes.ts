import type { Routes } from '@angular/router';

export const EVALUATION_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./evaluations-page/evaluations-page.component').then(
        (module) => module.EvaluationsPageComponent,
      ),
  },
  {
    path: ':evaluationId',
    loadComponent: () =>
      import('./evaluation-detail/evaluation-detail.component').then(
        (module) => module.EvaluationDetailComponent,
      ),
  },
];
