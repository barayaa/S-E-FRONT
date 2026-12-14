import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  Agreement,
  AgreementInput,
  Asset,
  AssetInput,
  CashCount,
  CashTransfer,
  DepreciationResult,
  FinancialReport,
  FiscalYear,
  FundsStatement,
  NamedItem,
  Reconciliation,
  ReconciliationLine,
  ReportLine,
  StatementLine,
  Statements,
  Tranche,
  TransferInput,
  TreasuryAccount,
  TreasuryAccountInput,
  AgreementDefaults,
  FundRequestInput,
  TrancheDossier,
} from './finance-ops-api.model';

/**
 * M11, lots 3 à 5 : trésorerie (`/finance/treasury-accounts`, `/finance/cash-transfers`),
 * conventions bailleurs (`/donor-agreements`) et clôture (`/finance/assets`,
 * `/finance/fiscal-years`, `/finance/statements`). Les montants arrivent en décimaux JSON :
 * ils sont convertis en nombres ici, une seule fois.
 */
@Injectable({ providedIn: 'root' })
export class FinanceOpsApiService {
  private readonly api = inject(ApiClient);

  // Trésorerie ------------------------------------------------------------------------------

  treasuryAccounts(): Observable<TreasuryAccount[]> {
    return this.api
      .get<TreasuryAccount[]>('/finance/treasury-accounts')
      .pipe(map((items) => items.map(toTreasury)));
  }

  createTreasuryAccount(input: TreasuryAccountInput): Observable<TreasuryAccount> {
    return this.api
      .post<TreasuryAccount>('/finance/treasury-accounts', input)
      .pipe(map(toTreasury));
  }

  /** Rattache BQ1 / 521 et CA1 / 571 à des comptes de trésorerie ; sans effet s'ils le sont. */
  initializeTreasury(): Observable<TreasuryAccount[]> {
    return this.api
      .post<TreasuryAccount[]>('/finance/treasury-accounts/initialize', {})
      .pipe(map((items) => items.map(toTreasury)));
  }

  transfers(): Observable<CashTransfer[]> {
    return this.api
      .get<CashTransfer[]>('/finance/cash-transfers')
      .pipe(map((items) => items.map(toTransfer)));
  }

  requestTransfer(input: TransferInput): Observable<CashTransfer> {
    return this.api.post<CashTransfer>('/finance/cash-transfers', input).pipe(map(toTransfer));
  }

  decideTransfer(id: string, approve: boolean, comment: string): Observable<CashTransfer> {
    return this.api
      .post<CashTransfer>(`/finance/cash-transfers/${id}/decision`, { approve, comment })
      .pipe(map(toTransfer));
  }

  cashCounts(accountId: string): Observable<CashCount[]> {
    return this.api
      .get<CashCount[]>(`/finance/treasury-accounts/${accountId}/cash-counts`)
      .pipe(map((items) => items.map(toCount)));
  }

  declareCashCount(
    accountId: string,
    countedBalance: number,
    countedAt: string,
    comment: string,
  ): Observable<CashCount> {
    return this.api
      .post<CashCount>(`/finance/treasury-accounts/${accountId}/cash-counts`, {
        countedBalance,
        countedAt,
        comment,
      })
      .pipe(map(toCount));
  }

  validateCashCount(id: string): Observable<CashCount> {
    return this.api.post<CashCount>(`/finance/cash-counts/${id}/validate`, {}).pipe(map(toCount));
  }

  reconciliationLines(accountId: string, statementDate: string): Observable<ReconciliationLine[]> {
    return this.api
      .get<ReconciliationLine[]>(`/finance/treasury-accounts/${accountId}/reconciliation-lines`, {
        statementDate,
      })
      .pipe(map((items) => items.map(toLine)));
  }

  reconciliations(accountId: string): Observable<Reconciliation[]> {
    return this.api
      .get<Reconciliation[]>(`/finance/treasury-accounts/${accountId}/reconciliations`)
      .pipe(map((items) => items.map(toReconciliation)));
  }

  prepareReconciliation(
    accountId: string,
    statementDate: string,
    statementBalance: number,
    matchedLineIds: readonly string[],
  ): Observable<Reconciliation> {
    return this.api
      .post<Reconciliation>(`/finance/treasury-accounts/${accountId}/reconciliations`, {
        statementDate,
        statementBalance,
        matchedLineIds,
      })
      .pipe(map(toReconciliation));
  }

  validateReconciliation(id: string): Observable<Reconciliation> {
    return this.api
      .post<Reconciliation>(`/finance/reconciliations/${id}/validate`, {})
      .pipe(map(toReconciliation));
  }

  // Conventions bailleurs -------------------------------------------------------------------

  donors(): Observable<NamedItem[]> {
    return this.api.all<NamedItem>('/donors');
  }

  agreements(projectId: string): Observable<Agreement[]> {
    return this.api
      .get<Agreement[]>(`/projects/${projectId}/donor-agreements`)
      .pipe(map((items) => items.map(toAgreement)));
  }

  agreementDefaults(projectId: string): Observable<AgreementDefaults> {
    return this.api.get<AgreementDefaults>(`/projects/${projectId}/donor-agreements/defaults`).pipe(
      map((item) => ({
        ...item,
        budget: apiNumber(item.budget),
        agreed: num(item.agreed),
        remaining: apiNumber(item.remaining),
      })),
    );
  }

  createAgreement(input: AgreementInput): Observable<Agreement> {
    return this.api.post<Agreement>('/donor-agreements', input).pipe(map(toAgreement));
  }

  receiveTranche(
    agreementId: string,
    trancheId: string,
    treasuryAccountId: string,
    receivedAt: string,
    receivedAmount: number | null,
  ): Observable<Agreement> {
    return this.api
      .post<Agreement>(`/donor-agreements/${agreementId}/tranches/${trancheId}/receive`, {
        treasuryAccountId,
        receivedAt,
        receivedAmount,
      })
      .pipe(map(toAgreement));
  }

  setAgreementDocuments(
    agreementId: string,
    documentIds: readonly string[],
  ): Observable<Agreement> {
    return this.api
      .put<Agreement>(`/donor-agreements/${agreementId}/documents`, { documentIds })
      .pipe(map(toAgreement));
  }

  prepareTrancheRequest(
    agreementId: string,
    trancheId: string,
    input: FundRequestInput,
  ): Observable<Agreement> {
    return this.api
      .post<Agreement>(`/donor-agreements/${agreementId}/tranches/${trancheId}/request`, input)
      .pipe(map(toAgreement));
  }

  sendTrancheRequest(
    agreementId: string,
    trancheId: string,
    sentAt: string,
  ): Observable<Agreement> {
    return this.api
      .post<Agreement>(`/donor-agreements/${agreementId}/tranches/${trancheId}/send`, { sentAt })
      .pipe(map(toAgreement));
  }

  trancheDossier(agreementId: string, trancheId: string): Observable<TrancheDossier> {
    return this.api
      .get<TrancheDossier>(`/donor-agreements/${agreementId}/tranches/${trancheId}/dossier`)
      .pipe(
        map((dossier) => ({
          ...dossier,
          agreement: toAgreement(dossier.agreement),
          tranche: toTranche(dossier.tranche),
          report: toReport(dossier.report),
          expensesTotal: num(dossier.expensesTotal),
          expenses: dossier.expenses.map((item) => ({ ...item, amount: num(item.amount) })),
          activities: dossier.activities.map((item) => ({
            ...item,
            plannedBudget: apiNumber(item.plannedBudget),
            spent: num(item.spent),
            plannedQuantity: apiNumber(item.plannedQuantity),
            achievedQuantity: num(item.achievedQuantity),
          })),
        })),
      );
  }

  fundsStatement(agreementId: string): Observable<FundsStatement> {
    return this.api
      .get<FundsStatement>(`/donor-agreements/${agreementId}/funds-statement`)
      .pipe(map(toFunds));
  }

  financialReport(agreementId: string, from: string, to: string): Observable<FinancialReport> {
    return this.api
      .get<FinancialReport>(`/donor-agreements/${agreementId}/financial-report`, { from, to })
      .pipe(map(toReport));
  }

  // Clôture ---------------------------------------------------------------------------------

  assets(): Observable<Asset[]> {
    return this.api.get<Asset[]>('/finance/assets').pipe(map((items) => items.map(toAsset)));
  }

  createAsset(input: AssetInput): Observable<Asset> {
    return this.api.post<Asset>('/finance/assets', input).pipe(map(toAsset));
  }

  depreciate(year: number): Observable<DepreciationResult> {
    return this.api
      .post<DepreciationResult>(`/finance/assets/depreciation/${year}`, {})
      .pipe(map((result) => ({ ...result, total: num(result.total) })));
  }

  fiscalYears(): Observable<FiscalYear[]> {
    return this.api.get<FiscalYear[]>('/finance/fiscal-years');
  }

  closeYear(year: number): Observable<FiscalYear> {
    return this.api.post<FiscalYear>(`/finance/fiscal-years/${year}/close`, {});
  }

  statements(year: number, currency: string): Observable<Statements> {
    return this.api.get<Statements>('/finance/statements', { year, currency }).pipe(
      map((statements) => ({
        ...statements,
        assets: statements.assets.map(toStatementLine),
        liabilities: statements.liabilities.map(toStatementLine),
        charges: statements.charges.map(toStatementLine),
        resources: statements.resources.map(toStatementLine),
        totalAssets: num(statements.totalAssets),
        totalLiabilities: num(statements.totalLiabilities),
        totalCharges: num(statements.totalCharges),
        totalResources: num(statements.totalResources),
        result: num(statements.result),
      })),
    );
  }

  /** Écritures validées de la période, en CSV « ; » (base de l'export TOM²PRO). */
  exportEntries(from: string, to: string): Observable<Blob> {
    return this.api.blob('/finance/exports/entries.csv', { from, to });
  }
}

// Conversions ------------------------------------------------------------------------------

function num(value: unknown): number {
  return apiNumber(value) ?? 0;
}

function toTreasury(item: TreasuryAccount): TreasuryAccount {
  return { ...item, balance: num(item.balance) };
}

function toTransfer(item: CashTransfer): CashTransfer {
  return { ...item, amount: num(item.amount) };
}

function toCount(item: CashCount): CashCount {
  return {
    ...item,
    theoreticalBalance: num(item.theoreticalBalance),
    countedBalance: num(item.countedBalance),
    difference: num(item.difference),
  };
}

function toLine(item: ReconciliationLine): ReconciliationLine {
  return { ...item, debit: num(item.debit), credit: num(item.credit) };
}

function toReconciliation(item: Reconciliation): Reconciliation {
  return {
    ...item,
    statementBalance: num(item.statementBalance),
    bookBalance: num(item.bookBalance),
    unmatchedBalance: num(item.unmatchedBalance),
    gap: num(item.gap),
    lines: item.lines.map(toLine),
  };
}

function toTranche(item: Tranche): Tranche {
  return {
    ...item,
    expectedAmount: num(item.expectedAmount),
    receivedAmount: apiNumber(item.receivedAmount),
  };
}

function toAgreement(item: Agreement): Agreement {
  return {
    ...item,
    amount: num(item.amount),
    received: num(item.received),
    tranches: item.tranches.map(toTranche),
  };
}

function toReport(report: FinancialReport): FinancialReport {
  return {
    ...report,
    agreement: toAgreement(report.agreement),
    lines: report.lines.map(toReportLine),
    totalBudget: num(report.totalBudget),
    totalSpentInPeriod: num(report.totalSpentInPeriod),
    totalSpentToDate: num(report.totalSpentToDate),
    funds: toFunds(report.funds),
  };
}

function toFunds(item: FundsStatement): FundsStatement {
  return {
    ...item,
    received: num(item.received),
    justifiedExpenses: num(item.justifiedExpenses),
    balance: num(item.balance),
    bank: num(item.bank),
    cash: num(item.cash),
    treasury: num(item.treasury),
  };
}

function toReportLine(item: ReportLine): ReportLine {
  return {
    ...item,
    budget: num(item.budget),
    spentInPeriod: num(item.spentInPeriod),
    spentToDate: num(item.spentToDate),
    available: num(item.available),
    rate: num(item.rate),
  };
}

function toAsset(item: Asset): Asset {
  return {
    ...item,
    acquisitionValue: num(item.acquisitionValue),
    depreciated: num(item.depreciated),
    netValue: num(item.netValue),
  };
}

function toStatementLine(item: StatementLine): StatementLine {
  return { ...item, amount: num(item.amount) };
}
