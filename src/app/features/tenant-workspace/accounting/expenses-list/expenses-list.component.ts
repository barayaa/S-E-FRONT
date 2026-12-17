import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { amount } from '../accounting-format';
import {
  EXPENSE_KINDS,
  CURRENT_STATUSES,
  EXPENSE_STATUSES,
  expenseTone,
  type Expense,
  type ExpenseKind,
  type ExpenseStatus,
} from '../expenses-api.model';
import { ExpensesApiService } from '../expenses-api.service';

/**
 * Liste des dépenses. « À traiter » ne garde que celles qui attendent une action de
 * l'utilisateur connecté (calcul du serveur) : c'est la corbeille de chacun.
 */
@Component({
  selector: 'binov-expenses-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    DisplayDatePipe,
    NzButtonModule,
    StatusBadgeComponent,
  ],
  templateUrl: './expenses-list.component.html',
  styleUrls: ['../../workspace-common.scss', '../accounting.scss'],
})
export class ExpensesListComponent {
  readonly expensePager = paginate(() => this.expenses());
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(ExpensesApiService);
  private readonly router = inject(Router);

  readonly amount = amount;

  /** Change quand une dépense est modifiée dans la modale : la liste se recharge. */
  readonly version = input(0);
  readonly kinds = Object.entries(EXPENSE_KINDS) as [ExpenseKind, string][];
  readonly statuses = CURRENT_STATUSES.map(
    (code) => [code, EXPENSE_STATUSES[code]] as [ExpenseStatus, string],
  );
  readonly kindLabels = EXPENSE_KINDS;
  readonly statusLabels = EXPENSE_STATUSES;
  readonly tone = expenseTone;

  readonly expenses = signal<readonly Expense[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly projectId = signal('');
  readonly kind = signal<ExpenseKind | ''>('');
  readonly status = signal<ExpenseStatus | ''>('');
  readonly toDo = signal(true);
  readonly overdue = signal(false);

  /** Toutes les dépenses visibles, sans filtre : base des chiffres clés. */
  private readonly all = signal<readonly Expense[]>([]);
  /** Celles qui attendent l'utilisateur. */
  private readonly mine = signal<readonly Expense[]>([]);

  readonly stats = computed(() => {
    const items = this.all();
    const done = new Set<ExpenseStatus>(['CLOSED', 'SETTLED', 'CANCELLED']);
    const paid = new Set<ExpenseStatus>([
      'PAID',
      'DISBURSED',
      'JUSTIFIED',
      'CHECKED_JUSTIFICATION',
      'CLOSED',
      'SETTLED',
    ]);
    const value = (item: Expense) => item.amount ?? item.estimatedAmount ?? 0;
    const open = items.filter((item) => !done.has(item.status) && item.status !== 'DRAFT');
    const paidItems = items.filter((item) => paid.has(item.status));

    return {
      toDo: this.mine().length,
      open: open.length,
      openAmount: open.reduce((sum, item) => sum + value(item), 0),
      paidAmount: paidItems.reduce((sum, item) => sum + value(item), 0),
      paidCount: paidItems.length,
      overdue: items.filter((item) => item.overdue).length,
      currency: items[0]?.currency ?? 'XOF',
    };
  });

  constructor() {
    effect(() => {
      this.version();
      const filter = {
        projectId: this.projectId(),
        kind: this.kind(),
        status: this.status(),
        toDo: this.toDo(),
        overdue: this.overdue(),
      };
      untracked(() => this.load(filter));
    });

    // Chiffres des pastilles, recalculés aussi après chaque action dans la modale.
    effect(() => {
      this.version();
      untracked(() => this.loadStats());
    });
  }

  private loadStats(): void {
    this.api.list({ projectId: '', kind: '', status: '', toDo: false, overdue: false }).subscribe({
      next: (items) => this.all.set(items),
      error: () => this.all.set([]),
    });
    this.api.list({ projectId: '', kind: '', status: '', toDo: true, overdue: false }).subscribe({
      next: (items) => this.mine.set(items),
      error: () => this.mine.set([]),
    });
  }

  /** Clic sur une carte : applique le filtre correspondant. */
  focus(target: 'toDo' | 'overdue' | 'all'): void {
    this.toDo.set(target === 'toDo');
    this.overdue.set(target === 'overdue');
  }

  private load(filter: Parameters<ExpensesApiService['list']>[0]): void {
    this.loading.set(true);
    this.error.set('');
    this.api.list(filter).subscribe({
      next: (items) => {
        this.expenses.set(items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  set(target: 'projectId' | 'kind' | 'status', event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (target === 'kind') this.kind.set(value as ExpenseKind | '');
    else if (target === 'status') this.status.set(value as ExpenseStatus | '');
    else this.projectId.set(value);
  }

  projectCode(id: string): string {
    return this.context.projects().find((project) => project.id === id)?.code ?? '';
  }

  open(expense: Expense): void {
    void this.router.navigate([], {
      queryParams: { depense: expense.id },
      queryParamsHandling: 'merge',
    });
  }
}
