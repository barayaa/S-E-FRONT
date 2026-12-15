import type { Routes } from '@angular/router';
import { tenantUnsavedGuard } from '../administration/tenant-access.guard';
import { FinanceStore } from './finance.store';
export const FINANCE_ROUTES: Routes = [
  {
    path: '',
    providers: [FinanceStore],
    loadComponent: () =>
      import('./finance-shell/finance-shell.component').then(
        (module) => module.FinanceShellComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./finance-overview/finance-overview.component').then(
            (module) => module.FinanceOverviewComponent,
          ),
      },
      {
        path: 'lignes',
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: () =>
          import('./finance-lines/finance-lines.component').then(
            (module) => module.FinanceLinesComponent,
          ),
      },
      {
        path: 'engagements',
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: () =>
          import('./finance-commitments/finance-commitments.component').then(
            (module) => module.FinanceCommitmentsComponent,
          ),
      },
      {
        path: 'depenses',
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: () =>
          import('./finance-expenses/finance-expenses.component').then(
            (module) => module.FinanceExpensesComponent,
          ),
      },
      {
        path: 'bailleurs',
        canDeactivate: [tenantUnsavedGuard],
        loadComponent: () =>
          import('./finance-funders/finance-funders.component').then(
            (module) => module.FinanceFundersComponent,
          ),
      },
      {
        path: 'etats',
        loadComponent: () =>
          import('./finance-reports/finance-reports.component').then(
            (module) => module.FinanceReportsComponent,
          ),
      },
    ],
  },
];
