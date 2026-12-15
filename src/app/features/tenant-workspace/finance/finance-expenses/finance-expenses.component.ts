import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { ListToolsComponent } from '../../../../shared/table/list-tools/list-tools.component';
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
import { CurrencyPipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import {
  StatusBadgeComponent,
  type StatusTone,
} from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { downloadCsv } from '../../indicators/indicator-csv';
import {
  EXPENSE_STATUSES,
  type Expense,
  type ExpenseInput,
  type ExpenseStatus,
} from '../finance.model';
import { lineFigures } from '../finance.calculations';
import { FinanceStore } from '../finance.store';

type View = 'recorded' | 'validated' | 'rejected' | 'all';
const text = (max: number, mandatory = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
const normalize = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
const today = () => new Date().toISOString().slice(0, 10);
const isWebUrl = (value: string) => /^https?:\/\/\S+$/i.test(value);

@Component({
  selector: 'binov-finance-expenses',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    ListToolsComponent,
    CurrencyPipe,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    StatusBadgeComponent,
    DisplayDatePipe,
  ],
  templateUrl: './finance-expenses.component.html',
  styleUrls: ['../finance-forms.scss', './finance-expenses.scss'],
})
export class FinanceExpensesComponent {
  readonly store = inject(FinanceStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly tabs: readonly { readonly id: View; readonly label: string }[] = [
    { id: 'recorded', label: 'À valider' },
    { id: 'validated', label: 'Validées' },
    { id: 'rejected', label: 'Rejetées' },
    { id: 'all', label: 'Toutes' },
  ];
  readonly mode = signal<'list' | 'form' | 'detail'>('list');
  readonly view = signal<View>('recorded');
  readonly selectedId = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly lineFilter = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly lineTerm = toSignal(this.lineFilter.valueChanges, { initialValue: '' });
  readonly form = new FormGroup({
    reference: text(60, true),
    date: text(10, true),
    payee: text(160, true),
    description: text(2000, true),
    lineId: text(100, true),
    activityId: text(100),
    commitmentId: text(100),
    amount: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0.01), Validators.max(1e15)],
    }),
    evidenceUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(1500), Validators.pattern(/^$|^https?:\/\/\S+$/i)],
    }),
    overrunReason: text(1000),
  });
  readonly comment = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(1000)],
  });
  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  readonly lines = computed(() => this.store.data().lines);
  readonly expenses = computed(() => this.store.data().expenses);
  readonly selected = computed(
    () => this.expenses().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly counts = computed(() => {
    const list = this.expenses();
    return {
      recorded: list.filter((item) => item.status === 'recorded').length,
      validated: list.filter((item) => item.status === 'validated').length,
      rejected: list.filter((item) => item.status === 'rejected').length,
      all: list.length,
    } as Record<View, number>;
  });
  readonly filtered = computed(() => {
    const term = normalize(this.term());
    const view = this.view();
    return this.expenses()
      .filter(
        (item) =>
          (view === 'all' || item.status === view) &&
          (!this.lineTerm() || item.lineId === this.lineTerm()) &&
          normalize(`${item.reference} ${item.payee} ${item.description}`).includes(term),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  });
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / 12))),
  );
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly pager = paginate(() =>
    this.reversed() ? [...this.filtered()].reverse() : this.filtered(),
  );
  readonly rows = this.pager.items;
  readonly formLine = computed(
    () => this.lines().find((item) => item.id === this.formValue().lineId) ?? null,
  );
  readonly commitmentOptions = computed(() => {
    const id = this.formValue().lineId;
    const own = this.selected()?.commitmentId;
    return this.store
      .data()
      .commitments.filter(
        (item) => item.lineId === id && (item.status === 'open' || item.id === own),
      );
  });
  /** Capacité de la ligne pour la dépense saisie, hors la dépense en cours de modification. */
  readonly capacity = computed(() => {
    const line = this.formLine();
    if (!line) return null;
    const data = this.store.data();
    const others = data.expenses.filter((item) => item.id !== this.selectedId());
    const available = lineFigures(line, data.commitments, others).available;
    const commitment = data.commitments.find(
      (item) => item.id === this.formValue().commitmentId && item.status === 'open',
    );
    const reserved = commitment
      ? Math.max(
          0,
          commitment.amount -
            others
              .filter((item) => item.commitmentId === commitment.id && item.status !== 'rejected')
              .reduce((total, item) => total + item.amount, 0),
        )
      : 0;
    return { available, reserved, total: available + reserved };
  });
  readonly overrun = computed(() => {
    const capacity = this.capacity();
    return capacity !== null && Number(this.formValue().amount ?? 0) > capacity.total;
  });
  readonly detail = computed(() => {
    const item = this.selected();
    return item
      ? {
          item,
          commitment:
            this.store
              .data()
              .commitments.find((commitment) => commitment.id === item.commitmentId) ?? null,
        }
      : null;
  });
  readonly activityList = computed(() => this.store.activities());

  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    this.form.controls.lineId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((lineId) => {
        const id = this.form.controls.commitmentId.value;
        const own = this.selected()?.commitmentId;
        if (
          id &&
          !this.store
            .data()
            .commitments.some(
              (item) =>
                item.id === id &&
                item.lineId === lineId &&
                (item.status === 'open' || item.id === own),
            )
        )
          this.form.controls.commitmentId.setValue('');
      });
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.search.reset();
        this.lineFilter.reset();
        this.view.set('recorded');
        this.page.set(1);
        this.clearMessages();
      });
    });
  }
  currencyOf(lineId: string): string {
    return this.lines().find((item) => item.id === lineId)?.currency ?? this.store.currency();
  }
  lineText(id: string): string {
    return this.store.lineLabel(id);
  }
  statusLabel(status: ExpenseStatus): string {
    return EXPENSE_STATUSES[status];
  }
  tone(status: ExpenseStatus): StatusTone {
    return status === 'validated' ? 'success' : status === 'rejected' ? 'danger' : 'warning';
  }
  activityText(id: string): string {
    const item = this.activityList().find((activity) => activity.id === id);
    return item ? `${item.code} · ${item.name}` : 'Aucune';
  }
  safeUrl(value: string): boolean {
    return isWebUrl(value);
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty || this.comment.dirty;
  }
  private confirmDiscard(): boolean {
    return (
      !this.hasUnsavedChanges() ||
      globalThis.confirm('Quitter cette saisie sans enregistrer les modifications ?')
    );
  }
  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }
  private reset(): void {
    this.mode.set('list');
    this.selectedId.set('');
    this.form.reset({ date: today() });
    this.comment.reset('');
  }
  back(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
  }
  setView(view: View): void {
    this.view.set(view);
    this.page.set(1);
  }
  resetFilters(): void {
    this.search.reset();
    this.lineFilter.reset();
    this.page.set(1);
  }
  open(item: Expense): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.selectedId.set(item.id);
    this.mode.set('detail');
    this.clearMessages();
  }
  create(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.mode.set('form');
  }
  edit(item: Expense): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.selectedId.set(item.id);
    this.form.reset({
      reference: item.reference,
      date: item.date,
      payee: item.payee,
      description: item.description,
      lineId: item.lineId,
      activityId: item.activityId,
      commitmentId: item.commitmentId,
      amount: item.amount,
      evidenceUrl: item.evidenceUrl,
      overrunReason: item.overrunReason,
    });
    this.mode.set('form');
  }
  save(): void {
    this.clearMessages();
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    const current = this.selected();
    if (this.form.invalid || value.amount === null) {
      this.error.set('Complétez les champs obligatoires avant d’enregistrer.');
      return;
    }
    if (this.overrun() && !value.overrunReason.trim()) {
      this.error.set('Justifiez le dépassement du disponible de la ligne.');
      return;
    }
    const input: ExpenseInput = {
      reference: value.reference.trim(),
      date: value.date,
      payee: value.payee.trim(),
      description: value.description.trim(),
      lineId: value.lineId,
      activityId: value.activityId,
      commitmentId: value.commitmentId,
      amount: value.amount,
      evidenceUrl: value.evidenceUrl.trim(),
      overrunReason: value.overrunReason.trim(),
    };
    try {
      const saved = this.store.saveExpense(current?.id ?? null, current?.revision ?? 0, input);
      this.form.markAsPristine();
      this.reset();
      this.success.set(`La dépense ${saved.reference} est enregistrée.`);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Enregistrement impossible.');
    }
  }
  decide(decision: 'validated' | 'rejected'): void {
    const current = this.selected();
    this.clearMessages();
    if (!current) return;
    if (decision === 'rejected' && !this.comment.value.trim()) {
      this.comment.markAsTouched();
      this.error.set('Indiquez le motif du rejet.');
      return;
    }
    try {
      this.store.decideExpense(current.id, current.revision, decision, this.comment.value.trim());
      this.comment.reset('');
      this.success.set(
        decision === 'validated' ? 'La dépense est validée.' : 'La dépense est rejetée.',
      );
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Décision impossible.');
    }
  }
  exportCsv(): void {
    const head = [
      'Date',
      'Pièce',
      'Bénéficiaire',
      'Libellé',
      'Ligne',
      'Activité',
      'Engagement',
      'Montant',
      'Devise',
      'Statut',
      'Décidé par',
      'Décidé le',
      'Commentaire',
    ];
    const body = this.filtered().map((item) => [
      item.date,
      item.reference,
      item.payee,
      item.description,
      this.lineText(item.lineId),
      item.activityId ? this.activityText(item.activityId) : '',
      this.store.data().commitments.find((commitment) => commitment.id === item.commitmentId)
        ?.reference ?? '',
      String(item.amount),
      item.currency,
      EXPENSE_STATUSES[item.status],
      item.decidedBy,
      item.decidedOn,
      item.decisionComment,
    ]);
    downloadCsv('journal-depenses.csv', [head, ...body]);
  }
}
