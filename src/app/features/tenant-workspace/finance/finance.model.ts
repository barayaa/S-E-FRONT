/**
 * Gestion budgétaire et financière d'un projet (niveau gestion, pas comptabilité générale).
 * Chaîne : convention de financement > ligne budgétaire > engagement > dépense (pièce).
 * Les montants sont groupés par devise et ne sont jamais additionnés entre devises.
 */
export const BUDGET_CATEGORIES = {
  personnel: 'Personnel',
  equipment: 'Équipements et fournitures',
  training: 'Formation et ateliers',
  services: 'Prestations et sous-traitance',
  travel: 'Déplacements',
  operations: 'Fonctionnement',
  indirect: 'Frais indirects',
  other: 'Autres',
} as const;
export type BudgetCategory = keyof typeof BUDGET_CATEGORIES;
export const COMMITMENT_STATUSES = {
  open: 'Ouvert',
  settled: 'Soldé',
  cancelled: 'Annulé',
} as const;
export type CommitmentStatus = keyof typeof COMMITMENT_STATUSES;
export const EXPENSE_STATUSES = {
  recorded: 'À valider',
  validated: 'Validée',
  rejected: 'Rejetée',
} as const;
export type ExpenseStatus = keyof typeof EXPENSE_STATUSES;

export interface FinanceEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}

/** Décaissement attendu ou reçu d'un bailleur (tranche). */
export interface FunderTranche {
  readonly id: string;
  readonly label: string;
  readonly expectedDate: string;
  readonly amount: number;
  /** Date de réception ; vide tant que la tranche n'est pas reçue. */ readonly receivedDate: string;
}
/** Convention de financement avec un bailleur (référentiel « Sources de financement » du tenant). */
export interface FunderInput {
  readonly referenceId: string;
  readonly agreementRef: string;
  readonly amount: number;
  readonly currency: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly tranches: readonly FunderTranche[];
}
export interface Funder extends FunderInput {
  readonly id: string;
  readonly revision: number;
  readonly history: readonly FinanceEvent[];
}

/** Ligne budgétaire approuvée, rattachée à un élément de la structure du projet. */
export interface BudgetLineInput {
  readonly code: string;
  readonly label: string;
  readonly category: BudgetCategory;
  readonly structureId: string;
  /** Funder.id ; vide si financée sur fonds propres ou non affectée. */ readonly funderId: string;
  readonly currency: string;
  readonly amount: number;
}
export interface BudgetLine extends BudgetLineInput {
  readonly id: string;
  readonly revision: number;
  readonly history: readonly FinanceEvent[];
}

/** Engagement : bon de commande, contrat ou marché qui réserve une partie d'une ligne. */
export interface CommitmentInput {
  readonly reference: string;
  readonly supplier: string;
  readonly description: string;
  readonly lineId: string;
  readonly activityId: string;
  readonly amount: number;
  readonly date: string;
}
export interface Commitment extends CommitmentInput {
  readonly id: string;
  readonly status: CommitmentStatus;
  readonly revision: number;
  readonly history: readonly FinanceEvent[];
}

/** Dépense (décaissement) justifiée par une pièce. Seules les dépenses validées sont officielles. */
export interface ExpenseInput {
  readonly reference: string;
  readonly date: string;
  readonly payee: string;
  readonly description: string;
  readonly lineId: string;
  readonly activityId: string;
  readonly commitmentId: string;
  readonly amount: number;
  readonly evidenceUrl: string;
  /** Obligatoire quand la dépense dépasse le disponible de sa ligne. */ readonly overrunReason: string;
}
export interface Expense extends ExpenseInput {
  readonly id: string;
  readonly currency: string;
  readonly status: ExpenseStatus;
  readonly decidedBy: string;
  readonly decidedOn: string;
  readonly decisionComment: string;
  readonly revision: number;
  readonly history: readonly FinanceEvent[];
}

export interface FinanceData {
  readonly funders: readonly Funder[];
  readonly lines: readonly BudgetLine[];
  readonly commitments: readonly Commitment[];
  readonly expenses: readonly Expense[];
}

export interface LineFigures {
  /** Budget approuvé de la ligne. */ readonly budget: number;
  /** Reste à liquider sur les engagements ouverts (montant engagé moins dépenses déjà imputées). */ readonly committed: number;
  /** Dépenses validées. */ readonly spent: number;
  /** Dépenses saisies, en attente de validation. */ readonly pending: number;
  /** budget moins engagé restant, validé et en attente ; peut être négatif. */ readonly available: number;
  /** (validé + en attente) / budget en pourcentage ; null si budget nul. */ readonly rate:
    | number
    | null;
}
