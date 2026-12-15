import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { ACCOUNT_CLASSES, type TrialBalance, type TrialBalanceRow } from '../accounting-api.model';
import { AccountingApiService } from '../accounting-api.service';
import { amount, defaultRange } from '../accounting-format';

interface ClassGroup {
  readonly key: string;
  readonly label: string;
  readonly rows: readonly TrialBalanceRow[];
}

/** Balance générale : une section par devise, les comptes regroupés par classe. */
@Component({
  selector: 'binov-trial-balance',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trial-balance.component.html',
  styleUrls: ['../../workspace-common.scss', '../accounting.scss'],
})
export class TrialBalanceComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(AccountingApiService);

  readonly amount = amount;

  readonly from = signal(defaultRange().from);
  readonly to = signal(defaultRange().to);
  readonly projectId = signal('');
  readonly balance = signal<TrialBalance | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  /** Une section par devise : deux devises ne sont jamais additionnées. */
  readonly sections = computed(() => {
    const balance = this.balance();
    if (!balance) return [];

    return balance.totals.map((total) => ({
      total,
      groups: groupByClass(balance.rows.filter((row) => row.currency === total.currency)),
    }));
  });

  /** Chiffres clés de la première devise, lus dans les soldes de clôture. */
  readonly highlights = computed(() => {
    const section = this.sections()[0];
    const balance = this.balance();
    if (!section || !balance) return null;

    const rows = balance.rows.filter((row) => row.currency === section.total.currency);
    const net = (row: TrialBalanceRow) => row.closingDebit - row.closingCredit;
    const sum = (filter: (row: TrialBalanceRow) => boolean, sign = 1) =>
      rows.filter(filter).reduce((total, row) => total + sign * net(row), 0);

    return {
      currency: section.total.currency,
      cash: sum((row) => row.accountClass === 5),
      donorFunds: sum((row) => row.accountNumber.startsWith('45'), -1),
      charges: sum((row) => row.accountClass === 6),
      products: sum((row) => row.accountClass === 7, -1),
      balanced: this.isBalanced(section.total),
      gap: Math.abs(section.total.closingDebit - section.total.closingCredit),
    };
  });

  constructor() {
    effect(() => {
      const query = { from: this.from(), to: this.to(), projectId: this.projectId() };
      untracked(() => this.load(query.from, query.to, query.projectId));
    });
  }

  set(target: 'from' | 'to' | 'projectId', event: Event): void {
    this[target].set((event.target as HTMLInputElement | HTMLSelectElement).value);
  }

  isBalanced(total: { closingDebit: number; closingCredit: number }): boolean {
    return Math.abs(total.closingDebit - total.closingCredit) < 0.005;
  }

  private load(from: string, to: string, projectId: string): void {
    this.loading.set(true);
    this.error.set('');
    this.api.trialBalance(from, to, projectId).subscribe({
      next: (balance) => {
        this.balance.set(balance);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

function groupByClass(rows: readonly TrialBalanceRow[]): ClassGroup[] {
  const groups = new Map<number, TrialBalanceRow[]>();
  for (const row of rows) {
    groups.set(row.accountClass, [...(groups.get(row.accountClass) ?? []), row]);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([accountClass, items]) => ({
      key: String(accountClass),
      label: `Classe ${accountClass} · ${ACCOUNT_CLASSES[accountClass] ?? ''}`,
      rows: items,
    }));
}
