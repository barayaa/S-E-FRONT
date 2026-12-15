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
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import {
  structureDescendantIds,
  structureLabel,
  structureOrdered,
  structurePath,
} from '../../projects/project-structure';
import { downloadCsv } from '../../indicators/indicator-csv';
import {
  BUDGET_CATEGORIES,
  COMMITMENT_STATUSES,
  EXPENSE_STATUSES,
  type BudgetCategory,
  type BudgetLine,
  type BudgetLineInput,
  type LineFigures,
} from '../finance.model';
import { combineFigures } from '../finance.calculations';
import { FinanceStore } from '../finance.store';

const text = (max: number, mandatory = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
const amount = () =>
  new FormControl<number | null>(null, {
    validators: [Validators.required, Validators.min(0), Validators.max(1e15)],
  });
const normalize = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();

@Component({
  selector: 'binov-finance-lines',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    ListToolsComponent,
    CurrencyPipe,
    DecimalPipe,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
  ],
  templateUrl: './finance-lines.component.html',
  styleUrls: ['../finance-forms.scss', './finance-lines.scss'],
})
export class FinanceLinesComponent {
  readonly store = inject(FinanceStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly categories = Object.entries(BUDGET_CATEGORIES);
  readonly commitmentStatuses = COMMITMENT_STATUSES;
  readonly expenseStatuses = EXPENSE_STATUSES;
  readonly mode = signal<'list' | 'form' | 'detail' | 'realloc'>('list');
  readonly selectedId = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly structureFilter = new FormControl('', { nonNullable: true });
  readonly funderFilter = new FormControl('', { nonNullable: true });
  readonly categoryFilter = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly structureTerm = toSignal(this.structureFilter.valueChanges, {
    initialValue: '',
  });
  private readonly funderTerm = toSignal(this.funderFilter.valueChanges, { initialValue: '' });
  private readonly categoryTerm = toSignal(this.categoryFilter.valueChanges, { initialValue: '' });
  readonly form = new FormGroup({
    code: text(30, true),
    label: text(180, true),
    category: new FormControl<BudgetCategory>('other', { nonNullable: true }),
    structureId: text(100),
    funderId: text(100),
    currency: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Z]{3}$/)],
    }),
    amount: amount(),
    reason: text(1000),
  });
  readonly realloc = new FormGroup({
    fromId: text(100, true),
    toId: text(100, true),
    amount: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0.01), Validators.max(1e15)],
    }),
    reason: text(1000, true),
  });
  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  private readonly reallocValue = toSignal(this.realloc.valueChanges, {
    initialValue: this.realloc.getRawValue(),
  });
  readonly lines = computed(() => this.store.data().lines);
  readonly selected = computed(
    () => this.lines().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly structureOptions = computed(() =>
    structureOrdered(this.store.structure()).map(({ node, depth }) => ({
      id: node.id,
      label: `${'   '.repeat(depth)}${node.code} · ${node.title}`,
    })),
  );
  readonly filtered = computed(() => {
    const scope = this.structureTerm()
      ? new Set(structureDescendantIds(this.store.structure(), this.structureTerm()))
      : null;
    const term = normalize(this.term());
    return this.lines()
      .filter(
        (item) =>
          (!scope || scope.has(item.structureId)) &&
          (!this.funderTerm() || item.funderId === this.funderTerm()) &&
          (!this.categoryTerm() || item.category === this.categoryTerm()) &&
          normalize(`${item.code} ${item.label} ${BUDGET_CATEGORIES[item.category]}`).includes(
            term,
          ),
      )
      .sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true }));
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
  readonly totals = computed(() => {
    const groups = new Map<string, LineFigures[]>();
    for (const item of this.filtered())
      groups.set(item.currency, [
        ...(groups.get(item.currency) ?? []),
        this.store.figures(item.id),
      ]);
    return [...groups.entries()].map(([currency, list]) => ({ currency, ...combineFigures(list) }));
  });
  readonly suggestedCode = computed(() => {
    const max = this.lines().reduce((top, item) => {
      const match = /^LB-(\d+)$/.exec(item.code);
      return match ? Math.max(top, Number(match[1])) : top;
    }, 0);
    return `LB-${String(max + 1).padStart(3, '0')}`;
  });
  readonly amountChanged = computed(() => {
    const line = this.selected();
    return !!line && this.mode() === 'form' && Number(this.formValue().amount ?? 0) !== line.amount;
  });
  readonly gauge = computed(() => {
    const id = this.formValue().structureId;
    const node = this.store.structure().find((item) => item.id === id);
    if (!node) return null;
    const scope = new Set(structureDescendantIds(this.store.structure(), node.id));
    const currency = this.formValue().currency ?? '';
    const allocated = this.lines()
      .filter(
        (item) =>
          scope.has(item.structureId) &&
          item.id !== this.selectedId() &&
          item.currency === currency,
      )
      .reduce((total, item) => total + item.amount, 0);
    const entered = Number(this.formValue().amount ?? 0);
    const rest = node.budget - allocated - entered;
    return {
      label: `${node.code} · ${node.title}`,
      budget: node.budget,
      allocated,
      rest,
      share: node.budget > 0 ? Math.min(100, ((allocated + entered) / node.budget) * 100) : 0,
      over: rest < 0,
    };
  });
  readonly detail = computed(() => {
    const line = this.selected();
    if (!line) return null;
    const data = this.store.data();
    return {
      line,
      figures: this.store.figures(line.id),
      commitments: data.commitments.filter((item) => item.lineId === line.id),
      expenses: data.expenses.filter((item) => item.lineId === line.id),
    };
  });
  readonly reallocFrom = computed(() => {
    const id = this.reallocValue().fromId;
    return id ? (this.lines().find((item) => item.id === id) ?? null) : null;
  });
  readonly reallocTargets = computed(() => {
    const from = this.reallocFrom();
    return this.lines().filter(
      (item) => item.id !== from?.id && (!from || item.currency === from.currency),
    );
  });
  readonly reallocFromAvailable = computed(() => {
    const id = this.reallocValue().fromId;
    return id ? this.store.figures(id).available : null;
  });
  readonly reallocToAvailable = computed(() => {
    const id = this.reallocValue().toId;
    return id ? this.store.figures(id).available : null;
  });
  readonly reallocOver = computed(() => {
    const available = this.reallocFromAvailable();
    const value = Number(this.reallocValue().amount ?? 0);
    return available !== null && value > available;
  });

  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.search.reset();
        this.structureFilter.reset();
        this.funderFilter.reset();
        this.categoryFilter.reset();
        this.page.set(1);
        this.clearMessages();
      });
    });
  }
  structureWay(id: string): string {
    return structurePath(this.store.structure(), id) || 'Non rattachée';
  }
  structureText(id: string): string {
    return structureLabel(this.store.structure(), id) || 'Non rattachée';
  }
  funderText(id: string): string {
    const funder = this.store.data().funders.find((item) => item.id === id);
    return funder ? this.store.funderName(funder) : 'Fonds propres';
  }
  categoryText(category: BudgetCategory): string {
    return BUDGET_CATEGORIES[category];
  }
  barWidth(rate: number | null): number {
    return Math.max(0, Math.min(100, rate ?? 0));
  }
  lineOption(line: BudgetLine): string {
    return `${line.code} · ${line.label}`;
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty || this.realloc.dirty;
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
    this.form.reset({ category: 'other', currency: this.store.currency() });
    this.realloc.reset();
  }
  back(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
  }
  resetFilters(): void {
    this.search.reset();
    this.structureFilter.reset();
    this.funderFilter.reset();
    this.categoryFilter.reset();
    this.page.set(1);
  }
  open(line: BudgetLine): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.selectedId.set(line.id);
    this.mode.set('detail');
    this.clearMessages();
  }
  create(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.form.reset({
      code: this.suggestedCode(),
      category: 'other',
      currency: this.store.currency(),
    });
    this.setStructureRule();
    this.mode.set('form');
  }
  edit(line: BudgetLine): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.selectedId.set(line.id);
    this.form.reset({
      code: line.code,
      label: line.label,
      category: line.category,
      structureId: line.structureId,
      funderId: line.funderId,
      currency: line.currency,
      amount: line.amount,
      reason: '',
    });
    this.setStructureRule();
    this.mode.set('form');
  }
  private setStructureRule(): void {
    const control = this.form.controls.structureId;
    control.setValidators(this.store.structure().length ? [Validators.required] : []);
    control.updateValueAndValidity();
  }
  save(): void {
    this.clearMessages();
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    const line = this.selected();
    if (this.form.invalid || value.amount === null) {
      this.error.set('Complétez les champs obligatoires avant d’enregistrer.');
      return;
    }
    if (line && value.amount !== line.amount && !value.reason.trim()) {
      this.error.set('Indiquez le motif de la révision du montant.');
      return;
    }
    const input: BudgetLineInput = {
      code: value.code.trim(),
      label: value.label.trim(),
      category: value.category,
      structureId: value.structureId,
      funderId: value.funderId,
      currency: value.currency,
      amount: value.amount,
    };
    try {
      const saved = this.store.saveLine(
        line?.id ?? null,
        line?.revision ?? 0,
        input,
        value.reason.trim(),
      );
      this.form.markAsPristine();
      this.reset();
      this.success.set(`La ligne ${saved.code} est enregistrée.`);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Enregistrement impossible.');
    }
  }
  openRealloc(source?: BudgetLine): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.realloc.reset({ fromId: source?.id ?? '' });
    this.mode.set('realloc');
  }
  saveRealloc(): void {
    this.clearMessages();
    this.realloc.markAllAsTouched();
    const value = this.realloc.getRawValue();
    if (this.realloc.invalid || value.amount === null) {
      this.error.set('Complétez les champs obligatoires avant de réallouer.');
      return;
    }
    try {
      this.store.reallocate(value.fromId, value.toId, value.amount, value.reason.trim());
      this.reset();
      this.success.set('Le budget est réalloué.');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Réallocation impossible.');
    }
  }
  exportCsv(): void {
    const head = [
      'Code',
      'Intitulé',
      'Catégorie',
      'Structure',
      'Bailleur',
      'Devise',
      'Budget',
      'Engagé',
      'Dépensé validé',
      'En attente',
      'Disponible',
    ];
    const body = this.filtered().map((item) => {
      const figures = this.store.figures(item.id);
      return [
        item.code,
        item.label,
        BUDGET_CATEGORIES[item.category],
        this.structureWay(item.structureId),
        this.funderText(item.funderId),
        item.currency,
        ...[
          figures.budget,
          figures.committed,
          figures.spent,
          figures.pending,
          figures.available,
        ].map(String),
      ];
    });
    downloadCsv('lignes-budgetaires.csv', [head, ...body]);
  }
}
