import type { Routes } from '@angular/router';
import { provideNotConnected } from '../data-source.providers';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';
import { EVALUATION_REPOSITORY } from './evaluation.repository';
import { EvaluationStore } from './evaluation.store';
export const EVALUATION_ROUTES: Routes = [
  {
    path: '',
    providers: [provideNotConnected(EVALUATION_REPOSITORY, 'Évaluations'), EvaluationStore],
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./evaluation.component').then((module) => module.EvaluationComponent),
  },
];
