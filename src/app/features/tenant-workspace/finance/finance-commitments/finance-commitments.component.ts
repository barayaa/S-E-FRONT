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
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import {
  StatusBadgeComponent,
  type StatusTone,
} from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import {
  COMMITMENT_STATUSES,
  EXPENSE_STATUSES,
  type Commitment,
  type CommitmentInput,
  type CommitmentStatus,
} from '../finance.model';
import { FinanceStore } from '../finance.store';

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
const STALE_DAYS = 90;

@Component({
  selector: 'binov-finance-commitments',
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
  templateUrl: './finance-commitments.component.html',
  styleUrls: ['../finance-forms.scss', './finance-commitments.scss'],
})
export class FinanceCommitmentsComponent {
  readonly store = inject(FinanceStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly statuses = Object.entries(COMMITMENT_STATUSES);
  readonly expenseStatuses = EXPENSE_STATUSES;
  readonly staleDays = STALE_DAYS;
  readonly mode = signal<'list' | 'form' | 'detail'>('list');
  readonly selectedId = signal('');
  readonly pending = signal<CommitmentStatus | ''>('');
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly statusFilter = new FormControl('', { nonNullable: true });
  readonly lineFilter = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly statusTerm = toSignal(this.statusFilter.valueChanges, { initialValue: '' });
  private readonly lineTerm = toSignal(this.lineFilter.valueChanges, { initialValue: '' });
  readonly form = new FormGroup({
    reference: text(40, true),
    supplier: text(160, true),
    description: text(2000),
    lineId: text(100, true),
    activityId: text(100),
    amount: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0.01), Validators.max(1e15)],
    }),
    date: text(10, true),
  });
  readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)],
  });
  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  readonly lines = computed(() => this.store.data().lines);
  readonly commitments = computed(() => this.store.data().commitments);
  readonly selected = computed(
    () => this.commitments().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly filtered = computed(() => {
    const term = normalize(this.term());
    return this.commitments()
      .filter(
        (item) =>
          (!this.statusTerm() || item.status === this.statusTerm()) &&
          (!this.lineTerm() || item.lineId === this.lineTerm()) &&
          normalize(`${item.reference} ${item.supplier} ${item.description}`).includes(term),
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
  readonly suggestedReference = computed(() => {
    const max = this.commitments().reduce((top, item) => {
      const match = /^ENG-(\d+)$/.exec(item.reference);
      return match ? Math.max(top, Number(match[1])) : top;
    }, 0);
    return `ENG-${String(max + 1).padStart(3, '0')}`;
  });
  readonly staleCount = computed(
    () => this.commitments().filter((item) => this.isStale(item)).length,
  );
  readonly formLine = computed(
    () => this.lines().find((item) => item.id === this.formValue().lineId) ?? null,
  );
  readonly formAvailable = computed(() => {
    const line = this.formLine();
    if (!line) return null;
    const own = this.selected();
    const back = own && own.status === 'open' && own.lineId === line.id ? this.remaining(own) : 0;
    return this.store.figures(line.id).available + back;
  });
  readonly overAvailable = computed(() => {
    const available = this.formAvailable();
    return available !== null && Number(this.formValue().amount ?? 0) > available;
  });
  readonly detail = computed(() => {
    const item = this.selected();
    return item
      ? {
          item,
          expenses: this.store
            .data()
            .expenses.filter((expense) => expense.commitmentId === item.id),
        }
      : null;
  });
  readonly activityList = computed(() => this.store.activities());

  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.search.reset();
        this.statusFilter.reset();
        this.lineFilter.reset();
        this.page.set(1);
        this.clearMessages();
      });
    });
  }
  liquidated(item: Commitment): number {
    return this.store
      .data()
      .expenses.filter(
        (expense) => expense.commitmentId === item.id && expense.status !== 'rejected',
      )
      .reduce((total, expense) => total + expense.amount, 0);
  }
  remaining(item: Commitment): number {
    return item.status === 'open' ? Math.max(0, item.amount - this.liquidated(item)) : 0;
  }
  isStale(item: Commitment): boolean {
    if (item.status !== 'open') return false;
    const limit = new Date();
    limit.setDate(limit.getDate() - STALE_DAYS);
    return item.date < limit.toISOString().slice(0, 10);
  }
  statusLabel(status: CommitmentStatus): string {
    return COMMITMENT_STATUSES[status];
  }
  tone(status: CommitmentStatus): StatusTone {
    return status === 'open' ? 'info' : status === 'settled' ? 'success' : 'neutral';
  }
  currencyOf(lineId: string): string {
    return this.lines().find((item) => item.id === lineId)?.currency ?? this.store.currency();
  }
  lineText(id: string): string {
    return this.store.lineLabel(id);
  }
  activityText(id: string): string {
    const item = this.activityList().find((activity) => activity.id === id);
    return item ? `${item.code} · ${item.name}` : 'Aucune';
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty || this.reason.dirty;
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
    this.pending.set('');
    this.form.reset({ date: today() });
    this.reason.reset('');
  }
  back(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
  }
  resetFilters(): void {
    this.search.reset();
    this.statusFilter.reset();
    this.lineFilter.reset();
    this.page.set(1);
  }
  open(item: Commitment): void {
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
    this.form.reset({ reference: this.suggestedReference(), date: today() });
    this.mode.set('form');
  }
  edit(item: Commitment): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.selectedId.set(item.id);
    this.form.reset({
      reference: item.reference,
      supplier: item.supplier,
      description: item.description,
      lineId: item.lineId,
      activityId: item.activityId,
      amount: item.amount,
      date: item.date,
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
    const input: CommitmentInput = {
      reference: value.reference.trim(),
      supplier: value.supplier.trim(),
      description: value.description.trim(),
      lineId: value.lineId,
      activityId: value.activityId,
      amount: value.amount,
      date: value.date,
    };
    try {
      const saved = this.store.saveCommitment(current?.id ?? null, current?.revision ?? 0, input);
      this.form.markAsPristine();
      this.reset();
      this.success.set(`L’engagement ${saved.reference} est enregistré.`);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Enregistrement impossible.');
    }
  }
  ask(status: CommitmentStatus): void {
    this.clearMessages();
    this.reason.reset('');
    this.pending.set(status);
  }
  cancelAsk(): void {
    this.pending.set('');
    this.reason.reset('');
  }
  confirmStatus(): void {
    const current = this.selected();
    const status = this.pending();
    this.clearMessages();
    this.reason.markAsTouched();
    if (!current || !status) return;
    if (this.reason.invalid) {
      this.error.set('Indiquez le motif.');
      return;
    }
    try {
      this.store.setCommitmentStatus(
        current.id,
        current.revision,
        status,
        this.reason.value.trim(),
      );
      this.pending.set('');
      this.reason.reset('');
      this.success.set(
        status === 'settled' ? 'L’engagement est soldé.' : 'L’engagement est annulé.',
      );
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Opération impossible.');
    }
  }
}
