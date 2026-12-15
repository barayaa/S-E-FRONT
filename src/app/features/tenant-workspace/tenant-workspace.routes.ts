import { inject, provideEnvironmentInitializer } from '@angular/core';
import type { Routes } from '@angular/router';
import { provideNotConnected } from './data-source.providers';
import { tenantAccessGuard, tenantUnsavedGuard } from './administration/tenant-access.guard';
import { TenantAdministrationStore } from './administration/tenant-administration.store';
import { TENANT_ADMINISTRATION_REPOSITORY } from './administration/tenant-administration.repository';
import { HttpTenantAdministrationRepository } from './administration/http-tenant-administration.repository';
import { ProjectDraftService } from './projects/project-draft.service';
import { ProjectStore } from './projects/project.store';
import { PROJECT_REPOSITORY } from './projects/project.repository';
import { HttpProjectRepository } from './projects/http-project.repository';
import { ResultIndicatorLinks } from './logical-framework/result-indicator-links';
import { LOGICAL_FRAMEWORK_REPOSITORY } from './logical-framework/logical-framework.repository';
import { INDICATOR_REPOSITORY } from './indicators/indicator.repository';
import { EXECUTION_REPOSITORY } from './execution/execution.repository';
import { FINANCE_REPOSITORY } from './finance/finance.repository';

const users = () =>
  import('./administration/tenant-users/tenant-users.component').then(
    (module) => module.TenantUsersComponent,
  );
export const TENANT_WORKSPACE_ROUTES: Routes = [
  {
    path: '',
    providers: [
      // Raccordés au backend.
      { provide: TENANT_ADMINISTRATION_REPOSITORY, useClass: HttpTenantAdministrationRepository },
      TenantAdministrationStore,
      { provide: PROJECT_REPOSITORY, useClass: HttpProjectRepository },
      ProjectStore,
      // La liste des projets est chargée dès l'ouverture de l'espace, quelle que soit la page :
      // sinon un rechargement direct d'un module (ex. M02) n'a aucun projet à proposer.
      provideEnvironmentInitializer(() => inject(ProjectStore)),
      ProjectDraftService,

      // En attente de leur tranche d'intégration (absents du menu).
      ResultIndicatorLinks,
      provideNotConnected(LOGICAL_FRAMEWORK_REPOSITORY, 'Cadre logique'),
      provideNotConnected(INDICATOR_REPOSITORY, 'Indicateurs'),
      provideNotConnected(EXECUTION_REPOSITORY, 'Exécution'),
      provideNotConnected(FINANCE_REPOSITORY, 'Budget et finances'),
    ],
    canActivateChild: [tenantAccessGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Mon espace | BINOV',
        data: { breadcrumb: 'Vue d’ensemble' },
        loadComponent: () => import('./home/home.component').then((module) => module.HomeComponent),
      },
      {
        path: 'synthese',
        title: 'Synthèse du projet | BINOV',
        data: { breadcrumb: 'Synthèse du projet' },
        loadComponent: () =>
          import('./synthesis/project-synthesis/project-synthesis.component').then(
            (module) => module.ProjectSynthesisComponent,
          ),
      },
      {
        path: 'synthese/composantes/:componentKey',
        title: 'Composante | BINOV',
        data: { breadcrumb: 'Composante' },
        loadComponent: () =>
          import('./synthesis/component-synthesis/component-synthesis.component').then(
            (module) => module.ComponentSynthesisComponent,
          ),
      },
      {
        path: 'modules/M01',
        pathMatch: 'full',
        title: 'Projets et programmes | BINOV',
        data: { permission: 'module.M01.read', breadcrumb: 'Projets et programmes' },
        loadComponent: () =>
          import('./projects/portfolio-list/portfolio-list.component').then(
            (m) => m.PortfolioListComponent,
          ),
      },
      {
        path: 'modules/M01/bailleurs-et-partenaires',
        title: 'Bailleurs, partenaires et secteurs | BINOV',
        data: { permission: 'module.M01.read', breadcrumb: 'Bailleurs, partenaires et secteurs' },
        loadComponent: () =>
          import('./projects/partners/funding-partners/funding-partners.component').then(
            (m) => m.FundingPartnersComponent,
          ),
      },
      ...(['projets', 'programmes'] as const).flatMap((segment) => [
        {
          path: `modules/M01/${segment}/nouveau`,
          pathMatch: 'full' as const,
          redirectTo: `/tenant-workspace/modules/M01?nouveau=${segment === 'projets' ? 'project' : 'program'}`,
        },
        {
          path: `modules/M01/${segment}/:id/modifier`,
          title: 'Modifier le dossier | BINOV',
          data: {
            kind: segment === 'projets' ? 'project' : 'program',
            permission: 'module.M01.update',
            breadcrumb: 'Modifier le dossier',
          },
          canDeactivate: [tenantUnsavedGuard],
          loadComponent: () =>
            import('./projects/portfolio-editor/portfolio-editor.component').then(
              (m) => m.PortfolioEditorComponent,
            ),
        },
        {
          path: `modules/M01/${segment}/:id`,
          title: 'Dossier | BINOV',
          data: {
            kind: segment === 'projets' ? 'project' : 'program',
            permission: 'module.M01.read',
            breadcrumb: 'Dossier',
          },
          canDeactivate: [tenantUnsavedGuard],
          loadComponent: () =>
            import('./projects/portfolio-detail/portfolio-detail.component').then(
              (m) => m.PortfolioDetailComponent,
            ),
        },
      ]),
      {
        path: 'modules/M02',
        title: 'Cadre logique | BINOV',
        data: { permission: 'module.M02.read', breadcrumb: 'Cadre logique' },
        loadChildren: () =>
          import('./logical-framework/logical-framework.routes').then(
            (module) => module.LOGICAL_FRAMEWORK_ROUTES,
          ),
      },
      {
        path: 'modules/M03',
        title: 'Indicateurs | BINOV',
        data: { permission: 'module.M03.read', breadcrumb: 'Indicateurs' },
        loadChildren: () =>
          import('./indicators/indicator.routes').then((module) => module.INDICATOR_ROUTES),
      },
      {
        path: 'modules/M05',
        title: 'Suivi de l’exécution | BINOV',
        data: { permission: 'module.M05.read', breadcrumb: 'Suivi de l’exécution' },
        loadChildren: () =>
          import('./execution/execution.routes').then((module) => module.EXECUTION_ROUTES),
      },
      {
        path: 'modules/M04',
        title: 'Collecte de données | BINOV',
        data: { permission: 'module.M04.read', breadcrumb: 'Collecte de données' },
        loadChildren: () =>
          import('./collection/collection.routes').then((module) => module.COLLECTION_ROUTES),
      },
      {
        path: 'modules/M06',
        title: 'Analyse et reporting | BINOV',
        data: { permission: 'module.M06.read', breadcrumb: 'Analyse et reporting' },
        loadChildren: () =>
          import('./reporting/reporting.routes').then((module) => module.REPORTING_ROUTES),
      },
      {
        path: 'modules/M07',
        title: 'Évaluation | BINOV',
        data: { permission: 'module.M07.read', breadcrumb: 'Évaluation' },
        loadChildren: () =>
          import('./evaluation/evaluation.routes').then((module) => module.EVALUATION_ROUTES),
      },
      {
        path: 'modules/M08',
        title: 'Bénéficiaires | BINOV',
        data: { permission: 'module.M08.read', breadcrumb: 'Bénéficiaires' },
        loadChildren: () =>
          import('./beneficiaries/beneficiaries.routes').then(
            (module) => module.BENEFICIARIES_ROUTES,
          ),
      },
      {
        path: 'modules/M09',
        title: 'Risques et incidents | BINOV',
        data: { permission: 'module.M09.read', breadcrumb: 'Risques et incidents' },
        loadChildren: () => import('./risks/risks.routes').then((module) => module.RISKS_ROUTES),
      },
      {
        path: 'modules/M10',
        title: 'Bibliothèque documentaire | BINOV',
        data: { permission: 'module.M10.read', breadcrumb: 'Bibliothèque documentaire' },
        loadChildren: () =>
          import('./documents/documents.routes').then((module) => module.DOCUMENTS_ROUTES),
      },
      {
        path: 'modules/M11',
        title: 'Finances et comptabilité | BINOV',
        data: { permission: 'module.M11.read', breadcrumb: 'Finances et comptabilité' },
        loadChildren: () =>
          import('./accounting/accounting.routes').then((module) => module.ACCOUNTING_ROUTES),
      },
      // Ancien écran « Budget et finances », jamais raccordé au serveur : les lignes budgétaires
      // sont dans la fiche projet (onglet Budget), conventions et dépenses dans le module M11.
      { path: 'finances', pathMatch: 'full', redirectTo: 'modules/M11' },
      { path: 'finances/:section', redirectTo: 'modules/M11' },
      {
        path: 'modules/:code',
        title: 'Module | BINOV',
        data: { breadcrumb: 'Module' },
        loadComponent: () =>
          import('./pending/tenant-pending/tenant-pending.component').then(
            (module) => module.TenantPendingComponent,
          ),
      },
      {
        path: 'utilisateurs',
        title: 'Utilisateurs | BINOV',
        data: { breadcrumb: 'Utilisateurs', mode: 'list', permission: 'users.read' },
        loadComponent: users,
      },
      {
        path: 'utilisateurs/nouveau',
        title: 'Ajouter un utilisateur | BINOV',
        data: { breadcrumb: 'Ajouter un utilisateur', mode: 'create', permission: 'users.manage' },
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: users,
      },
      {
        path: 'utilisateurs/:id/modifier',
        title: 'Modifier un utilisateur | BINOV',
        data: { breadcrumb: 'Modifier un utilisateur', mode: 'edit', permission: 'users.manage' },
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: users,
      },
      {
        path: 'utilisateurs/:id',
        title: 'Fiche utilisateur | BINOV',
        data: { breadcrumb: 'Fiche utilisateur', mode: 'detail', permission: 'users.read' },
        loadComponent: users,
      },
      {
        path: 'roles',
        title: 'Rôles et permissions | BINOV',
        data: { breadcrumb: 'Rôles et permissions', permission: 'roles.read' },
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: () =>
          import('./administration/tenant-roles/tenant-roles.component').then(
            (module) => module.TenantRolesComponent,
          ),
      },
      {
        path: 'referentiels',
        title: 'Structure et référentiels | BINOV',
        data: { breadcrumb: 'Structure et référentiels', permission: 'references.read' },
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: () =>
          import('./administration/tenant-references/tenant-references.component').then(
            (module) => module.TenantReferencesComponent,
          ),
      },
      {
        path: 'parametres',
        title: 'Paramètres | BINOV',
        data: { breadcrumb: 'Paramètres', permission: 'settings.read' },
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: () =>
          import('./administration/tenant-settings/tenant-settings.component').then(
            (module) => module.TenantSettingsComponent,
          ),
      },
      {
        path: 'profil',
        title: 'Mon profil | BINOV',
        data: { breadcrumb: 'Mon profil' },
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: () =>
          import('./administration/tenant-profile/tenant-profile.component').then(
            (module) => module.TenantProfileComponent,
          ),
      },
      {
        path: 'audit',
        title: 'Journal d’audit | BINOV',
        data: { breadcrumb: 'Journal d’audit', permission: 'audit.read' },
        loadComponent: () =>
          import('./administration/tenant-audit/tenant-audit.component').then(
            (module) => module.TenantAuditComponent,
          ),
      },
      {
        path: 'notifications',
        title: 'Notifications | BINOV',
        data: { breadcrumb: 'Notifications' },
        loadComponent: () =>
          import('./administration/tenant-notifications/tenant-notifications.component').then(
            (module) => module.TenantNotificationsComponent,
          ),
      },
      {
        path: 'acces-refuse',
        title: 'Accès refusé | BINOV',
        data: { breadcrumb: 'Accès refusé', denied: true },
        loadComponent: () =>
          import('./pending/tenant-pending/tenant-pending.component').then(
            (module) => module.TenantPendingComponent,
          ),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
