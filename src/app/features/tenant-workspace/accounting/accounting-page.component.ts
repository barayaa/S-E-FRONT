import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { ProjectStore } from '../projects/project.store';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ChartOfAccountsComponent } from './chart-of-accounts.component';
import { ExpensesListComponent } from './expenses-list.component';
import { FinanceSettingsComponent } from './finance-settings.component';
import { EntriesListComponent } from './entries-list.component';
import { GeneralLedgerComponent } from './general-ledger.component';
import { PeriodsComponent } from './periods.component';
import { ClosingComponent } from './closing.component';
import { DonorAgreementsComponent } from './donor-agreements.component';
import { TreasuryComponent } from './treasury.component';
import { TrialBalanceComponent } from './trial-balance.component';

type View =
  | 'depenses'
  | 'ecritures'
  | 'balance'
  | 'grand-livre'
  | 'comptes'
  | 'tresorerie'
  | 'bailleurs'
  | 'cloture'
  | 'periodes'
  | 'parametres';

/** Onglets et droit requis : un demandeur ne voit que ses dépenses. */
const VIEWS: readonly {
  readonly code: View;
  readonly label: string;
  readonly permission: string | null;
}[] = [
  { code: 'depenses', label: 'Dépenses', permission: null },
  { code: 'ecritures', label: 'Écritures', permission: 'finance:read' },
  { code: 'balance', label: 'Balance', permission: 'finance:read' },
  { code: 'grand-livre', label: 'Grand livre', permission: 'finance:read' },
  { code: 'comptes', label: 'Plan de comptes', permission: 'finance:read' },
  { code: 'tresorerie', label: 'Trésorerie', permission: 'finance:read' },
  { code: 'bailleurs', label: 'Bailleurs', permission: 'finance:read' },
  { code: 'periodes', label: 'Périodes', permission: 'finance:read' },
  { code: 'cloture', label: 'Clôture et états', permission: 'finance:read' },
  { code: 'parametres', label: 'Paramètres et fournisseurs', permission: 'finance:read' },
];

/**
 * Finances et comptabilité de l'organisation (M11, lots 1 à 5). L'onglet est porté par l'adresse
 * (`?vue=balance`) : le bouton « retour » du navigateur ramène au bon onglet.
 */
@Component({
  selector: 'binov-accounting-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    NzButtonModule,
    PageHeaderComponent,
    EntriesListComponent,
    ExpensesListComponent,
    FinanceSettingsComponent,
    TrialBalanceComponent,
    GeneralLedgerComponent,
    ChartOfAccountsComponent,
    PeriodsComponent,
    TreasuryComponent,
    DonorAgreementsComponent,
    ClosingComponent,
  ],
  templateUrl: './accounting-page.component.html',
  styleUrls: ['../workspace-common.scss', './accounting.scss'],
})
export class AccountingPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);
  /** Charge le portefeuille : les listes de projets en dépendent, même en lien direct. */
  private readonly portfolio = inject(ProjectStore);

  readonly views = computed(() =>
    VIEWS.filter((item) => !item.permission || this.session.has(item.permission)),
  );
  readonly canWrite = computed(() => this.session.has('journal:write'));
  readonly canRequest = computed(() => this.session.has('expense:request'));

  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly view = computed<View>(() => {
    const value = this.query().get('vue');
    return this.views().some((item) => item.code === value) ? (value as View) : 'depenses';
  });

  select(view: View): void {
    void this.router.navigate([], { queryParams: { vue: view }, replaceUrl: true });
  }
}
