import type {
  BudgetLine,
  Commitment,
  Expense,
  FinanceData,
  Funder,
  LineFigures,
} from './finance.model';
const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);
/** Chiffres d'une ligne : un engagement soldé ou annulé ne réserve plus rien. */
export function lineFigures(
  line: BudgetLine,
  commitments: readonly Commitment[],
  expenses: readonly Expense[],
): LineFigures {
  const own = expenses.filter((item) => item.lineId === line.id && item.status !== 'rejected');
  const spent = sum(own.filter((item) => item.status === 'validated').map((item) => item.amount));
  const pending = sum(own.filter((item) => item.status === 'recorded').map((item) => item.amount));
  const committed = sum(
    commitments
      .filter((item) => item.lineId === line.id && item.status === 'open')
      .map((item) =>
        Math.max(
          0,
          item.amount -
            sum(
              own
                .filter((expense) => expense.commitmentId === item.id)
                .map((expense) => expense.amount),
            ),
        ),
      ),
  );
  const available = line.amount - committed - spent - pending;
  return {
    budget: line.amount,
    committed,
    spent,
    pending,
    available,
    rate: line.amount > 0 ? ((spent + pending) / line.amount) * 100 : null,
  };
}
/** Cumul de plusieurs lignes d'une MÊME devise. */
export function combineFigures(figures: readonly LineFigures[]): LineFigures {
  const budget = sum(figures.map((item) => item.budget));
  const spent = sum(figures.map((item) => item.spent));
  const pending = sum(figures.map((item) => item.pending));
  const committed = sum(figures.map((item) => item.committed));
  return {
    budget,
    committed,
    spent,
    pending,
    available: budget - committed - spent - pending,
    rate: budget > 0 ? ((spent + pending) / budget) * 100 : null,
  };
}
/** Montant des tranches reçues / attendues d'une convention. */
export const funderReceived = (funder: Funder): number =>
  sum(funder.tranches.filter((item) => item.receivedDate).map((item) => item.amount));
export const funderExpected = (funder: Funder): number =>
  sum(funder.tranches.map((item) => item.amount));
/** Budget des lignes affectées à un bailleur. */
export const funderAllocated = (funder: Funder, data: FinanceData): number =>
  sum(data.lines.filter((item) => item.funderId === funder.id).map((item) => item.amount));
