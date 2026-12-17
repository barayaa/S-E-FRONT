import { DateBoundsDirective } from '../../../../shared/directives/date-bounds.directive';
import { localToday } from '../../../../shared/utils/local-date';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { TenantAdministrationStore } from '../../administration/tenant-administration.store';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import type { Account, Entry } from '../accounting-api.model';
import { AccountingApiService } from '../accounting-api.service';
import { amount } from '../accounting-format';
import {
  ACTION_LABELS,
  EXPENSE_KINDS,
  EXPENSE_STATUSES,
  EXPENSE_STEPS,
  EVENT_LABELS,
  PAYMENT_METHODS,
  type Expense,
  type ExpenseAction,
  type ExpenseEvent,
  type Supplier,
} from '../expenses-api.model';
import { ExpensesApiService } from '../expenses-api.service';
import type { TreasuryAccount } from '../finance-ops-api.model';
import { FinanceOpsApiService } from '../finance-ops-api.service';

const BASE = '/tenant-workspace/modules/M11';

/** Actions qui ne demandent qu'un commentaire facultatif. */
const SIMPLE: ReadonlySet<ExpenseAction> = new Set<ExpenseAction>([
  'submit',
  'cancel',
  'validate',
  'check-justification',
  'settle',
]);

type Line = FormGroup<{
  label: FormControl<string>;
  quantity: FormControl<number | null>;
  amount: FormControl<number | null>;
  accountNumber: FormControl<string>;
}>;

/**
 * Fiche d'une dépense : où elle en est, ses pièces, sa trace, ses écritures, et ce que
 * l'utilisateur peut faire maintenant. Les boutons viennent de `availableActions` : le
 * serveur décide (droits, séparation des tâches, état) et refait tous les contrôles.
 */
@Component({
  selector: 'binov-expense-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DateBoundsDirective,
    NgTemplateOutlet,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
    EvidenceFieldComponent,
    EvidenceListComponent,
  ],
  templateUrl: './expense-detail.component.html',
  styleUrls: ['../../workspace-common.scss', '../accounting.scss', '../expenses.scss'],
})
export class ExpenseDetailComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly admin = inject(TenantAdministrationStore);
  private readonly session = inject(AuthSessionService);
  private readonly api = inject(ExpensesApiService);
  private readonly accounting = inject(AccountingApiService);
  private readonly financeOps = inject(FinanceOpsApiService);
  private readonly router = inject(Router);

  readonly amount = amount;
  readonly kinds = EXPENSE_KINDS;
  readonly statuses = EXPENSE_STATUSES;
  readonly labels = ACTION_LABELS;
  readonly methods = Object.entries(PAYMENT_METHODS);

  /** Dépense affichée ; la page Finances l'ouvre dans une modale (`?depense=<id>`). */
  readonly expenseId = input.required<string>();
  readonly id = computed(() => this.expenseId());
  /** Une action du circuit a été faite : la liste derrière la modale se recharge. */
  readonly changed = output<void>();

  readonly expense = signal<Expense | null>(null);
  readonly events = signal<readonly ExpenseEvent[]>([]);
  readonly entries = signal<readonly Entry[]>([]);
  readonly accounts = signal<readonly Account[]>([]);
  readonly suppliers = signal<readonly Supplier[]>([]);
  readonly action = signal<ExpenseAction | null>(null);
  readonly documents = signal<string[]>([]);
  /** Facture du fournisseur, jointe au paiement d'un achat. */
  readonly invoiceDocuments = signal<string[]>([]);
  /** Banques et caisses proposées au paiement (lot 3). */
  readonly treasuries = signal<readonly TreasuryAccount[]>([]);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly canReadFinance = computed(() => this.session.has('finance:read'));

  /** Actions proposées, sans « modifier » (lien à part). */
  readonly actions = computed(() =>
    (this.expense()?.availableActions ?? []).filter((code) => code !== 'update'),
  );
  readonly canEdit = computed(() => this.expense()?.availableActions.includes('update') ?? false);

  /** Frise du circuit : étapes passées, étape actuelle, étapes à venir. */
  readonly steps = computed(() => {
    const expense = this.expense();
    if (!expense) return [];
    const steps = EXPENSE_STEPS[expense.kind];
    const current = steps.indexOf(expense.status);
    return steps.map((status, index) => ({
      status,
      label: EXPENSE_STATUSES[status],
      state:
        current < 0 ? 'todo' : index < current ? 'done' : index === current ? 'current' : 'todo',
    }));
  });

  readonly chargeAccounts = computed(() =>
    this.accounts().filter(
      (account) => account.active && (account.accountClass === 6 || account.accountClass === 2),
    ),
  );

  readonly purchaseLines = computed(() => {
    const raw = this.expense()?.purchaseOrder?.linesJson;
    return raw
      ? (JSON.parse(raw) as {
          designation: string;
          quantity: number;
          unitPrice: number;
          amount: number;
        }[])
      : [];
  });

  readonly justificationLines = computed(() => {
    const raw = this.expense()?.justificationRecord?.linesJson;
    return raw
      ? (JSON.parse(raw) as {
          label: string;
          amount: number;
          accountNumber: string | null;
          documentId?: string | null;
        }[])
      : [];
  });

  /** Reçus et factures joints à la justification, dans l'ordre des pièces. */
  readonly justificationDocuments = computed(() =>
    this.justificationLines()
      .map((line) => line.documentId)
      .filter((id): id is string => !!id),
  );

  /** Facture, bon de livraison et preuve de paiement joints en cours de circuit. */
  readonly stepDocuments = computed(() => {
    const expense = this.expense();
    if (!expense) return [];
    return [
      ...(expense.delivery?.documentIds ?? []),
      expense.invoice?.documentId,
      expense.payment?.proofDocumentId,
    ].filter((id): id is string => !!id);
  });

  // Formulaires des étapes ------------------------------------------------------------------

  readonly comment = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(5000)],
  });

  /**
   * Paiement : compte de charge et moyen de paiement ; pour un achat, la facture du
   * fournisseur est saisie en même temps.
   */
  readonly payment = new FormGroup({
    accountNumber: new FormControl('', { nonNullable: true }),
    supplierInvoiceNumber: new FormControl('', { nonNullable: true }),
    invoiceDate: new FormControl(today(), { nonNullable: true }),
    invoiceAmount: new FormControl<number | null>(null, [Validators.min(1)]),
    method: new FormControl('TRANSFER', { nonNullable: true }),
    paidAt: new FormControl(today(), { nonNullable: true }),
    treasuryAccountId: new FormControl('', { nonNullable: true }),
  });

  readonly justification = new FormGroup({
    lines: new FormArray<Line>([]),
    returnedAmount: new FormControl<number | null>(0, [Validators.min(0)]),
  });

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.load());
    });
  }

  /** Passe la modale en mode modification du brouillon. */
  edit(): void {
    void this.router.navigate([], { queryParams: { modifier: 1 }, queryParamsHandling: 'merge' });
  }

  /** Comptes compatibles : caisse pour les espèces, banque sinon ; même devise. */
  treasuryChoices(currency: string): readonly TreasuryAccount[] {
    const cash = this.payment.controls.method.value === 'CASH';
    return this.treasuries().filter(
      (item) => (item.type === 'CASH') === cash && item.currency === currency,
    );
  }

  // Chargement ---------------------------------------------------------------------------

  private load(): void {
    const id = this.id();
    this.api.get(id).subscribe({
      next: (expense) => this.show(expense),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
    this.api
      .events(id)
      .subscribe({ next: (events) => this.events.set(events), error: () => this.events.set([]) });
  }

  private show(expense: Expense): void {
    this.expense.set(expense);
    this.action.set(null);
    this.loadReferences(expense);
    if (this.canReadFinance()) {
      this.api.entries(expense.id).subscribe({
        next: (entries) => this.entries.set(entries),
        error: () => this.entries.set([]),
      });
    }
  }

  /** Comptes et trésorerie : chargés seulement si une étape en a besoin. */
  private loadReferences(expense: Expense): void {
    const paying = expense.availableActions.some((code) => code === 'pay' || code === 'disburse');
    const needsAccounts = paying || expense.availableActions.includes('justify');
    if (needsAccounts && !this.accounts().length && this.canReadFinance()) {
      this.accounting.accounts().subscribe({
        next: (accounts) => this.accounts.set(accounts),
        error: () => this.accounts.set([]),
      });
    }
    if (paying && !this.treasuries().length) {
      this.financeOps.treasuryAccounts().subscribe({
        next: (accounts) => this.treasuries.set(accounts.filter((item) => item.active)),
        error: () => this.treasuries.set([]),
      });
    }
  }

  // Choix de l'action ----------------------------------------------------------------------

  choose(action: ExpenseAction): void {
    const expense = this.expense();
    if (!expense) return;

    this.error.set('');
    this.success.set('');
    this.comment.reset();
    this.documents.set([]);
    this.action.set(action);

    this.invoiceDocuments.set([]);
    if (action === 'pay' || action === 'disburse') {
      this.payment.reset({
        accountNumber: expense.accountNumber ?? '',
        supplierInvoiceNumber: '',
        invoiceDate: today(),
        invoiceAmount: expense.purchaseOrder?.amount ?? expense.amount ?? expense.estimatedAmount,
        method: expense.kind === 'PURCHASE_ORDER' ? 'TRANSFER' : 'CASH',
        paidAt: today(),
        treasuryAccountId: '',
      });
    }
    if (action === 'justify') {
      this.justification.reset({ returnedAmount: 0 });
      this.justification.controls.lines.clear();
      this.addJustificationLine();
    }
  }

  isSimple(action: ExpenseAction): boolean {
    return SIMPLE.has(action);
  }

  addJustificationLine(): void {
    this.justification.controls.lines.push(newLine('', null, null));
  }

  /** Reliquat qui équilibre : montant versé moins les pièces saisies (jamais négatif). */
  expectedReturn(paid: number): number {
    const lines = this.justification.controls.lines
      .getRawValue()
      .reduce((sum, line) => sum + (line.amount ?? 0), 0);
    return Math.max(0, paid - lines);
  }

  fillReturn(paid: number): void {
    this.justification.controls.returnedAmount.setValue(this.expectedReturn(paid));
  }

  justifiedTotal(): number {
    const lines = this.justification.controls.lines
      .getRawValue()
      .reduce((sum, line) => sum + (line.amount ?? 0), 0);
    return lines + (this.justification.controls.returnedAmount.value ?? 0);
  }

  // Envoi ----------------------------------------------------------------------------------

  send(): void {
    const expense = this.expense();
    const action = this.action();
    if (!expense || !action) return;

    const body = this.bodyFor(action);
    if (body === null) return;

    this.busy.set(true);
    this.error.set('');
    this.api.act(expense.id, action, body).subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.success.set(
          `${ACTION_LABELS[action]} : fait. État : ${EXPENSE_STATUSES[updated.status]}.`,
        );
        this.show(updated);
        this.changed.emit();
        this.api.events(updated.id).subscribe((events) => this.events.set(events));
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  /** Corps de la requête selon l'étape ; null si la saisie est incomplète. */
  private bodyFor(action: ExpenseAction): object | null {
    const comment = this.comment.value.trim() || null;

    switch (action) {
      case 'reject':
        if (!comment || comment.length < 5) {
          this.error.set(
            'Indiquez le motif du rejet (5 caractères au moins) : il est transmis au demandeur.',
          );
          return null;
        }
        return { comment };
      case 'pay':
      case 'disburse': {
        const value = this.payment.getRawValue();
        const purchase = action === 'pay';
        const needsAccount = purchase || this.expense()?.kind === 'PETTY';
        if (needsAccount && !value.accountNumber)
          return this.incomplete('Choisissez le compte de charge.');
        if (purchase && !value.supplierInvoiceNumber.trim())
          return this.incomplete('Indiquez le numéro de la facture du fournisseur.');
        return {
          method: value.method,
          paidAt: value.paidAt,
          treasuryAccountId: value.treasuryAccountId || null,
          proofDocumentId: this.documents()[0] ?? null,
          accountNumber: needsAccount ? value.accountNumber : null,
          ...(purchase
            ? {
                supplierInvoiceNumber: value.supplierInvoiceNumber.trim(),
                invoiceDate: value.invoiceDate,
                invoiceAmount: value.invoiceAmount,
                invoiceDocumentId: this.invoiceDocuments()[0] ?? null,
              }
            : {}),
        };
      }
      case 'justify': {
        const documents = this.documents();
        const lines = this.justification.controls.lines.getRawValue().map((line, index) => ({
          label: line.label.trim(),
          amount: line.amount,
          accountNumber: line.accountNumber || null,
          documentId: documents[index] ?? null,
        }));
        if (lines.some((line) => !line.label || !line.amount || !line.accountNumber))
          return this.incomplete('Chaque pièce a un libellé, un compte de charge et un montant.');
        return { lines, returnedAmount: this.justification.controls.returnedAmount.value ?? 0 };
      }
      default:
        return comment ? { comment } : {};
    }
  }

  private incomplete(message: string): null {
    this.error.set(message);
    return null;
  }

  // Affichage ------------------------------------------------------------------------------

  /** « Vous », sinon le nom envoyé par le serveur, sinon celui de l'annuaire. */
  person(userId: string | null, name?: string | null): string {
    if (!userId) return '—';
    if (userId === this.session.me()?.id) return 'Vous';
    return (
      name ||
      this.admin.projectPeople().find((person) => person.id === userId)?.name ||
      'Un membre de l’organisation'
    );
  }

  eventLabel(event: ExpenseEvent): string {
    const label = EVENT_LABELS[event.action];
    if (label) return label;
    const status = event.toStatus as keyof typeof EXPENSE_STATUSES | null;
    return status && EXPENSE_STATUSES[status] ? EXPENSE_STATUSES[status] : event.action;
  }

  /** Bouton : « Décaisser l'avance » plutôt que « Payer » pour une avance. */
  actionLabel(code: ExpenseAction): string {
    return code === 'disburse' && this.expense()?.kind === 'ADVANCE'
      ? 'Décaisser l’avance'
      : ACTION_LABELS[code];
  }

  openEntry(entry: Entry): void {
    void this.router.navigate([BASE], { queryParams: { vue: 'ecritures', ecriture: entry.id } });
  }
}

function newLine(label: string, quantity: number | null, value: number | null): Line {
  return new FormGroup({
    label: new FormControl(label, { nonNullable: true, validators: [Validators.required] }),
    quantity: new FormControl<number | null>(quantity),
    amount: new FormControl<number | null>(value, [Validators.min(0)]),
    accountNumber: new FormControl('', { nonNullable: true }),
  });
}

function today(): string {
  return localToday();
}
