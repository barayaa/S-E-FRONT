import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { Router } from '@angular/router';
import { ApiError } from '../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { amount } from './accounting-format';
import {
  EXPENSE_KINDS,
  EXPENSE_STATUSES,
  expenseTone,
  type Expense,
  type ExpenseKind,
  type ExpenseStatus,
} from './expenses-api.model';
import { ExpensesApiService } from './expenses-api.service';

/**
 * Liste des dépenses. « À traiter » ne garde que celles qui attendent une action de
 * l'utilisateur connecté (calcul du serveur) : c'est la corbeille de chacun.
 */
@Component({
  selector: 'binov-expenses-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DisplayDatePipe, StatusBadgeComponent],
  templateUrl: './expenses-list.component.html',
  styleUrls: ['../workspace-common.scss', './accounting.scss'],
})
export class ExpensesListComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(ExpensesApiService);
  private readonly router = inject(Router);

  readonly amount = amount;
  readonly kinds = Object.entries(EXPENSE_KINDS) as [ExpenseKind, string][];
  readonly statuses = Object.entries(EXPENSE_STATUSES) as [ExpenseStatus, string][];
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

  constructor() {
    effect(() => {
      const filter = {
        projectId: this.projectId(),
        kind: this.kind(),
        status: this.status(),
        toDo: this.toDo(),
        overdue: this.overdue(),
      };
      untracked(() => this.load(filter));
    });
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
    void this.router.navigate(['/tenant-workspace/modules/M11/depenses', expense.id]);
  }
}
