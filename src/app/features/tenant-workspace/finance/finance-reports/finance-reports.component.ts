import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { structureOrdered } from '../../projects/project-structure';
import { downloadCsv } from '../../indicators/indicator-csv';
import { FinanceStore } from '../finance.store';
import {
  BUDGET_CATEGORIES,
  EXPENSE_STATUSES,
  type BudgetLine,
  type Expense,
  type LineFigures,
} from '../finance.model';
import { combineFigures, lineFigures, funderReceived } from '../finance.calculations';
type Grouping = 'structure' | 'line' | 'funder' | 'category';
const GROUPINGS: readonly { id: Grouping; label: string }[] = [
  { id: 'structure', label: 'Par élément de structure' },
  { id: 'line', label: 'Par ligne budgétaire' },
  { id: 'funder', label: 'Par bailleur' },
  { id: 'category', label: 'Par catégorie' },
];
const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);
const plain = (value: number): string => String(Math.round(value * 100) / 100);
@Component({
  selector: 'binov-finance-reports',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [CurrencyPipe, DecimalPipe, RouterLink, DisplayDatePipe],
  templateUrl: './finance-reports.component.html',
  styleUrls: ['./finance-reports.scss', './finance-reports-print.scss'],
})
export class FinanceReportsComponent {
  readonly store = inject(FinanceStore);
  readonly groupings = GROUPINGS;
  readonly statuses = EXPENSE_STATUSES;
  readonly today = new Date().toISOString();
  readonly view = signal<'situation' | 'funder'>('situation');
  readonly grouping = signal<Grouping>('structure');
  readonly from = signal('');
  readonly to = signal('');
  readonly funderId = signal('');
  readonly funders = computed(() =>
    this.store.data().funders.map((item) => ({
      id: item.id,
      name: `${this.store.funderName(item)}${item.agreementRef ? ` · ${item.agreementRef}` : ''}`,
    })),
  );
  private inPeriod(expense: Expense): boolean {
    return (
      (!this.from() || expense.date >= this.from()) && (!this.to() || expense.date <= this.to())
    );
  }
  private readonly periodExpenses = computed(() =>
    this.store.data().expenses.filter((item) => this.inPeriod(item)),
  );
  private figures(line: BudgetLine): LineFigures {
    return lineFigures(line, this.store.data().commitments, this.periodExpenses());
  }
  private groupOf(line: BudgetLine): { key: string; label: string; order: number; depth: number } {
    const mode = this.grouping();
    const data = this.store.data();
    if (mode === 'line')
      return { key: line.id, label: `${line.code} · ${line.label}`, order: 0, depth: 0 };
    if (mode === 'category')
      return { key: line.category, label: BUDGET_CATEGORIES[line.category], order: 0, depth: 0 };
    if (mode === 'funder') {
      const funder = data.funders.find((item) => item.id === line.funderId);
      return {
        key: line.funderId || 'none',
        label: funder ? this.store.funderName(funder) : 'Non affectée à un bailleur',
        order: 0,
        depth: 0,
      };
    }
    const ordered = structureOrdered(this.store.structure());
    const index = ordered.findIndex((item) => item.node.id === line.structureId);
    const found = ordered[index];
    return found
      ? {
          key: found.node.id,
          label: `${found.node.code} · ${found.node.title}`,
          order: index,
          depth: found.depth,
        }
      : { key: 'none', label: 'Non rattachée', order: 9999, depth: 0 };
  }
  readonly sections = computed(() => {
    const lines = this.store.data().lines;
    const currencies = [...new Set(lines.map((item) => item.currency))].sort((a, b) =>
      a === this.store.currency() ? -1 : b === this.store.currency() ? 1 : a.localeCompare(b),
    );
    return currencies.map((currency) => {
      const groups = new Map<
        string,
        { label: string; order: number; depth: number; figures: LineFigures[] }
      >();
      for (const line of lines.filter((item) => item.currency === currency)) {
        const group = this.groupOf(line);
        const entry = groups.get(group.key) ?? {
          label: group.label,
          order: group.order,
          depth: group.depth,
          figures: [],
        };
        entry.figures.push(this.figures(line));
        groups.set(group.key, entry);
      }
      const rows = [...groups.values()]
        .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, 'fr'))
        .map((item) => ({
          label: item.label,
          depth: item.depth,
          figures: combineFigures(item.figures),
        }));
      return { currency, rows, total: combineFigures(rows.map((item) => item.figures)) };
    });
  });
  readonly selectedFunder = computed(
    () =>
      this.store.data().funders.find((item) => item.id === this.funderId()) ??
      this.store.data().funders[0] ??
      null,
  );
  readonly report = computed(() => {
    const funder = this.selectedFunder();
    if (!funder) return null;
    const data = this.store.data();
    const lines = data.lines.filter((item) => item.funderId === funder.id);
    const validated = data.expenses.filter(
      (item) => item.status === 'validated' && lines.some((line) => line.id === item.lineId),
    );
    const groups = lines
      .map((line) => {
        const expenses = validated
          .filter((item) => item.lineId === line.id && this.inPeriod(item))
          .sort((a, b) => a.date.localeCompare(b.date) || a.reference.localeCompare(b.reference));
        return { line, expenses, subtotal: sum(expenses.map((item) => item.amount)) };
      })
      .filter((item) => item.expenses.length);
    const period = sum(groups.map((item) => item.subtotal));
    const cumulative = sum(
      validated.filter((item) => item.currency === funder.currency).map((item) => item.amount),
    );
    const received = funderReceived(funder);
    const otherCurrencies = [
      ...new Set(
        groups
          .filter((item) => item.line.currency !== funder.currency)
          .map((item) => item.line.currency),
      ),
    ];
    return {
      funder,
      name: this.store.funderName(funder),
      groups,
      period,
      cumulative,
      received,
      remaining: funder.amount - cumulative,
      unspentFunds: received - cumulative,
      mixed: otherCurrencies.length > 0,
    };
  });
  readonly project = computed(() => this.store.context.activeProject());
  pick(event: Event, target: 'from' | 'to' | 'funder'): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    if (target === 'from') this.from.set(value);
    else if (target === 'to') this.to.set(value);
    else this.funderId.set(value);
  }
  chooseGrouping(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as Grouping;
    if (GROUPINGS.some((item) => item.id === value)) this.grouping.set(value);
  }
  print(): void {
    globalThis.print();
  }
  exportSituation(): void {
    if (!this.store.can('export')) return;
    downloadCsv(`situation-budgetaire-${this.grouping()}.csv`, [
      [
        'Regroupement',
        'Devise',
        'Budget',
        'Engagé',
        'Dépensé validé',
        'En attente',
        'Disponible',
        'Taux de consommation (%)',
      ],
      ...this.sections().flatMap((section) =>
        [
          ...section.rows.map((row) => [row.label, section.currency, row.figures] as const),
          ['Total', section.currency, section.total] as const,
        ].map(([label, currency, figures]) => [
          label,
          currency,
          plain(figures.budget),
          plain(figures.committed),
          plain(figures.spent),
          plain(figures.pending),
          plain(figures.available),
          figures.rate === null ? '' : plain(figures.rate),
        ]),
      ),
    ]);
  }
  exportJournal(): void {
    if (!this.store.can('export')) return;
    const data = this.store.data();
    const funderOf = (lineId: string) => {
      const line = data.lines.find((item) => item.id === lineId);
      const funder = data.funders.find((item) => item.id === line?.funderId);
      return funder ? this.store.funderName(funder) : '';
    };
    downloadCsv('journal-des-depenses.csv', [
      [
        'Date',
        'Pièce',
        'Bénéficiaire',
        'Libellé',
        'Ligne budgétaire',
        'Bailleur',
        'Engagement',
        'Montant',
        'Devise',
        'Statut',
        'Décidé par',
        'Motif de dépassement',
      ],
      ...this.periodExpenses()
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((item) => [
          item.date,
          item.reference,
          item.payee,
          item.description,
          this.store.lineLabel(item.lineId),
          funderOf(item.lineId),
          data.commitments.find((commitment) => commitment.id === item.commitmentId)?.reference ??
            '',
          plain(item.amount),
          item.currency,
          EXPENSE_STATUSES[item.status],
          item.decidedBy,
          item.overrunReason,
        ]),
    ]);
  }
}
