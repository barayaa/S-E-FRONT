import { InjectionToken } from '@angular/core';
import {
  type BudgetLine,
  type BudgetLineInput,
  type Commitment,
  type CommitmentInput,
  type CommitmentStatus,
  type Expense,
  type ExpenseInput,
  type FinanceData,
  type Funder,
  type FunderInput,
} from './finance.model';
export interface FinanceRepository {
  read(): FinanceData;
  saveFunder(id: string | null, revision: number, input: FunderInput): Funder;
  saveLine(id: string | null, revision: number, input: BudgetLineInput, reason: string): BudgetLine;
  reallocate(fromLineId: string, toLineId: string, amount: number, reason: string): void;
  saveCommitment(id: string | null, revision: number, input: CommitmentInput): Commitment;
  setCommitmentStatus(id: string, revision: number, status: CommitmentStatus, reason: string): void;
  saveExpense(id: string | null, revision: number, input: ExpenseInput): Expense;
  decideExpense(
    id: string,
    revision: number,
    decision: 'validated' | 'rejected',
    comment: string,
  ): void;
}
export const FINANCE_REPOSITORY = new InjectionToken<FinanceRepository>('FinanceRepository');
