import type { Routes } from '@angular/router';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';
import { CollectionStore } from './collection.store';
export const COLLECTION_ROUTES: Routes = [
  {
    path: '',
    providers: [CollectionStore],
    canDeactivate: [tenantUnsavedGuard],
    loadComponent: () =>
      import('./collection.component').then((module) => module.CollectionComponent),
  },
];
