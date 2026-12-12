/**
 * Comptabilité M11, lot 1 (backend `com.ong.se.finance`, `/api/v1/finance`).
 * Les montants arrivent en nombres décimaux ; les dates au format ISO `yyyy-MM-dd`.
 */

export type AccountKind = 'BALANCE_SHEET' | 'EXPENSE' | 'INCOME' | 'SPECIAL';

export const ACCOUNT_CLASSES: Readonly<Record<number, string>> = {
  1: 'Ressources durables',
  2: 'Immobilisations',
  3: 'Stocks',
  4: 'Tiers',
  5: 'Trésorerie',
  6: 'Charges',
  7: 'Ressources et produits',
  8: 'Autres charges et produits',
  9: 'Engagements et analytique',
};

export interface Account {
  readonly id: string;
  readonly number: string;
  readonly label: string;
  readonly accountClass: number;
  readonly parentNumber: string | null;
  readonly kind: AccountKind;
  readonly reference: boolean;
  readonly active: boolean;
}

export type JournalType = 'PURCHASES' | 'BANK' | 'CASH' | 'MISC';

export const JOURNAL_TYPES: Readonly<Record<JournalType, string>> = {
  PURCHASES: 'Achats',
  BANK: 'Banque',
  CASH: 'Caisse',
  MISC: 'Opérations diverses',
};

export interface Journal {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly type: JournalType;
  readonly nextNumber: number;
  readonly active: boolean;
}

export interface FiscalPeriod {
  readonly id: string;
  readonly year: number;
  readonly month: number;
  readonly status: 'OPEN' | 'CLOSED';
  readonly closedAt: string | null;
  readonly closedBy: string | null;
}

export type EntryStatus = 'DRAFT' | 'POSTED';
export type EntryAction = 'POST' | 'UPDATE' | 'DELETE' | 'REVERSE';

export interface EntryLine {
  readonly lineNo: number;
  readonly accountId: string;
  readonly accountNumber: string;
  readonly accountLabel: string;
  readonly debit: number;
  readonly credit: number;
  readonly label: string | null;
  readonly projectId: string | null;
}

export interface Entry {
  readonly id: string;
  readonly journalId: string;
  readonly journalCode: string;
  /** Attribué à la validation seulement. */
  readonly number: string | null;
  readonly entryDate: string;
  readonly label: string;
  readonly currency: string;
  readonly sourceType: string;
  readonly status: EntryStatus;
  readonly reversalOf: string | null;
  readonly reversedBy: string | null;
  readonly totalDebit: number;
  readonly totalCredit: number;
  readonly createdBy: string | null;
  readonly createdAt: string;
  readonly postedBy: string | null;
  readonly postedAt: string | null;
  readonly lines: readonly EntryLine[];
  /** Actions permises à l'utilisateur courant, calculées par le serveur. */
  readonly availableActions: readonly EntryAction[];
}

export interface EntryLineInput {
  readonly accountId: string;
  readonly debit: number | null;
  readonly credit: number | null;
  readonly label: string;
  readonly projectId: string | null;
}

export interface EntryInput {
  readonly journalId: string;
  readonly entryDate: string;
  readonly label: string;
  readonly currency: string;
  readonly lines: readonly EntryLineInput[];
}

export interface EntryFilter {
  readonly journalId?: string;
  readonly from?: string;
  readonly to?: string;
  readonly status?: EntryStatus | '';
  readonly projectId?: string;
  readonly page?: number;
  readonly size?: number;
}

export interface LedgerMovement {
  readonly entryId: string;
  readonly entryNumber: string;
  readonly entryDate: string;
  readonly journalCode: string;
  readonly label: string;
  readonly debit: number;
  readonly credit: number;
  readonly balance: number;
}

export interface LedgerAccount {
  readonly accountNumber: string;
  readonly accountLabel: string;
  readonly currency: string;
  readonly openingBalance: number;
  readonly totalDebit: number;
  readonly totalCredit: number;
  readonly closingBalance: number;
  readonly movements: readonly LedgerMovement[];
}

export interface TrialBalanceRow {
  readonly accountNumber: string;
  readonly accountLabel: string;
  readonly accountClass: number;
  readonly currency: string;
  readonly openingDebit: number;
  readonly openingCredit: number;
  readonly periodDebit: number;
  readonly periodCredit: number;
  readonly closingDebit: number;
  readonly closingCredit: number;
}

/** Totaux d'une devise : deux devises ne sont jamais additionnées. */
export type TrialBalanceTotal = Omit<
  TrialBalanceRow,
  'accountNumber' | 'accountLabel' | 'accountClass'
>;

export interface TrialBalance {
  readonly from: string;
  readonly to: string;
  readonly rows: readonly TrialBalanceRow[];
  readonly totals: readonly TrialBalanceTotal[];
}

export const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];
