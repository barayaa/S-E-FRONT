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
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import type { Funder, FunderInput, FunderTranche } from '../finance.model';
import { funderAllocated, funderExpected, funderReceived } from '../finance.calculations';
import { FinanceStore } from '../finance.store';

const text = (max: number, mandatory = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
const today = () => new Date().toISOString().slice(0, 10);
const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `tr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const trancheGroup = (tranche?: FunderTranche) =>
  new FormGroup({
    id: new FormControl(tranche?.id ?? newId(), { nonNullable: true }),
    label: text(120, true),
    expectedDate: text(10, true),
    amount: new FormControl<number | null>(tranche?.amount ?? null, {
      validators: [Validators.required, Validators.min(0.01), Validators.max(1e15)],
    }),
    receivedDate: text(10),
  });

@Component({
  selector: 'binov-finance-funders',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
  ],
  templateUrl: './finance-funders.component.html',
  styleUrls: ['../finance-forms.scss', './finance-funders.scss'],
})
export class FinanceFundersComponent {
  readonly store = inject(FinanceStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly mode = signal<'list' | 'form'>('list');
  readonly selectedId = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly receiveDates = signal<Readonly<Record<string, string>>>({});
  readonly today = today();
  readonly form = new FormGroup({
    referenceId: text(100, true),
    agreementRef: text(80, true),
    currency: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Z]{3}$/)],
    }),
    amount: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0.01), Validators.max(1e15)],
    }),
    startDate: text(10, true),
    endDate: text(10, true),
    tranches: new FormArray<ReturnType<typeof trancheGroup>>([]),
  });
  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  readonly funders = computed(() => this.store.data().funders);
  readonly selected = computed(
    () => this.funders().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly cards = computed(() =>
    this.funders().map((funder) => {
      const data = this.store.data();
      const spent = data.lines
        .filter((line) => line.funderId === funder.id)
        .reduce((total, line) => total + this.store.figures(line.id).spent, 0);
      const received = funderReceived(funder);
      const allocated = funderAllocated(funder, data);
      return {
        funder,
        name: this.store.funderName(funder),
        allocated,
        spent,
        received,
        balance: funder.amount - received,
        expected: funderExpected(funder),
        allocatedShare: this.share(allocated, funder.amount),
        spentShare: this.share(spent, funder.amount),
        receivedShare: this.share(received, funder.amount),
      };
    }),
  );
  readonly references = computed(() => this.store.fundingReferences());
  readonly trancheTotal = computed(() =>
    (this.formValue().tranches ?? []).reduce((total, item) => total + Number(item.amount ?? 0), 0),
  );
  readonly trancheOver = computed(() => this.trancheTotal() > Number(this.formValue().amount ?? 0));

  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.receiveDates.set({});
        this.clearMessages();
      });
    });
  }
  share(value: number, total: number): number {
    return total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;
  }
  isLate(tranche: FunderTranche): boolean {
    return !tranche.receivedDate && tranche.expectedDate < today();
  }
  receiveDate(tranche: FunderTranche): string {
    return this.receiveDates()[tranche.id] ?? today();
  }
  setReceiveDate(tranche: FunderTranche, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.receiveDates.update((map) => ({ ...map, [tranche.id]: value }));
  }
  get tranches(): FormArray<ReturnType<typeof trancheGroup>> {
    return this.form.controls.tranches;
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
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
    this.tranches.clear();
    this.form.reset({ currency: this.store.currency() });
  }
  back(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
  }
  create(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.mode.set('form');
  }
  edit(funder: Funder): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.selectedId.set(funder.id);
    for (const tranche of funder.tranches) {
      const group = trancheGroup(tranche);
      group.patchValue({
        label: tranche.label,
        expectedDate: tranche.expectedDate,
        receivedDate: tranche.receivedDate,
      });
      this.tranches.push(group);
    }
    this.form.patchValue({
      referenceId: funder.referenceId,
      agreementRef: funder.agreementRef,
      currency: funder.currency,
      amount: funder.amount,
      startDate: funder.startDate,
      endDate: funder.endDate,
    });
    this.form.markAsPristine();
    this.mode.set('form');
  }
  addTranche(): void {
    this.tranches.push(trancheGroup());
    this.form.markAsDirty();
  }
  removeTranche(index: number): void {
    this.tranches.removeAt(index);
    this.form.markAsDirty();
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
    const input: FunderInput = {
      referenceId: value.referenceId,
      agreementRef: value.agreementRef.trim(),
      amount: value.amount,
      currency: value.currency,
      startDate: value.startDate,
      endDate: value.endDate,
      tranches: value.tranches.map((item) => ({
        id: item.id,
        label: item.label.trim(),
        expectedDate: item.expectedDate,
        amount: Number(item.amount ?? 0),
        receivedDate: item.receivedDate,
      })),
    };
    try {
      const saved = this.store.saveFunder(current?.id ?? null, current?.revision ?? 0, input);
      this.form.markAsPristine();
      this.reset();
      this.success.set(`La convention ${saved.agreementRef} est enregistrée.`);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Enregistrement impossible.');
    }
  }
  markReceived(funder: Funder, tranche: FunderTranche): void {
    this.clearMessages();
    const date = this.receiveDate(tranche);
    if (!date) {
      this.error.set('Indiquez la date de réception.');
      return;
    }
    const input: FunderInput = {
      referenceId: funder.referenceId,
      agreementRef: funder.agreementRef,
      amount: funder.amount,
      currency: funder.currency,
      startDate: funder.startDate,
      endDate: funder.endDate,
      tranches: funder.tranches.map((item) =>
        item.id === tranche.id ? { ...item, receivedDate: date } : item,
      ),
    };
    try {
      this.store.saveFunder(funder.id, funder.revision, input);
      this.success.set(`La tranche « ${tranche.label} » est marquée comme reçue.`);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Opération impossible.');
    }
  }
}
