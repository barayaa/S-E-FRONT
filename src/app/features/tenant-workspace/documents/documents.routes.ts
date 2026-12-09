import type { Routes } from '@angular/router';
import { provideNotConnected } from '../data-source.providers';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';
import { DOCUMENTS_REPOSITORY } from './documents.repository';
import { DocumentsStore } from './documents.store';
export const DOCUMENTS_ROUTES: Routes = [
  {
    path: '',
    providers: [provideNotConnected(DOCUMENTS_REPOSITORY, 'Documents'), DocumentsStore],
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./documents.component').then((module) => module.DocumentsComponent),
  },
];
