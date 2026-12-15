import type { Routes } from '@angular/router';
import { ADMINISTRATOR_INVITATION_ACCESS } from './core/models/administrator-invitation';
import { createAdministratorInvitationAccess } from './administrator-invitation-access';
import { TENANT_WORKSPACE_SOURCE } from './core/models/tenant-workspace';
import { TenantWorkspaceContext } from './core/services/tenant-workspace-context';
import { createApiTenantWorkspaceSource } from './api-tenant-workspace-source';
import { tenantSessionGuard } from './core/guards/tenant-session.guard';
import { demoAccessGuard, demoInvitationAccessGuard } from './core/guards/demo-access.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'connexion' },
  {
    path: 'connexion',
    title: 'Connexion | BINOV',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'mot-de-passe-oublie',
    title: 'Récupération du mot de passe | BINOV',
    data: { recovery: true },
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'reinitialiser-mot-de-passe',
    title: 'Nouveau mot de passe | BINOV',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component').then(
        (module) => module.ResetPasswordComponent,
      ),
  },
  {
    path: 'invitation/:id/:revision',
    providers: [
      { provide: ADMINISTRATOR_INVITATION_ACCESS, useFactory: createAdministratorInvitationAccess },
    ],
    canMatch: [demoInvitationAccessGuard],
    title: 'Rejoindre votre organisation | BINOV',
    loadComponent: () =>
      import('./features/auth/invitation/accept-invitation/accept-invitation.component').then(
        (module) => module.AcceptInvitationComponent,
      ),
  },
  {
    path: 'platform-admin',
    canMatch: [demoAccessGuard],
    loadComponent: () =>
      import('./layouts/platform-admin-layout/platform-admin-layout.component').then(
        (m) => m.PlatformAdminLayoutComponent,
      ),
    loadChildren: () =>
      import('./features/platform-admin/platform-admin.routes').then(
        (m) => m.PLATFORM_ADMIN_ROUTES,
      ),
  },
  {
    path: 'tenant-workspace',
    canMatch: [tenantSessionGuard],
    providers: [
      TenantWorkspaceContext,
      { provide: TENANT_WORKSPACE_SOURCE, useFactory: createApiTenantWorkspaceSource },
    ],
    loadComponent: () =>
      import('./layouts/tenant-workspace-layout/tenant-workspace-layout.component').then(
        (m) => m.TenantWorkspaceLayoutComponent,
      ),
    loadChildren: () =>
      import('./features/tenant-workspace/tenant-workspace.routes').then(
        (m) => m.TENANT_WORKSPACE_ROUTES,
      ),
  },
  { path: '**', redirectTo: 'connexion' },
];
