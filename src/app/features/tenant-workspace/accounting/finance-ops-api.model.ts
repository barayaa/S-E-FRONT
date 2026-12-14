/** Modèles M11, lots 3 à 5 : trésorerie, conventions bailleurs, clôture. */

// Trésorerie ---------------------------------------------------------------------------------

export type TreasuryType = 'BANK' | 'CASH';

export interface TreasuryAccount {
  readonly id: string;
  readonly type: TreasuryType;
  readonly label: string;
  readonly accountNumber: string;
  readonly journalCode: string;
  readonly projectId: string | null;
  readonly currency: string;
  readonly bankName: string | null;
  readonly ibanMasked: string | null;
  readonly active: boolean;
  readonly balance: number;
}

export interface TreasuryAccountInput {
  readonly type: TreasuryType;
  readonly label: string;
  readonly currency: string;
  readonly projectId: string | null;
  readonly bankName: string | null;
  readonly iban: string | null;
}

export type DecisionStatus = 'PENDING' | 'VALIDATED' | 'REJECTED';

export interface CashTransfer {
  readonly id: string;
  readonly fromAccountId: string;
  readonly fromLabel: string;
  readonly toAccountId: string;
  readonly toLabel: string;
  readonly amount: number;
  readonly currency: string;
  readonly transferDate: string;
  readonly label: string | null;
  readonly status: DecisionStatus;
  readonly decidedAt: string | null;
  readonly decisionComment: string | null;
  readonly availableActions: readonly string[];
}

export interface TransferInput {
  readonly fromAccountId: string;
  readonly toAccountId: string;
  readonly amount: number;
  readonly transferDate: string;
  readonly label: string;
}

export interface CashCount {
  readonly id: string;
  readonly countedAt: string;
  readonly theoreticalBalance: number;
  readonly countedBalance: number;
  readonly difference: number;
  readonly comment: string | null;
  readonly status: 'DRAFT' | 'VALIDATED';
  readonly closedAt: string | null;
  readonly availableActions: readonly string[];
}

export interface ReconciliationLine {
  readonly lineId: string;
  readonly entryNumber: string;
  readonly entryDate: string;
  readonly label: string;
  readonly debit: number;
  readonly credit: number;
  readonly matched: boolean;
}

export interface Reconciliation {
  readonly id: string;
  readonly statementDate: string;
  readonly statementBalance: number;
  readonly bookBalance: number;
  readonly unmatchedBalance: number;
  readonly gap: number;
  readonly status: 'DRAFT' | 'VALIDATED';
  readonly validatedAt: string | null;
  readonly lines: readonly ReconciliationLine[];
  readonly availableActions: readonly string[];
}

// Conventions bailleurs ----------------------------------------------------------------------

export interface Tranche {
  readonly id: string;
  readonly label: string;
  readonly expectedAmount: number;
  readonly expectedDate: string;
  readonly receivedAmount: number | null;
  readonly receivedAt: string | null;
  readonly late: boolean;
  /** Demande de la tranche : null (aucune), PREPARED (dossier monté), SENT (envoyée). */
  readonly requestStatus: 'PREPARED' | 'SENT' | null;
  readonly requestFrom: string | null;
  readonly requestTo: string | null;
  readonly requestNote: string | null;
  readonly requestDocumentIds: readonly string[];
  readonly requestedAt: string | null;
  readonly requestedBy: string | null;
  readonly sentAt: string | null;
  readonly sentBy: string | null;
}

export interface Agreement {
  readonly id: string;
  readonly projectId: string;
  readonly donorId: string;
  readonly donorName: string;
  readonly reference: string;
  readonly amount: number;
  readonly currency: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly eligibilityRules: string | null;
  readonly received: number;
  readonly tranches: readonly Tranche[];
  /** Convention signée, budget annexé, avenants. */
  readonly documentIds: readonly string[];
}

export interface AgreementInput {
  readonly projectId: string;
  readonly donorId: string;
  readonly reference: string;
  readonly amount: number;
  readonly currency: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly eligibilityRules: string;
  readonly tranches: readonly {
    readonly label: string;
    readonly expectedAmount: number;
    readonly expectedDate: string;
  }[];
  readonly documentIds: readonly string[];
}

/** Saisie d'une convention : plafond du projet et valeurs proposées. */
export interface AgreementDefaults {
  readonly projectId: string;
  readonly currency: string;
  /** Budget du projet : plafond de ses conventions (null si non renseigné). */
  readonly budget: number | null;
  readonly agreed: number;
  readonly remaining: number | null;
  readonly projectStart: string | null;
  readonly projectEnd: string | null;
  readonly existingAgreements: number;
  readonly donorId: string | null;
  readonly reference: string;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly eligibilityRules: string | null;
}

export interface FundRequestInput {
  readonly from: string;
  readonly to: string;
  readonly note: string;
  readonly documentIds: readonly string[];
}

export interface DossierExpense {
  readonly id: string;
  readonly reference: string;
  readonly object: string;
  readonly activityCode: string | null;
  readonly activityName: string | null;
  readonly budgetLineCode: string | null;
  readonly accountNumber: string | null;
  readonly supplierName: string | null;
  readonly invoiceNumber: string | null;
  readonly paidAt: string;
  readonly amount: number;
  readonly documentIds: readonly string[];
}

export interface DossierActivity {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: string;
  readonly plannedBudget: number | null;
  readonly spent: number;
  readonly plannedQuantity: number | null;
  readonly achievedQuantity: number;
  readonly unit: string | null;
}

/** Dossier d'une demande de tranche : rapport, dépenses et pièces, activités. */
export interface TrancheDossier {
  readonly agreement: Agreement;
  readonly tranche: Tranche;
  readonly report: FinancialReport;
  readonly expenses: readonly DossierExpense[];
  readonly expensesTotal: number;
  readonly activities: readonly DossierActivity[];
}

export interface FundsStatement {
  readonly currency: string;
  readonly asOf: string;
  readonly received: number;
  readonly justifiedExpenses: number;
  readonly balance: number;
  readonly bank: number;
  readonly cash: number;
  readonly treasury: number;
  readonly consistent: boolean;
}

export interface ReportLine {
  readonly code: string;
  readonly label: string;
  readonly budget: number;
  readonly spentInPeriod: number;
  readonly spentToDate: number;
  readonly available: number;
  readonly rate: number;
}

export interface FinancialReport {
  readonly agreement: Agreement;
  readonly from: string;
  readonly to: string;
  readonly lines: readonly ReportLine[];
  readonly totalBudget: number;
  readonly totalSpentInPeriod: number;
  readonly totalSpentToDate: number;
  readonly funds: FundsStatement;
}

export interface NamedItem {
  readonly id: string;
  readonly name: string;
}

// Clôture ------------------------------------------------------------------------------------

export interface Asset {
  readonly id: string;
  readonly projectId: string | null;
  readonly label: string;
  readonly accountNumber: string;
  readonly depreciationAccountNumber: string;
  readonly acquisitionDate: string;
  readonly acquisitionValue: number;
  readonly currency: string;
  readonly usefulLifeMonths: number;
  readonly depreciated: number;
  readonly netValue: number;
}

export interface AssetInput {
  readonly projectId: string | null;
  readonly label: string;
  readonly accountNumber: string;
  readonly acquisitionDate: string;
  readonly acquisitionValue: number;
  readonly currency: string;
  readonly usefulLifeMonths: number;
}

export interface DepreciationResult {
  readonly year: number;
  readonly assets: number;
  readonly total: number;
}

export interface StatementLine {
  readonly code: string;
  readonly label: string;
  readonly amount: number;
}

export interface Statements {
  readonly year: number;
  readonly currency: string;
  readonly assets: readonly StatementLine[];
  readonly liabilities: readonly StatementLine[];
  readonly totalAssets: number;
  readonly totalLiabilities: number;
  readonly charges: readonly StatementLine[];
  readonly resources: readonly StatementLine[];
  readonly totalCharges: number;
  readonly totalResources: number;
  readonly result: number;
  readonly closed: boolean;
}

export interface FiscalYear {
  readonly year: number;
  readonly status: string;
  readonly closedAt: string;
}
