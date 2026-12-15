import { organizationDetailUnsavedGuard } from './organizations/organization-detail-unsaved.guard';
import { binovUserUnsavedGuard } from './users/binov-user-unsaved.guard';
import { invitationUnsavedGuard } from './invitations/invitation-unsaved.guard';
import type { Routes } from '@angular/router';
export const PLATFORM_ADMIN_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Tableau de bord | BINOV',
    data: { breadcrumb: 'Tableau de bord' },
    loadComponent: () =>
      import('./dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'organisations',
    title: 'Organisations | BINOV',
    data: { breadcrumb: 'Organisations' },
    loadComponent: () =>
      import('./organizations/organization-list/organization-list.component').then(
        (m) => m.OrganizationListComponent,
      ),
  },
  {
    path: 'organisations/nouvelle',
    title: 'Nouvelle organisation | BINOV',
    data: { breadcrumb: 'Nouvelle organisation' },
    loadComponent: () =>
      import('./organizations/organization-form/organization-form.component').then(
        (m) => m.OrganizationFormComponent,
      ),
  },
  {
    path: 'organisations/:id/modifier',
    title: 'Modifier l’organisation | BINOV',
    data: { breadcrumb: 'Modifier l’organisation' },
    loadComponent: () =>
      import('./organizations/organization-form/organization-form.component').then(
        (m) => m.OrganizationFormComponent,
      ),
  },
  {
    path: 'organisations/:id/ouverture',
    title: 'Ouverture de l’organisation | BINOV',
    data: { breadcrumb: 'Ouverture de l’organisation' },
    loadComponent: () =>
      import('./organizations/organization-opening/organization-opening.component').then(
        (m) => m.OrganizationOpeningComponent,
      ),
  },
  {
    path: 'organisations/:id',
    canDeactivate: [organizationDetailUnsavedGuard],
    title: 'Dossier organisation | BINOV',
    data: { breadcrumb: 'Dossier organisation' },
    loadComponent: () =>
      import('./organizations/organization-detail/organization-detail.component').then(
        (m) => m.OrganizationDetailComponent,
      ),
  },
  {
    path: 'licences',
    title: 'Licences | BINOV',
    data: { breadcrumb: 'Licences' },
    loadComponent: () =>
      import('./licenses/license-list/license-list.component').then((m) => m.LicenseListComponent),
  },
  {
    path: 'licences/nouvelle',
    title: 'Nouvelle licence | BINOV',
    data: { breadcrumb: 'Nouvelle licence' },
    loadComponent: () =>
      import('./licenses/license-form/license-form.component').then((m) => m.LicenseFormComponent),
  },
  {
    path: 'licences/:id/modifier',
    title: 'Modifier la licence | BINOV',
    data: { breadcrumb: 'Modifier la licence' },
    loadComponent: () =>
      import('./licenses/license-form/license-form.component').then((m) => m.LicenseFormComponent),
  },
  {
    path: 'licences/:id',
    title: 'Fiche licence | BINOV',
    data: { breadcrumb: 'Fiche licence' },
    loadComponent: () =>
      import('./licenses/license-detail/license-detail.component').then(
        (m) => m.LicenseDetailComponent,
      ),
  },
  {
    path: 'catalogue',
    title: 'Catalogue des modules | BINOV',
    data: { breadcrumb: 'Catalogue des modules' },
    loadComponent: () =>
      import('./catalog/catalog-list/catalog-list.component').then((m) => m.CatalogListComponent),
  },
  {
    path: 'catalogue/nouveau',
    title: 'Nouveau module | BINOV',
    data: { breadcrumb: 'Nouveau module' },
    loadComponent: () =>
      import('./catalog/catalog-form/catalog-form.component').then((m) => m.CatalogFormComponent),
  },
  {
    path: 'catalogue/:id/modifier',
    title: 'Modifier le module | BINOV',
    data: { breadcrumb: 'Modifier le module' },
    loadComponent: () =>
      import('./catalog/catalog-form/catalog-form.component').then((m) => m.CatalogFormComponent),
  },
  {
    path: 'catalogue/:id',
    title: 'Fiche module | BINOV',
    data: { breadcrumb: 'Fiche module' },
    loadComponent: () =>
      import('./catalog/catalog-detail/catalog-detail.component').then(
        (m) => m.CatalogDetailComponent,
      ),
  },
  {
    path: 'provisionnement',
    title: 'Provisionnement | BINOV',
    data: { breadcrumb: 'Provisionnement' },
    loadComponent: () =>
      import('./provisioning/provisioning-list/provisioning-list.component').then(
        (module) => module.ProvisioningListComponent,
      ),
  },
  {
    path: 'provisionnement/organisation/:organizationId',
    title: 'Préparation de l’organisation | BINOV',
    data: { breadcrumb: 'Préparation de l’organisation' },
    loadComponent: () =>
      import('./provisioning/provisioning-detail/provisioning-detail.component').then(
        (module) => module.ProvisioningDetailComponent,
      ),
  },
  {
    path: 'provisionnement/:id',
    title: 'Opération de provisionnement | BINOV',
    data: { breadcrumb: 'Opération de provisionnement' },
    loadComponent: () =>
      import('./provisioning/provisioning-detail/provisioning-detail.component').then(
        (module) => module.ProvisioningDetailComponent,
      ),
  },
  {
    path: 'invitations',
    title: 'Invitations | BINOV',
    data: { breadcrumb: 'Invitations' },
    loadComponent: () =>
      import('./invitations/invitation/invitation.component').then(
        (module) => module.CentralInvitationComponent,
      ),
  },
  {
    path: 'invitations/nouvelle',
    title: 'Inviter un administrateur | BINOV',
    data: { breadcrumb: 'Inviter un administrateur', create: true },
    canDeactivate: [invitationUnsavedGuard],
    loadComponent: () =>
      import('./invitations/invitation/invitation.component').then(
        (module) => module.CentralInvitationComponent,
      ),
  },
  {
    path: 'invitations/organisation/:organizationId',
    title: 'Invitation de l’organisation | BINOV',
    data: { breadcrumb: 'Invitation de l’organisation' },
    canDeactivate: [invitationUnsavedGuard],
    loadComponent: () =>
      import('./invitations/invitation/invitation.component').then(
        (module) => module.CentralInvitationComponent,
      ),
  },
  {
    path: 'invitations/:id',
    title: 'Dossier d’invitation | BINOV',
    data: { breadcrumb: 'Dossier d’invitation' },
    canDeactivate: [invitationUnsavedGuard],
    loadComponent: () =>
      import('./invitations/invitation/invitation.component').then(
        (module) => module.CentralInvitationComponent,
      ),
  },
  {
    path: 'utilisateurs',
    title: 'Utilisateurs BINOV | BINOV',
    data: { breadcrumb: 'Utilisateurs BINOV' },
    loadChildren: () => import('./users/users.routes').then((module) => module.BINOV_USER_ROUTES),
  },
  {
    path: 'audit',
    title: 'Journal d’audit | BINOV',
    data: { breadcrumb: 'Journal d’audit' },
    loadComponent: () =>
      import('./audit/audit.component').then((module) => module.CentralAuditComponent),
  },
  {
    path: 'notifications',
    title: 'Notifications | BINOV',
    data: { breadcrumb: 'Notifications' },
    loadComponent: () =>
      import('./audit/notifications/notifications.component').then(
        (module) => module.CentralNotificationsComponent,
      ),
  },
  {
    path: 'parametres',
    title: 'Paramètres | BINOV',
    data: { breadcrumb: 'Paramètres' },
    canDeactivate: [binovUserUnsavedGuard],
    loadComponent: () =>
      import('./audit/settings/settings.component').then(
        (module) => module.CentralSettingsComponent,
      ),
  },
];
