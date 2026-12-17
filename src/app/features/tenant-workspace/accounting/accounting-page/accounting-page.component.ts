import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { type Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { NotificationInboxService } from '../../../../core/services/notification-inbox.service';
import { localToday } from '../../../../shared/utils/local-date';
import { ExpensesApiService } from '../expenses-api.service';
import { FinanceOpsApiService } from '../finance-ops-api.service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { EntryEditorComponent, NEW_ENTRY } from '../entry-editor/entry-editor.component';
import { ExpenseDetailComponent } from '../expense-detail/expense-detail.component';
import { ExpenseFormComponent, NEW_EXPENSE } from '../expense-form/expense-form.component';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { ProjectStore } from '../../projects/project.store';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { ChartOfAccountsComponent } from '../chart-of-accounts/chart-of-accounts.component';
import { ExpensesListComponent } from '../expenses-list/expenses-list.component';
import { FinanceSettingsComponent } from '../finance-settings/finance-settings.component';
import { EntriesListComponent } from '../entries-list/entries-list.component';
import { GeneralLedgerComponent } from '../general-ledger/general-ledger.component';
import { PeriodsComponent } from '../periods/periods.component';
import { ClosingComponent } from '../closing/closing.component';
import { DonorAgreementsComponent } from '../donor-agreements/donor-agreements.component';
import { TreasuryComponent } from '../treasury/treasury.component';
import { TrialBalanceComponent } from '../trial-balance/trial-balance.component';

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
  /** L'onglet s'affiche si l'utilisateur a au moins un de ces droits ; null : tout le monde. */
  readonly permission: readonly string[] | null;
  /** Ce que l'onglet permet, en une phrase, affiché sous les onglets. */
  readonly hint: string;
}[] = [
  {
    code: 'depenses',
    label: 'Dépenses',
    permission: null,
    hint: 'Chaque demande suit son circuit : validation du coordinateur, achat, paiement, puis justification.',
  },
  {
    code: 'ecritures',
    label: 'Écritures',
    permission: ['journal:write', 'journal:approve'],
    hint: 'Journal comptable en partie double. Les dépenses, virements et fonds reçus y passent automatiquement.',
  },
  {
    code: 'balance',
    label: 'Balance',
    permission: ['journal:write', 'journal:approve', 'finance:settings'],
    hint: 'Soldes de chaque compte sur la période : le total des débits doit égaler celui des crédits.',
  },
  {
    code: 'grand-livre',
    label: 'Grand livre',
    permission: ['journal:write', 'journal:approve'],
    hint: 'Tous les mouvements d’un compte, ligne par ligne, avec le solde après chaque opération.',
  },
  {
    code: 'comptes',
    label: 'Plan de comptes',
    permission: ['journal:write', 'journal:approve'],
    hint: 'Comptes du référentiel SYCEBNL utilisés par l’organisation.',
  },
  {
    code: 'tresorerie',
    label: 'Trésorerie',
    permission: ['cash:manage', 'cash:close', 'bank:reconcile', 'payment:execute'],
    hint: 'Banques et caisses : soldes, virements internes, arrêtés de caisse et rapprochements bancaires.',
  },
  {
    code: 'bailleurs',
    label: 'Bailleurs',
    permission: ['donor_report:read', 'budget:manage'],
    hint: 'Conventions de financement, tranches attendues et fonds réellement reçus.',
  },
  {
    code: 'periodes',
    label: 'Périodes',
    permission: ['period:close', 'journal:write'],
    hint: 'Mois comptables : un mois clôturé n’accepte plus d’écriture.',
  },
  {
    code: 'cloture',
    label: 'Clôture et états',
    permission: ['period:close', 'journal:approve', 'finance:settings'],
    hint: 'Clôture de l’exercice et états financiers (bilan, compte de résultat).',
  },
  {
    code: 'parametres',
    label: 'Paramètres et fournisseurs',
    permission: ['finance:settings', 'expense:impute'],
    hint: 'Règles appliquées aux dépenses et fournisseurs proposés sur les bons de commande.',
  },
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
    NzModalModule,
    PageHeaderComponent,
    EntryEditorComponent,
    ExpenseDetailComponent,
    ExpenseFormComponent,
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
  styleUrls: ['../../workspace-common.scss', '../accounting.scss'],
})
export class AccountingPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);
  /** Charge le portefeuille : les listes de projets en dépendent, même en lien direct. */
  private readonly portfolio = inject(ProjectStore);
  private readonly expenses = inject(ExpensesApiService);
  private readonly ops = inject(FinanceOpsApiService);
  private readonly inbox = inject(NotificationInboxService);
  private readonly destroyRef = inject(DestroyRef);

  /** Nombre d'actions qui attendent l'utilisateur, par onglet (pastille rouge). */
  readonly todo = signal<Partial<Record<View, number>>>({});

  readonly views = computed(() =>
    VIEWS.filter(
      (item) => !item.permission || item.permission.some((code) => this.session.has(code)),
    ),
  );
  readonly canWrite = computed(() => this.session.has('journal:write'));
  readonly canRequest = computed(() => this.session.has('expense:request'));

  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly current = computed(() => VIEWS.find((item) => item.code === this.view()) ?? VIEWS[0]!);

  readonly view = computed<View>(() => {
    const value = this.query().get('vue');
    return this.views().some((item) => item.code === value) ? (value as View) : 'depenses';
  });

  /** Écriture ouverte dans la modale (`?ecriture=<id>` ou `nouvelle`), sinon null. */
  readonly openEntry = computed(() => this.query().get('ecriture'));
  readonly newEntry = NEW_ENTRY;
  /** Incrémenté à chaque modification dans la modale : la liste des écritures se recharge. */
  readonly entriesVersion = signal(0);

  /** Dépense ouverte (`?depense=<id>` ou `nouvelle`) ; `modifier=1` affiche le formulaire. */
  readonly openExpense = computed(() => this.query().get('depense'));
  readonly expenseForm = computed(
    () => this.openExpense() === NEW_EXPENSE || this.query().get('modifier') === '1',
  );
  readonly newExpense = NEW_EXPENSE;
  readonly expensesVersion = signal(0);

  closeExpense(): void {
    void this.router.navigate([], {
      queryParams: { depense: null, modifier: null },
      queryParamsHandling: 'merge',
    });
  }

  /** Annuler une modification revient à la fiche ; annuler une création ferme. */
  cancelExpenseForm(): void {
    if (this.openExpense() === NEW_EXPENSE) this.closeExpense();
    else
      void this.router.navigate([], {
        queryParams: { modifier: null },
        queryParamsHandling: 'merge',
      });
  }

  closeEntry(): void {
    void this.router.navigate([], {
      queryParams: { ecriture: null },
      queryParamsHandling: 'merge',
    });
  }

  constructor() {
    // Recompté à chaque changement d'onglet (une action vient peut-être d'être faite) et à
    // chaque nouvelle notification.
    effect(() => {
      this.view();
      this.inbox.unreadCount();
      this.portfolio.projects();
      untracked(() => this.countTodo());
    });
  }

  select(view: View): void {
    void this.router.navigate([], { queryParams: { vue: view }, replaceUrl: true });
  }

  // Pastilles « à faire » --------------------------------------------------------------------

  private countTodo(): void {
    const finance = this.session.has('finance:read');

    forkJoin({
      depenses: this.safe(this.expenses.list({ toDo: true }).pipe(map((items) => items.length))),
      tresorerie: finance ? this.safe(this.treasuryTodo()) : of(0),
      bailleurs:
        finance && this.session.has('cash:manage') ? this.safe(this.tranchesToReceive()) : of(0),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((counts) => this.todo.set(counts));
  }

  /** Virements, arrêtés de caisse et rapprochements que l'utilisateur peut valider. */
  private treasuryTodo(): Observable<number> {
    const pending = (items: readonly { availableActions: readonly string[] }[]) =>
      items.filter((item) => item.availableActions.includes('validate')).length;

    return this.ops.treasuryAccounts().pipe(
      switchMap((accounts) =>
        forkJoin([
          this.ops.transfers().pipe(map(pending)),
          ...accounts.map((account) =>
            account.type === 'CASH'
              ? this.ops.cashCounts(account.id).pipe(map(pending))
              : this.ops.reconciliations(account.id).pipe(map(pending)),
          ),
        ]),
      ),
      map((counts) => counts.reduce((sum, count) => sum + count, 0)),
    );
  }

  /** Tranches de convention attendues à ce jour et pas encore encaissées. */
  private tranchesToReceive(): Observable<number> {
    const projects = this.portfolio.projects();
    if (!projects.length) return of(0);
    const today = localToday();

    return forkJoin(projects.map((project) => this.safe(this.ops.agreements(project.id), []))).pipe(
      map(
        (lists) =>
          lists
            .flat()
            .flatMap((agreement) => agreement.tranches)
            .filter((tranche) => !tranche.receivedAt && tranche.expectedDate <= today).length,
      ),
    );
  }

  /** Un onglet qui échoue (droit manquant) n'empêche pas les autres de se compter. */
  private safe<T>(source: Observable<T>, fallback?: T): Observable<T> {
    return source.pipe(catchError(() => of((fallback ?? 0) as T)));
  }
}
