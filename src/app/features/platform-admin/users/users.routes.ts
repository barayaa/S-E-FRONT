import type { Routes } from '@angular/router';
import { binovUserUnsavedGuard } from './binov-user-unsaved.guard';

export const BINOV_USER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./binov-user-list/binov-user-list.component').then((m) => m.BinovUserListComponent),
  },
  {
    path: 'nouveau',
    title: 'Inviter un utilisateur BINOV | BINOV',
    data: { breadcrumb: 'Inviter un utilisateur' },
    canDeactivate: [binovUserUnsavedGuard],
    loadComponent: () =>
      import('./binov-user-form/binov-user-form.component').then((m) => m.BinovUserFormComponent),
  },
  {
    path: 'roles',
    title: 'Rôles BINOV | BINOV',
    data: { breadcrumb: 'Rôles et permissions' },
    loadComponent: () =>
      import('./binov-roles/binov-roles.component').then((m) => m.BinovRolesComponent),
  },
  {
    path: ':id/modifier',
    title: 'Modifier l’utilisateur BINOV | BINOV',
    data: { breadcrumb: 'Modifier l’utilisateur' },
    canDeactivate: [binovUserUnsavedGuard],
    loadComponent: () =>
      import('./binov-user-form/binov-user-form.component').then((m) => m.BinovUserFormComponent),
  },
  {
    path: ':id',
    title: 'Fiche utilisateur BINOV | BINOV',
    data: { breadcrumb: 'Fiche utilisateur' },
    canDeactivate: [binovUserUnsavedGuard],
    loadComponent: () =>
      import('./binov-user-detail/binov-user-detail.component').then(
        (m) => m.BinovUserDetailComponent,
      ),
  },
];
