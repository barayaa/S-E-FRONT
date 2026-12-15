import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  DonutChartComponent,
  type DonutSegment,
} from '../../home/donut-chart/donut-chart.component';
import { structureDescendantIds, structureOrdered } from '../../projects/project-structure';
import { FinanceStore } from '../finance.store';
import {
  BUDGET_CATEGORIES,
  type BudgetCategory,
  type BudgetLine,
  type LineFigures,
} from '../finance.model';
import { combineFigures, funderReceived } from '../finance.calculations';
interface Alert {
  readonly level: 'high' | 'medium';
  readonly text: string;
  readonly link: string;
}
const COLORS = [
  '#1f5fd6',
  '#12284a',
  '#157a5a',
  '#b7791f',
  '#6b7f9e',
  '#4a9cc4',
  '#8a6bb0',
  '#a3b1c6',
];
const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);
const share = (value: number, total: number): number =>
  total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;
const money = (value: number, currency: string): string =>
  new Intl.NumberFormat('fr', {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    maximumFractionDigits: 0,
  }).format(value);
const nextMonth = (month: string): string => {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString().slice(0, 7);
};
@Component({
  selector: 'binov-finance-overview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DecimalPipe, RouterLink, DonutChartComponent],
  templateUrl: './finance-overview.component.html',
  styleUrls: ['./finance-overview.scss', './finance-overview-charts.scss'],
})
export class FinanceOverviewComponent {
  readonly store = inject(FinanceStore);
  readonly categories = BUDGET_CATEGORIES;
  private readonly today = new Date().toISOString().slice(0, 10);
  readonly bands = computed<readonly { currency: string; figures: LineFigures }[]>(() => {
    const lines = this.store.data().lines;
    const currencies = [...new Set(lines.map((item) => item.currency))].sort((a, b) =>
      a === this.store.currency() ? -1 : b === this.store.currency() ? 1 : a.localeCompare(b),
    );
    return currencies.map((currency) => ({
      currency,
      figures: combineFigures(
        lines
          .filter((item) => item.currency === currency)
          .map((item) => this.store.figures(item.id)),
      ),
    }));
  });
  private readonly projectLines = computed(() =>
    this.store.data().lines.filter((item) => item.currency === this.store.currency()),
  );
  readonly structureRows = computed(() => {
    const structure = this.store.structure();
    const lines = this.projectLines();
    const row = (
      id: string,
      code: string,
      title: string,
      depth: number,
      envelope: number | null,
      own: readonly BudgetLine[],
    ) => {
      const figures = combineFigures(own.map((item) => this.store.figures(item.id)));
      const used = figures.committed + figures.spent + figures.pending;
      const spentWidth = share(figures.spent, figures.budget);
      return {
        id,
        code,
        title,
        depth,
        envelope,
        count: own.length,
        figures,
        over: figures.available < -0.005,
        spentWidth,
        reservedWidth: Math.min(100 - spentWidth, share(used - figures.spent, figures.budget)),
        used: figures.budget > 0 ? (used / figures.budget) * 100 : null,
      };
    };
    if (!structure.length)
      return lines.length ? [row('project', '', 'Ensemble du projet', 0, null, lines)] : [];
    return structureOrdered(structure).map(({ node, depth }) => {
      const ids = new Set(structureDescendantIds(structure, node.id));
      return row(
        node.id,
        node.code,
        node.title,
        depth,
        node.budget,
        lines.filter((item) => ids.has(item.structureId)),
      );
    });
  });
  readonly funderRows = computed(() =>
    this.store.data().funders.map((funder) => {
      const own = this.store
        .data()
        .lines.filter((item) => item.funderId === funder.id && item.currency === funder.currency);
      const figures = combineFigures(own.map((item) => this.store.figures(item.id)));
      const received = funderReceived(funder);
      return {
        id: funder.id,
        name: this.store.funderName(funder),
        agreementRef: funder.agreementRef,
        currency: funder.currency,
        amount: funder.amount,
        allocated: figures.budget,
        spent: figures.spent,
        received,
        allocatedWidth: share(figures.budget, funder.amount),
        spentWidth: share(figures.spent, funder.amount),
        receivedWidth: share(received, funder.amount),
      };
    }),
  );
  readonly breakdown = computed(() => {
    const totals = new Map<BudgetCategory, number>();
    for (const line of this.projectLines())
      totals.set(line.category, (totals.get(line.category) ?? 0) + line.amount);
    const total = sum([...totals.values()]);
    const unit = total >= 1e6 ? 1e6 : 1;
    const entries = [...totals.entries()]
      .filter(([, value]) => value > 0)
      .sort((a, b) => b[1] - a[1]);
    const segments: DonutSegment[] = entries.map(([category, value], index) => ({
      label: BUDGET_CATEGORIES[category],
      value: Math.round(value / unit),
      color: COLORS[index % COLORS.length]!,
    }));
    return {
      caption: unit > 1 ? `M ${this.store.currency()}` : this.store.currency(),
      segments,
      legend: entries.map(([category, value], index) => ({
        label: BUDGET_CATEGORIES[category],
        amount: value,
        percent: total > 0 ? (value / total) * 100 : 0,
        color: COLORS[index % COLORS.length]!,
      })),
    };
  });
  readonly curve = computed(() => {
    const project = this.store.context.activeProject();
    const currency = this.store.currency();
    const spent = this.store
      .data()
      .expenses.filter((item) => item.status === 'validated' && item.currency === currency);
    const budget = sum(this.projectLines().map((item) => item.amount)) || project?.budget || 0;
    if (!spent.length || !budget) return null;
    const byMonth = new Map<string, number>();
    for (const item of spent)
      byMonth.set(item.date.slice(0, 7), (byMonth.get(item.date.slice(0, 7)) ?? 0) + item.amount);
    const keys = [...byMonth.keys()].sort();
    const current = this.today.slice(0, 7);
    const first =
      project?.startDate?.slice(0, 7) && project.startDate.slice(0, 7) < keys[0]!
        ? project.startDate.slice(0, 7)
        : keys[0]!;
    let last = keys.at(-1)! > current ? keys.at(-1)! : current;
    if (
      project?.endDate &&
      project.endDate.slice(0, 7) < last &&
      project.endDate.slice(0, 7) >= keys.at(-1)!
    )
      last = project.endDate.slice(0, 7);
    const months: string[] = [];
    for (let month = first; month <= last && months.length < 60; month = nextMonth(month))
      months.push(month);
    let running = 0;
    const cumulative = months.map((month) => (running += byMonth.get(month) ?? 0));
    const yMax = Math.max(budget, running) * 1.05;
    const left = 62;
    const right = 700;
    const top = 14;
    const bottom = 216;
    const x = (index: number) =>
      months.length > 1
        ? left + (index * (right - left)) / (months.length - 1)
        : (left + right) / 2;
    const y = (value: number) => bottom - (value / yMax) * (bottom - top);
    const points = cumulative.map(
      (value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`,
    );
    const compact = new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 });
    const step = Math.ceil(months.length / 8);
    return {
      line: points.join(' '),
      area: `${x(0).toFixed(1)},${bottom} ${points.join(' ')} ${x(months.length - 1).toFixed(1)},${bottom}`,
      budgetY: y(budget),
      left,
      right,
      bottom,
      total: running,
      budget,
      currency,
      labels: months
        .map((month, index) => ({
          x: x(index),
          text: new Date(`${month}-01T00:00:00Z`).toLocaleDateString('fr', {
            month: 'short',
            year: '2-digit',
            timeZone: 'UTC',
          }),
        }))
        .filter((_, index) => index % step === 0),
      ticks: [0, 0.5, 1].map((part) => ({
        y: y(budget * part),
        text: compact.format(budget * part),
      })),
      description: `Dépenses validées cumulées : ${money(running, currency)} sur un budget de ${money(budget, currency)}.`,
    };
  });
  readonly alerts = computed<readonly Alert[]>(() => {
    const data = this.store.data();
    const items: Alert[] = [];
    const lineCode = (id: string) => data.lines.find((item) => item.id === id)?.code ?? '';
    for (const line of data.lines) {
      const figures = this.store.figures(line.id);
      if (figures.available < -0.005)
        items.push({
          level: 'high',
          text: `La ligne ${line.code} dépasse son budget de ${money(-figures.available, line.currency)}.`,
          link: 'lignes',
        });
    }
    const pending = data.expenses.filter((item) => item.status === 'recorded');
    for (const currency of new Set(pending.map((item) => item.currency))) {
      const own = pending.filter((item) => item.currency === currency);
      items.push({
        level: 'medium',
        text: `${own.length} dépense${own.length > 1 ? 's' : ''} à valider pour ${money(sum(own.map((item) => item.amount)), currency)}.`,
        link: 'depenses',
      });
    }
    const limit = new Date(`${this.today}T00:00:00Z`);
    limit.setUTCDate(limit.getUTCDate() - 90);
    const old = data.commitments
      .filter((item) => item.status === 'open' && item.date < limit.toISOString().slice(0, 10))
      .sort((a, b) => a.date.localeCompare(b.date));
    for (const item of old.slice(0, 4))
      items.push({
        level: 'medium',
        text: `Engagement ${item.reference} (${item.supplier}) ouvert depuis plus de 90 jours, ligne ${lineCode(item.lineId)}.`,
        link: 'engagements',
      });
    if (old.length > 4)
      items.push({
        level: 'medium',
        text: `${old.length - 4} autres engagements ouverts depuis plus de 90 jours.`,
        link: 'engagements',
      });
    for (const funder of data.funders) {
      const late = funder.tranches.filter(
        (item) => !item.receivedDate && item.expectedDate < this.today,
      );
      const name = this.store.funderName(funder);
      for (const tranche of late)
        items.push({
          level: 'high',
          text: `Tranche « ${tranche.label} » de ${name} attendue le ${new Date(tranche.expectedDate).toLocaleDateString('fr-FR', { timeZone: 'UTC' })} et non reçue (${money(tranche.amount, funder.currency)}).`,
          link: 'bailleurs',
        });
      const left =
        funder.amount -
        sum(
          data.lines
            .filter((item) => item.funderId === funder.id && item.currency === funder.currency)
            .map((item) => item.amount),
        );
      if (left > 0.005)
        items.push({
          level: 'medium',
          text: `La convention ${funder.agreementRef || name} n’est pas intégralement affectée aux lignes : reste ${money(left, funder.currency)}.`,
          link: 'bailleurs',
        });
    }
    return items;
  });
  readonly empty = computed(
    () => !this.store.data().lines.length && !this.store.data().funders.length,
  );
}
