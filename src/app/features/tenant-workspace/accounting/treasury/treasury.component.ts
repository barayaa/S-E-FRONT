import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { DateBoundsDirective } from '../../../../shared/directives/date-bounds.directive';
import { localToday } from '../../../../shared/utils/local-date';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import {
  StatusBadgeComponent,
  type StatusTone,
} from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { amount } from '../accounting-format';
import type {
  CashCount,
  CashTransfer,
  Reconciliation,
  ReconciliationLine,
  TreasuryAccount,
} from '../finance-ops-api.model';
import { FinanceOpsApiService } from '../finance-ops-api.service';

/** Formulaire ouvert en modale. */
type Modal = 'account' | 'transfer' | 'count' | 'reconciliation' | null;

type Status = 'PENDING' | 'DRAFT' | 'VALIDATED' | 'REJECTED';

const STATUS: Record<Status, { readonly label: string; readonly tone: StatusTone }> = {
  PENDING: { label: 'À valider', tone: 'warning' },
  DRAFT: { label: 'À valider', tone: 'warning' },
  VALIDATED: { label: 'Validé', tone: 'success' },
  REJECTED: { label: 'Rejeté', tone: 'danger' },
};

/** Recherche sans accents ni majuscules. */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function sum(accounts: readonly TreasuryAccount[]): number {
  return accounts.reduce((total, item) => total + item.balance, 0);
}

function today(): string {
  return localToday();
}

/**
 * Trésorerie (M11, lot 3) : une liste en cadre (comptes ou virements internes). Le détail
 * d'un compte (arrêtés d'une caisse, rapprochements d'une banque) s'ouvre dans un panneau
 * latéral ; les saisies se font dans des modales. Chaque banque ou caisse a son sous-compte et son journal. Le
 * comptable prépare (virement, comptage, rapprochement), une autre personne valide : le
 * serveur fournit les actions permises (`availableActions`).
 */
@Component({
  selector: 'binov-treasury',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    DateBoundsDirective,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzModalModule,
    NzDrawerModule,
    DisplayDatePipe,
    StatusBadgeComponent,
  ],
  templateUrl: './treasury.component.html',
  styleUrls: [
    '../../workspace-common.scss',
    '../accounting.scss',
    '../expenses.scss',
    './treasury.component.scss',
  ],
})
export class TreasuryComponent {
  readonly transferPager = paginate(() => this.shownTransfers());
  readonly reconciliationPager = paginate(() => this.reconciliations());
  readonly countPager = paginate(() => this.counts());
  readonly accountPager = paginate(() => this.shownAccounts());
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(FinanceOpsApiService);
  private readonly session = inject(AuthSessionService);

  readonly amount = amount;
  readonly status = STATUS;

  readonly canSettle = computed(() => this.session.has('finance:settings'));
  readonly canManage = computed(() => this.session.has('cash:manage'));
  readonly canReconcile = computed(() => this.session.has('bank:reconcile'));

  readonly accounts = signal<readonly TreasuryAccount[]>([]);
  readonly transfers = signal<readonly CashTransfer[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly counts = signal<readonly CashCount[]>([]);
  readonly reconciliations = signal<readonly Reconciliation[]>([]);
  readonly candidates = signal<readonly ReconciliationLine[]>([]);
  readonly matched = signal<ReadonlySet<string>>(new Set());

  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly modal = signal<Modal>(null);
  /** Liste affichée dans le cadre. */
  readonly view = signal<'accounts' | 'transfers'>('accounts');
  /** Panneau latéral d'historique ouvert (le compte reste choisi pour les modales). */
  readonly drawerOpen = signal(false);

  // Filtres de la liste -----------------------------------------------------------------------
  readonly query = signal('');
  readonly typeFilter = signal<'' | 'BANK' | 'CASH'>('');
  readonly transferFilter = signal<'PENDING' | ''>('');

  readonly shownAccounts = computed(() => {
    const words = normalize(this.query());
    const type = this.typeFilter();
    return this.accounts().filter(
      (item) =>
        (!type || item.type === type) &&
        (!words ||
          normalize(
            `${item.label} ${item.accountNumber} ${item.journalCode} ${item.bankName ?? ''} ${this.projectName(item.projectId)}`,
          ).includes(words)),
    );
  });

  readonly shownTransfers = computed(() => {
    const words = normalize(this.query());
    const status = this.transferFilter();
    return this.transfers().filter(
      (item) =>
        (!status || item.status === status) &&
        (!words ||
          normalize(`${item.fromLabel} ${item.toLabel} ${item.label ?? ''}`).includes(words)),
    );
  });

  /** Soldes par type, pour la barre de chiffres. */
  readonly bankBalance = computed(() => sum(this.accounts().filter((a) => a.type === 'BANK')));
  readonly cashBalance = computed(() => sum(this.accounts().filter((a) => a.type === 'CASH')));
  readonly totalBalance = computed(() => sum(this.accounts()));
  readonly pendingTransfers = computed(
    () => this.transfers().filter((item) => item.status === 'PENDING').length,
  );

  readonly selected = computed(
    () => this.accounts().find((item) => item.id === this.selectedId()) ?? null,
  );

  readonly accountForm = new FormGroup({
    type: new FormControl<'BANK' | 'CASH'>('BANK', { nonNullable: true }),
    label: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(160)],
    }),
    currency: new FormControl('XOF', { nonNullable: true }),
    projectId: new FormControl('', { nonNullable: true }),
    bankName: new FormControl('', { nonNullable: true }),
    iban: new FormControl('', { nonNullable: true }),
  });

  readonly transferForm = new FormGroup({
    fromAccountId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    toAccountId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    amount: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    transferDate: new FormControl(today(), { nonNullable: true }),
    label: new FormControl('', { nonNullable: true }),
  });

  readonly countForm = new FormGroup({
    countedBalance: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    countedAt: new FormControl(today(), { nonNullable: true }),
    comment: new FormControl('', { nonNullable: true }),
  });

  readonly statementForm = new FormGroup({
    statementDate: new FormControl(today(), { nonNullable: true }),
    statementBalance: new FormControl<number | null>(null, [Validators.required]),
  });

  /** Aperçu de l'écart, calculé comme le serveur : relevé − (solde − non pointé). */
  readonly preview = signal<{ readonly book: number; readonly unmatched: number } | null>(null);

  constructor() {
    this.load();
  }

  load(): void {
    this.api.treasuryAccounts().subscribe({
      next: (accounts) => this.accounts.set(accounts),
      error: (error: unknown) => this.fail(error),
    });
    this.api.transfers().subscribe({
      next: (transfers) => this.transfers.set(transfers),
      error: (error: unknown) => this.fail(error),
    });
  }

  projectName(id: string | null): string {
    if (!id) return 'Commun';
    const project = this.context.projects().find((item) => item.id === id);
    return project?.code ?? 'Projet';
  }

  // Comptes ---------------------------------------------------------------------------------

  initialize(): void {
    this.run(this.api.initializeTreasury(), 'Banque et caisse principales rattachées.', () =>
      this.load(),
    );
  }

  createAccount(): void {
    if (this.accountForm.invalid) {
      this.error.set('Donnez au moins un libellé au compte.');
      return;
    }
    const value = this.accountForm.getRawValue();
    const input = {
      type: value.type,
      label: value.label.trim(),
      currency: value.currency.trim() || 'XOF',
      projectId: value.projectId || null,
      bankName: value.bankName.trim() || null,
      iban: value.iban.trim() || null,
    };
    this.run(this.api.createTreasuryAccount(input), `« ${input.label} » est créé.`, () => {
      this.accountForm.reset({ type: 'BANK', currency: 'XOF' });
      this.modal.set(null);
      this.load();
    });
  }

  /** Ouvre une modale de saisie ; l'erreur précédente ne doit pas s'y afficher. */
  open(modal: Modal): void {
    this.error.set('');
    this.success.set('');
    if (modal === 'reconciliation') {
      this.statementForm.reset({ statementDate: today(), statementBalance: null });
      this.candidates.set([]);
      this.matched.set(new Set());
      this.preview.set(null);
    }
    this.modal.set(modal);
  }

  closeDetail(): void {
    this.drawerOpen.set(false);
  }

  /** Ligne cliquée : historique du compte dans le panneau latéral. */
  select(account: TreasuryAccount): void {
    this.choose(account);
    this.drawerOpen.set(true);
  }

  /** Action rapide d'une ligne : la saisie s'ouvre directement, sans le panneau. */
  quick(account: TreasuryAccount, action: 'count' | 'reconciliation' | 'transfer'): void {
    if (action === 'transfer') {
      this.transferForm.reset({ fromAccountId: account.id, transferDate: today() });
      this.open('transfer');
      return;
    }
    this.choose(account);
    this.open(action);
  }

  showView(view: 'accounts' | 'transfers'): void {
    this.view.set(view);
    this.query.set('');
  }

  private choose(account: TreasuryAccount): void {
    this.selectedId.set(account.id);
    this.counts.set([]);
    this.reconciliations.set([]);
    this.candidates.set([]);
    this.matched.set(new Set());
    this.preview.set(null);
    if (this.selectedId()) this.loadDetail(account);
  }

  private loadDetail(account: TreasuryAccount): void {
    if (account.type === 'CASH') {
      this.api.cashCounts(account.id).subscribe({
        next: (counts) => this.counts.set(counts),
        error: (error: unknown) => this.fail(error),
      });
      return;
    }
    this.api.reconciliations(account.id).subscribe({
      next: (items) => this.reconciliations.set(items),
      error: (error: unknown) => this.fail(error),
    });
  }

  // Virements -------------------------------------------------------------------------------

  requestTransfer(): void {
    if (this.transferForm.invalid) {
      this.error.set('Choisissez les deux comptes et un montant.');
      return;
    }
    const value = this.transferForm.getRawValue();
    const input = { ...value, amount: value.amount ?? 0, label: value.label.trim() };
    this.run(this.api.requestTransfer(input), 'Virement préparé : il attend la validation.', () => {
      this.transferForm.reset({ transferDate: today() });
      this.modal.set(null);
      this.load();
    });
  }

  decide(transfer: CashTransfer, approve: boolean): void {
    let comment = '';
    if (!approve) {
      comment = globalThis.prompt('Motif du rejet (obligatoire)') ?? '';
      if (!comment.trim()) return;
    }
    const message = approve ? 'Virement validé : écritures passées.' : 'Virement rejeté.';
    this.run(this.api.decideTransfer(transfer.id, approve, comment), message, () => this.load());
  }

  // Arrêtés de caisse -----------------------------------------------------------------------

  declareCount(account: TreasuryAccount): void {
    const value = this.countForm.getRawValue();
    if (value.countedBalance === null) {
      this.error.set('Saisissez le montant compté.');
      return;
    }
    const request = this.api.declareCashCount(
      account.id,
      value.countedBalance,
      value.countedAt,
      value.comment.trim(),
    );
    this.run(request, 'Comptage enregistré : il attend la validation.', () => {
      this.countForm.reset({ countedAt: today(), comment: '' });
      this.modal.set(null);
      this.loadDetail(account);
    });
  }

  validateCount(account: TreasuryAccount, count: CashCount): void {
    this.run(this.api.validateCashCount(count.id), 'Arrêté validé.', () => {
      this.loadDetail(account);
      this.load();
    });
  }

  // Rapprochement ---------------------------------------------------------------------------

  loadCandidates(account: TreasuryAccount): void {
    const date = this.statementForm.getRawValue().statementDate;
    this.api.reconciliationLines(account.id, date).subscribe({
      next: (lines) => {
        this.candidates.set(lines);
        this.matched.set(new Set());
        this.refreshPreview(account);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  toggle(account: TreasuryAccount, line: ReconciliationLine): void {
    const next = new Set(this.matched());
    if (next.has(line.lineId)) next.delete(line.lineId);
    else next.add(line.lineId);
    this.matched.set(next);
    this.refreshPreview(account);
  }

  /** Estimation : le serveur recalcule l'écart avec le solde exact à la date du relevé. */
  private refreshPreview(account: TreasuryAccount): void {
    const unmatched = this.candidates()
      .filter((line) => !this.matched().has(line.lineId))
      .reduce((total, line) => total + line.debit - line.credit, 0);
    this.preview.set({ book: account.balance, unmatched });
  }

  gap(): number | null {
    const preview = this.preview();
    const statement = this.statementForm.getRawValue().statementBalance;
    if (!preview || statement === null) return null;
    return statement - (preview.book - preview.unmatched);
  }

  prepare(account: TreasuryAccount): void {
    const value = this.statementForm.getRawValue();
    if (value.statementBalance === null) {
      this.error.set('Saisissez le solde du relevé bancaire.');
      return;
    }
    const request = this.api.prepareReconciliation(
      account.id,
      value.statementDate,
      value.statementBalance,
      [...this.matched()],
    );
    this.run(request, 'Rapprochement préparé : il attend la validation.', () => {
      this.candidates.set([]);
      this.preview.set(null);
      this.modal.set(null);
      this.loadDetail(account);
    });
  }

  validateReconciliation(account: TreasuryAccount, item: Reconciliation): void {
    this.run(this.api.validateReconciliation(item.id), 'Rapprochement validé.', () => {
      this.loadDetail(account);
      this.load();
    });
  }

  // Outils ----------------------------------------------------------------------------------

  private run<T>(request: Observable<T>, message: string, done: () => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
        done();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.fail(error);
      },
    });
  }

  private fail(error: unknown): void {
    this.error.set(ApiError.from(error).message);
  }
}
