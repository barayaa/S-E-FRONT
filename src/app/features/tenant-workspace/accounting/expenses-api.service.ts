import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  BudgetLineExecution,
  Expense,
  ExpenseAction,
  ExpenseEvent,
  ExpenseInput,
  ExpenseKind,
  ExpenseStatus,
  FinanceSettings,
  Supplier,
} from './expenses-api.model';
import type { Entry } from './accounting-api.model';

export interface ExpenseFilter {
  readonly projectId?: string;
  readonly kind?: ExpenseKind | '';
  readonly status?: ExpenseStatus | '';
  readonly toDo?: boolean;
  readonly overdue?: boolean;
}

/** Chaîne de la dépense M11 (lot 2). Chaque étape est un POST `/expenses/{id}/{action}`. */
@Injectable({ providedIn: 'root' })
export class ExpensesApiService {
  private readonly api = inject(ApiClient);

  list(filter: ExpenseFilter): Observable<Expense[]> {
    return this.api
      .get<Expense[]>('/expenses', {
        projectId: filter.projectId || undefined,
        kind: filter.kind || undefined,
        status: filter.status || undefined,
        toDo: filter.toDo || undefined,
        overdue: filter.overdue || undefined,
      })
      .pipe(map((items) => items.map(toExpense)));
  }

  get(id: string): Observable<Expense> {
    return this.api.get<Expense>(`/expenses/${id}`).pipe(map(toExpense));
  }

  create(input: ExpenseInput): Observable<Expense> {
    return this.api.post<Expense>('/expenses', input).pipe(map(toExpense));
  }

  update(id: string, input: ExpenseInput): Observable<Expense> {
    return this.api.patch<Expense>(`/expenses/${id}`, input).pipe(map(toExpense));
  }

  /** Une étape du circuit ; le corps dépend de l'action (voir le panneau d'actions). */
  act(id: string, action: ExpenseAction, body: object = {}): Observable<Expense> {
    return this.api.post<Expense>(`/expenses/${id}/${action}`, body).pipe(map(toExpense));
  }

  events(id: string): Observable<ExpenseEvent[]> {
    return this.api.get<ExpenseEvent[]>(`/expenses/${id}/events`);
  }

  entries(id: string): Observable<Entry[]> {
    return this.api.get<Entry[]>(`/expenses/${id}/entries`);
  }

  budgetExecution(projectId: string): Observable<BudgetLineExecution[]> {
    return this.api
      .get<BudgetLineExecution[]>(`/projects/${projectId}/budget-execution`)
      .pipe(map((lines) => lines.map(toExecution)));
  }

  // Paramètres et fournisseurs --------------------------------------------------------------

  settings(): Observable<FinanceSettings> {
    return this.api.get<FinanceSettings>('/finance/settings');
  }

  updateSettings(input: Partial<FinanceSettings>): Observable<FinanceSettings> {
    return this.api.patch<FinanceSettings>('/finance/settings', input);
  }

  suppliers(): Observable<Supplier[]> {
    return this.api.get<Supplier[]>('/finance/suppliers');
  }

  createSupplier(input: Partial<Supplier>): Observable<Supplier> {
    return this.api.post<Supplier>('/finance/suppliers', input);
  }

  updateSupplier(id: string, input: Partial<Supplier>): Observable<Supplier> {
    return this.api.patch<Supplier>(`/finance/suppliers/${id}`, input);
  }
}

/** Montants BigDecimal : normalisés en nombres. */
function toExpense(expense: Expense): Expense {
  return {
    ...expense,
    estimatedAmount: apiNumber(expense.estimatedAmount) ?? 0,
    amount: apiNumber(expense.amount),
    available: apiNumber(expense.available),
  };
}

function toExecution(line: BudgetLineExecution): BudgetLineExecution {
  return {
    ...line,
    budget: apiNumber(line.budget) ?? 0,
    committed: apiNumber(line.committed) ?? 0,
    paid: apiNumber(line.paid) ?? 0,
    pending: apiNumber(line.pending) ?? 0,
    available: apiNumber(line.available) ?? 0,
    rate: apiNumber(line.rate) ?? 0,
  };
}
