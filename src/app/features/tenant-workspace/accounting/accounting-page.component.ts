import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ChartOfAccountsComponent } from './chart-of-accounts.component';
import { EntriesListComponent } from './entries-list.component';
import { GeneralLedgerComponent } from './general-ledger.component';
import { PeriodsComponent } from './periods.component';
import { TrialBalanceComponent } from './trial-balance.component';

type View = 'ecritures' | 'balance' | 'grand-livre' | 'comptes' | 'periodes';

const VIEWS: readonly { readonly code: View; readonly label: string }[] = [
  { code: 'ecritures', label: 'Écritures' },
  { code: 'balance', label: 'Balance' },
  { code: 'grand-livre', label: 'Grand livre' },
  { code: 'comptes', label: 'Plan de comptes' },
  { code: 'periodes', label: 'Périodes' },
];

/**
 * Comptabilité de l'organisation (M11, lot 1). L'onglet est porté par l'adresse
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
    TrialBalanceComponent,
    GeneralLedgerComponent,
    ChartOfAccountsComponent,
    PeriodsComponent,
  ],
  templateUrl: './accounting-page.component.html',
  styleUrls: ['../workspace-common.scss', './accounting.scss'],
})
export class AccountingPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);

  readonly views = VIEWS;
  readonly canWrite = computed(() => this.session.has('journal:write'));

  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly view = computed<View>(() => {
    const value = this.query().get('vue');
    return VIEWS.some((item) => item.code === value) ? (value as View) : 'ecritures';
  });

  select(view: View): void {
    void this.router.navigate([], { queryParams: { vue: view }, replaceUrl: true });
  }
}
