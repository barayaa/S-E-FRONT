/**
 * Chaîne de la dépense M11, lot 2 (`/api/v1/expenses`, `/api/v1/finance/settings|suppliers`).
 * Le serveur calcule `availableActions` : le front n'affiche que ces boutons et ne recalcule
 * aucune règle.
 */

export type ExpenseKind = 'PURCHASE_ORDER' | 'PETTY' | 'ADVANCE';

export const EXPENSE_KINDS: Readonly<Record<ExpenseKind, string>> = {
  PURCHASE_ORDER: 'Achat avec bon de commande',
  PETTY: 'Petite dépense',
  ADVANCE: 'Avance au personnel',
};

export type ExpenseStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'IMPUTED'
  | 'CHECKED'
  | 'COMMITTED'
  | 'ENDORSED'
  | 'VALIDATED'
  | 'DELIVERED'
  | 'LIQUIDATED'
  | 'PAYMENT_ORDERED'
  | 'PAID'
  | 'DISBURSED'
  | 'JUSTIFIED'
  | 'CHECKED_JUSTIFICATION'
  | 'CLOSED'
  | 'SETTLED'
  | 'CANCELLED';

export const EXPENSE_STATUSES: Readonly<Record<ExpenseStatus, string>> = {
  DRAFT: 'Brouillon',
  SUBMITTED: 'Soumise',
  IMPUTED: 'Imputée',
  CHECKED: 'Contrôlée',
  COMMITTED: 'Engagée (bon signé)',
  ENDORSED: 'Visée',
  VALIDATED: 'Approuvée',
  DELIVERED: 'Service fait',
  LIQUIDATED: 'Facturée',
  PAYMENT_ORDERED: 'Paiement ordonné',
  PAID: 'Payée',
  DISBURSED: 'Décaissée',
  JUSTIFIED: 'Pièces déposées',
  CHECKED_JUSTIFICATION: 'Pièces contrôlées',
  CLOSED: 'Close',
  SETTLED: 'Soldée',
  CANCELLED: 'Annulée',
};

/** États des circuits actuels, pour les filtres (les autres ne restent que dans l'historique). */
export const CURRENT_STATUSES: readonly ExpenseStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'VALIDATED',
  'PAID',
  'DISBURSED',
  'JUSTIFIED',
  'CLOSED',
  'SETTLED',
  'CANCELLED',
];

/**
 * Étapes des trois circuits, dans l'ordre, pour la frise de la fiche. Achat et petite
 * dépense : demande, approbation, paiement ; l'avance ajoute la justification.
 */
export const EXPENSE_STEPS: Readonly<Record<ExpenseKind, readonly ExpenseStatus[]>> = {
  PURCHASE_ORDER: ['DRAFT', 'SUBMITTED', 'VALIDATED', 'PAID'],
  PETTY: ['DRAFT', 'SUBMITTED', 'VALIDATED', 'CLOSED'],
  ADVANCE: ['DRAFT', 'SUBMITTED', 'VALIDATED', 'DISBURSED', 'JUSTIFIED', 'SETTLED'],
};

/** Actions renvoyées par le serveur, avec leur libellé de bouton. */
export type ExpenseAction =
  | 'update'
  | 'submit'
  | 'cancel'
  | 'validate'
  | 'pay'
  | 'disburse'
  | 'justify'
  | 'check-justification'
  | 'settle'
  | 'reject';

export const ACTION_LABELS: Readonly<Record<ExpenseAction, string>> = {
  update: 'Modifier la demande',
  submit: 'Soumettre',
  cancel: 'Annuler la demande',
  validate: 'Approuver',
  pay: 'Payer',
  disburse: 'Payer',
  justify: 'Déposer les pièces',
  'check-justification': 'Contrôler les pièces',
  settle: 'Solder l’avance',
  reject: 'Rejeter',
};

/** Libellé des événements de la trace (l'action, plus parlante que l'état d'arrivée). */
export const EVENT_LABELS: Readonly<Record<string, string>> = {
  CREATED: 'Demande créée',
  UPDATED: 'Demande modifiée',
  SUBMITTED: 'Soumise',
  CANCELLED: 'Annulée',
  VALIDATED: 'Approuvée',
  PAID: 'Payée',
  DISBURSED: 'Avance décaissée',
  JUSTIFIED: 'Pièces déposées',
  JUSTIFICATION_CHECKED: 'Pièces contrôlées',
  JUSTIFICATION_REJECTED: 'Pièces à reprendre',
  SETTLED: 'Avance soldée',
  REJECTED: 'Rejetée',
  IMPUTED: 'Imputée',
  CHECKED: 'Contrôlée',
  PURCHASE_ORDER_PREPARED: 'Bon de commande préparé',
  PURCHASE_ORDER_SIGNED: 'Bon de commande signé',
  ENDORSED: 'Visée',
  DELIVERED: 'Service fait',
  LIQUIDATED: 'Facturée',
  PAYMENT_ORDERED: 'Paiement ordonné',
};

export interface PurchaseOrder {
  readonly id: string;
  readonly number: string;
  readonly supplierName: string;
  readonly amount: number;
  readonly currency: string;
  readonly linesJson: string;
  readonly signedAt: string | null;
}

export interface Expense {
  readonly id: string;
  readonly reference: string;
  readonly kind: ExpenseKind;
  readonly projectId: string;
  readonly budgetLineId: string;
  readonly budgetLineCode: string | null;
  readonly object: string;
  readonly justification: string | null;
  readonly estimatedAmount: number;
  readonly amount: number | null;
  readonly currency: string;
  readonly status: ExpenseStatus;
  readonly requestedBy: string;
  readonly supplierId: string | null;
  readonly activityId: string | null;
  readonly supplierName: string | null;
  readonly accountNumber: string | null;
  readonly quoteDocumentIds: readonly string[];
  readonly splitWarning: boolean;
  readonly dueJustificationAt: string | null;
  readonly overdue: boolean;
  readonly validatedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly purchaseOrder: PurchaseOrder | null;
  readonly delivery: {
    readonly receivedAt: string;
    readonly note: string | null;
    readonly documentIds: readonly string[];
  } | null;
  readonly invoice: {
    readonly number: string;
    readonly invoiceDate: string;
    readonly amount: number;
    readonly gapPercent: number;
    readonly documentId?: string | null;
  } | null;
  readonly payment: {
    readonly method: string;
    readonly journalCode: string;
    readonly amount: number;
    readonly paidAt: string;
    readonly proofDocumentId?: string | null;
  } | null;
  readonly justificationRecord: {
    readonly linesJson: string;
    readonly returnedAmount: number;
  } | null;
  /** Disponible actuel de la ligne (fiche seulement). */
  readonly available: number | null;
  readonly availableActions: readonly ExpenseAction[];
  /** Noms envoyés par le serveur avec le détail (le comptable ne lit pas l'annuaire). */
  readonly requestedByName?: string | null;
  readonly validatedByName?: string | null;
}

export interface ExpenseEvent {
  readonly action: string;
  readonly fromStatus: string | null;
  readonly toStatus: string | null;
  readonly actorId: string | null;
  readonly comment: string | null;
  readonly occurredAt: string;
  readonly actorName?: string | null;
}

export interface ExpenseInput {
  readonly kind?: ExpenseKind;
  readonly projectId?: string;
  readonly budgetLineId: string;
  readonly object: string;
  readonly justification: string;
  readonly estimatedAmount: number;
  readonly quoteDocumentIds: readonly string[];
  readonly supplierId?: string | null;
  readonly activityId?: string | null;
}

/** Exécution d'une ligne budgétaire, dans sa devise. */
export interface BudgetLineExecution {
  readonly budgetLineId: string;
  readonly code: string;
  readonly label: string;
  readonly currency: string;
  readonly budget: number;
  readonly committed: number;
  readonly paid: number;
  readonly pending: number;
  readonly available: number;
  readonly rate: number;
}

export interface FinanceSettings {
  readonly pettyExpenseCeiling: number;
  readonly quotesRequiredAbove: number;
  readonly quotesRequiredCount: number;
  readonly invoiceGapTolerancePercent: number;
  readonly pettyJustificationDays: number;
  readonly advanceJustificationDays: number;
  readonly cpEndorsementRequired: boolean;
}

export interface Supplier {
  readonly id: string;
  readonly name: string;
  readonly taxId: string | null;
  readonly phone: string | null;
  readonly address: string | null;
  readonly active: boolean;
}

/** Ton du badge d'état : terminé, en cours, ou neutre (brouillon, annulé). */
export function expenseTone(status: ExpenseStatus): 'success' | 'info' | 'neutral' {
  if (status === 'PAID' || status === 'CLOSED' || status === 'SETTLED') return 'success';
  if (status === 'DRAFT' || status === 'CANCELLED') return 'neutral';
  return 'info';
}

export const PAYMENT_METHODS: Readonly<Record<string, string>> = {
  TRANSFER: 'Virement',
  CHEQUE: 'Chèque',
  CASH: 'Espèces',
};
