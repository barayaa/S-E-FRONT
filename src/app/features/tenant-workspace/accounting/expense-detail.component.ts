import { DateBoundsDirective } from '../../../shared/directives/date-bounds.directive';
import { localToday } from '../../../shared/utils/local-date';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../core/models/api-response';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { TenantAdministrationStore } from '../administration/tenant-administration.store';
import { EvidenceFieldComponent } from '../documents/evidence-field.component';
import { EvidenceListComponent } from '../documents/evidence-list.component';
import type { Account, Entry } from './accounting-api.model';
import { AccountingApiService } from './accounting-api.service';
import { amount } from './accounting-format';
import {
  ACTION_LABELS,
  EXPENSE_KINDS,
  EXPENSE_STATUSES,
  EXPENSE_STEPS,
  PAYMENT_METHODS,
  type Expense,
  type ExpenseAction,
  type ExpenseEvent,
  type Supplier,
} from './expenses-api.model';
import { ExpensesApiService } from './expenses-api.service';
import type { TreasuryAccount } from './finance-ops-api.model';
import { FinanceOpsApiService } from './finance-ops-api.service';

const BASE = '/tenant-workspace/modules/M11';

/** Actions qui ne demandent qu'un commentaire facultatif. */
const SIMPLE: ReadonlySet<ExpenseAction> = new Set<ExpenseAction>([
  'submit',
  'cancel',
  'sign-po',
  'endorse',
  'validate',
  'order-payment',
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
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    DisplayDatePipe,
    EvidenceFieldComponent,
    EvidenceListComponent,
  ],
  templateUrl: './expense-detail.component.html',
  styleUrls: ['../workspace-common.scss', './accounting.scss', './expenses.scss'],
})
export class ExpenseDetailComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly admin = inject(TenantAdministrationStore);
  private readonly session = inject(AuthSessionService);
  private readonly api = inject(ExpensesApiService);
  private readonly accounting = inject(AccountingApiService);
  private readonly financeOps = inject(FinanceOpsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly amount = amount;
  readonly base = BASE;
  readonly kinds = EXPENSE_KINDS;
  readonly statuses = EXPENSE_STATUSES;
  readonly labels = ACTION_LABELS;
  readonly methods = Object.entries(PAYMENT_METHODS);

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly id = computed(() => this.params().get('id') ?? '');

  readonly expense = signal<Expense | null>(null);
  readonly events = signal<readonly ExpenseEvent[]>([]);
  readonly entries = signal<readonly Entry[]>([]);
  readonly accounts = signal<readonly Account[]>([]);
  readonly suppliers = signal<readonly Supplier[]>([]);
  readonly action = signal<ExpenseAction | null>(null);
  readonly documents = signal<string[]>([]);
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

  readonly impute = new FormGroup({
    accountNumber: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    supplierId: new FormControl('', { nonNullable: true }),
    amount: new FormControl<number | null>(null),
  });

  readonly eligible = new FormControl(false, { nonNullable: true });

  readonly order = new FormGroup({
    supplierId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    lines: new FormArray<Line>([]),
  });

  readonly invoice = new FormGroup({
    supplierInvoiceNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    invoiceDate: new FormControl(today(), { nonNullable: true, validators: [Validators.required] }),
    amount: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  readonly payment = new FormGroup({
    method: new FormControl('TRANSFER', { nonNullable: true }),
    paidAt: new FormControl(today(), { nonNullable: true }),
    treasuryAccountId: new FormControl('', { nonNullable: true }),
  });

  readonly delivery = new FormGroup({
    receivedAt: new FormControl(today(), { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
  });

  readonly justification = new FormGroup({
    lines: new FormArray<Line>([]),
    returnedAmount: new FormControl<number | null>(0, [Validators.min(0)]),
  });

  constructor() {
    this.load();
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

  /** Comptes et fournisseurs : chargés seulement si une étape en a besoin. */
  private loadReferences(expense: Expense): void {
    const needsAccounts = expense.availableActions.some(
      (code) => code === 'impute' || code === 'justify',
    );
    const needsSuppliers = expense.availableActions.some(
      (code) => code === 'impute' || code === 'purchase-order',
    );
    if (needsAccounts && !this.accounts().length && this.canReadFinance()) {
      this.accounting.accounts().subscribe({
        next: (accounts) => this.accounts.set(accounts),
        error: () => this.accounts.set([]),
      });
    }
    const needsTreasury = expense.availableActions.some(
      (code) => code === 'pay' || code === 'disburse',
    );
    if (needsTreasury && !this.treasuries().length) {
      this.financeOps.treasuryAccounts().subscribe({
        next: (accounts) => this.treasuries.set(accounts.filter((item) => item.active)),
        error: () => this.treasuries.set([]),
      });
    }
    if (needsSuppliers && !this.suppliers().length) {
      this.api.suppliers().subscribe({
        next: (suppliers) => this.suppliers.set(suppliers),
        error: () => this.suppliers.set([]),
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

    if (action === 'impute') {
      this.impute.reset({
        accountNumber: expense.accountNumber ?? '',
        supplierId: expense.supplierId ?? '',
        amount: expense.amount,
      });
    }
    if (action === 'purchase-order') {
      this.order.reset({ supplierId: expense.supplierId ?? '' });
      this.order.controls.lines.clear();
      this.addOrderLine(expense.object, 1, expense.amount ?? expense.estimatedAmount);
    }
    if (action === 'invoice') {
      this.invoice.reset({
        supplierInvoiceNumber: '',
        invoiceDate: today(),
        amount: expense.purchaseOrder?.amount ?? null,
      });
    }
    if (action === 'pay' || action === 'disburse') {
      this.payment.reset({
        method: expense.kind === 'PURCHASE_ORDER' ? 'TRANSFER' : 'CASH',
        paidAt: today(),
        treasuryAccountId: '',
      });
    }
    if (action === 'delivery') this.delivery.reset({ receivedAt: today(), note: '' });
    if (action === 'justify') {
      this.justification.reset({ returnedAmount: 0 });
      this.justification.controls.lines.clear();
      this.addJustificationLine();
    }
  }

  isSimple(action: ExpenseAction): boolean {
    return SIMPLE.has(action);
  }

  addOrderLine(label = '', quantity: number | null = 1, unitPrice: number | null = null): void {
    this.order.controls.lines.push(newLine(label, quantity, unitPrice));
  }

  addJustificationLine(): void {
    this.justification.controls.lines.push(newLine('', null, null));
  }

  orderTotal(): number {
    return this.order.controls.lines
      .getRawValue()
      .reduce((sum, line) => sum + (line.quantity ?? 0) * (line.amount ?? 0), 0);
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
      case 'impute':
        if (this.impute.invalid) return this.incomplete('Choisissez le compte de charge.');
        return {
          accountNumber: this.impute.controls.accountNumber.value,
          supplierId: this.impute.controls.supplierId.value || null,
          amount: this.impute.controls.amount.value || null,
        };
      case 'check':
        if (!this.eligible.value)
          return this.incomplete('Déclarez la dépense éligible chez le bailleur, ou rejetez-la.');
        return { eligible: true, comment };
      case 'purchase-order': {
        if (this.order.invalid || !this.order.controls.lines.length)
          return this.incomplete('Choisissez le fournisseur et décrivez les lignes.');
        const lines = this.order.controls.lines.getRawValue().map((line) => ({
          designation: line.label.trim(),
          quantity: line.quantity,
          unitPrice: line.amount,
        }));
        return { supplierId: this.order.controls.supplierId.value, lines };
      }
      case 'delivery':
        if (!this.documents().length)
          return this.incomplete('Joignez le bon de livraison ou le procès-verbal de réception.');
        return { ...this.delivery.getRawValue(), documentIds: this.documents() };
      case 'invoice':
        if (this.invoice.invalid)
          return this.incomplete('Numéro, date et montant de la facture sont requis.');
        return { ...this.invoice.getRawValue(), documentId: this.documents()[0] ?? null };
      case 'pay':
      case 'disburse':
        return {
          ...this.payment.getRawValue(),
          treasuryAccountId: this.payment.controls.treasuryAccountId.value || null,
          proofDocumentId: this.documents()[0] ?? null,
        };
      case 'justify': {
        const documents = this.documents();
        const lines = this.justification.controls.lines.getRawValue().map((line, index) => ({
          label: line.label.trim(),
          amount: line.amount,
          accountNumber: line.accountNumber || null,
          documentId: documents[index] ?? null,
        }));
        if (lines.some((line) => !line.label || !line.amount))
          return this.incomplete('Chaque pièce a un libellé et un montant.');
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
    const status = event.toStatus as keyof typeof EXPENSE_STATUSES | null;
    return status && EXPENSE_STATUSES[status] ? EXPENSE_STATUSES[status] : event.action;
  }

  openEntry(entry: Entry): void {
    void this.router.navigate([BASE, 'ecritures', entry.id]);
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
