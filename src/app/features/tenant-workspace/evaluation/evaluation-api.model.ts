/** Évaluations de projet et recommandations (module M07). */

export type EvaluationStatus = 'PLANNED' | 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PUBLISHED';
export type EvaluationType = 'INITIALE' | 'MI_PARCOURS' | 'FINALE' | 'IMPACT';
export type Criterion =
  | 'PERTINENCE'
  | 'COHERENCE'
  | 'EFFICACITE'
  | 'EFFICIENCE'
  | 'IMPACT'
  | 'DURABILITE';
export type ResponseType =
  | 'TEXT'
  | 'YES_NO'
  | 'SCALE'
  | 'NUMBER'
  | 'DATE'
  | 'SELECT'
  | 'MULTI_SELECT';
export type Importance = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type EvaluatorRole = 'LEAD' | 'MEMBER' | 'EXPERT' | 'OBSERVER';
export type RecommendationStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'IMPLEMENTED'
  | 'VERIFIED'
  | 'CLOSED'
  | 'CANCELLED';

export const EVALUATION_STATUSES: Record<EvaluationStatus, string> = {
  PLANNED: 'Planifiée',
  DRAFT: 'En cours',
  SUBMITTED: 'Soumise',
  APPROVED: 'Approuvée',
  PUBLISHED: 'Publiée',
};

export const EVALUATION_STEPS = Object.keys(EVALUATION_STATUSES) as EvaluationStatus[];

export const EVALUATION_TYPES: Record<EvaluationType, { label: string; hint: string }> = {
  INITIALE: { label: 'Initiale', hint: 'Situation de référence, avant ou au démarrage' },
  MI_PARCOURS: { label: 'Mi-parcours', hint: 'Faire le point et réorienter si besoin' },
  FINALE: { label: 'Finale', hint: 'Bilan des résultats en fin de projet' },
  IMPACT: { label: 'Impact', hint: 'Changements durables, après le projet' },
};

/** Les six critères du CAD de l'OCDE, avec la question à laquelle chacun répond. */
export const CRITERIA: Record<Criterion, { label: string; question: string }> = {
  PERTINENCE: {
    label: 'Pertinence',
    question: 'Le projet répond-il aux besoins des bénéficiaires ?',
  },
  COHERENCE: { label: 'Cohérence', question: 'S’accorde-t-il avec les autres interventions ?' },
  EFFICACITE: { label: 'Efficacité', question: 'Les objectifs sont-ils atteints ?' },
  EFFICIENCE: { label: 'Efficience', question: 'Les ressources sont-elles bien utilisées ?' },
  IMPACT: { label: 'Impact', question: 'Quels changements, voulus ou non ?' },
  DURABILITE: { label: 'Durabilité', question: 'Les bénéfices dureront-ils ?' },
};

export const CRITERION_CODES = Object.keys(CRITERIA) as Criterion[];

/** Lecture de la note de 0 à 5. */
export const RATING_LABELS: readonly string[] = [
  'Non évalué',
  'Très insatisfaisant',
  'Insatisfaisant',
  'Moyen',
  'Satisfaisant',
  'Très satisfaisant',
];

export const RESPONSE_TYPES: Record<ResponseType, string> = {
  TEXT: 'Texte',
  YES_NO: 'Oui / Non',
  SCALE: 'Échelle 0 – 100',
  NUMBER: 'Nombre',
  DATE: 'Date',
  SELECT: 'Choix unique',
  MULTI_SELECT: 'Choix multiple',
};

export const RESPONSE_TYPE_CODES = Object.keys(RESPONSE_TYPES) as ResponseType[];

export const IMPORTANCES: Record<Importance, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyenne',
  HIGH: 'Élevée',
  CRITICAL: 'Critique',
};

export const IMPORTANCE_CODES = Object.keys(IMPORTANCES) as Importance[];

export const EVALUATOR_ROLES: Record<EvaluatorRole, string> = {
  LEAD: 'Chef de mission',
  MEMBER: 'Membre',
  EXPERT: 'Expert',
  OBSERVER: 'Observateur',
};

export const RECOMMENDATION_STATUSES: Record<RecommendationStatus, string> = {
  OPEN: 'Ouverte',
  IN_PROGRESS: 'En cours',
  IMPLEMENTED: 'Mise en œuvre',
  VERIFIED: 'Vérifiée',
  CLOSED: 'Clôturée',
  CANCELLED: 'Annulée',
};

export const RECOMMENDATION_STEPS: readonly RecommendationStatus[] = [
  'OPEN',
  'IN_PROGRESS',
  'IMPLEMENTED',
  'VERIFIED',
  'CLOSED',
];

export const HISTORY_LABELS: Record<string, string> = {
  CREATED: 'Évaluation planifiée',
  UPDATED: 'Cadrage modifié',
  STARTED: 'Réalisation démarrée',
  SUBMITTED: 'Soumise pour approbation',
  APPROVED: 'Approuvée',
  REJECTED: 'Retournée pour correction',
  PUBLISHED: 'Rapport publié',
};

export interface Evaluation {
  readonly id: string;
  readonly projectId: string;
  readonly type: EvaluationType;
  readonly title: string;
  readonly objective: string | null;
  readonly methodology: string | null;
  readonly status: EvaluationStatus;
  readonly scope: string | null;
  readonly plannedStart: string | null;
  readonly plannedEnd: string | null;
  readonly actualStart: string | null;
  readonly actualEnd: string | null;
  readonly leadEvaluatorId: string | null;
  readonly submittedAt: string | null;
  readonly submittedBy: string | null;
  readonly approvedAt: string | null;
  readonly validationComment: string | null;
  readonly rejectedAt: string | null;
  readonly rejectionReason: string | null;
  readonly publishedAt: string | null;
  readonly reportDocumentId: string | null;
  readonly versionNumber: number;
  readonly createdAt: string;
}

export interface EvaluationInput {
  readonly type: EvaluationType;
  readonly title: string;
  readonly objective: string;
  readonly methodology: string;
  readonly scope: string;
  readonly plannedStart: string;
  readonly plannedEnd: string;
  readonly leadEvaluatorId: string;
}

export interface Evaluator {
  readonly id: string;
  readonly userId: string;
  readonly role: EvaluatorRole;
}

export interface CriterionScore {
  readonly id: string;
  readonly criterion: Criterion;
  readonly analysis: string | null;
  readonly rating: string | null;
  readonly ratingValue: number | null;
  readonly weight: number | null;
  readonly verificationSource: string | null;
  readonly justification: string | null;
}

export interface CriterionInput {
  readonly criterion: Criterion;
  readonly analysis: string;
  readonly ratingValue: number | null;
  readonly weight: number | null;
  readonly verificationSource: string;
  readonly justification: string;
}

export interface EvaluationQuestion {
  readonly id: string;
  readonly questionText: string;
  readonly criterion: Criterion | null;
  readonly responseType: ResponseType;
  readonly options: readonly string[];
  readonly required: boolean;
  readonly guidance: string | null;
  readonly verificationSource: string | null;
  readonly responseText: string | null;
  readonly responseValue: number | null;
  readonly responseOptions: readonly string[];
  readonly responseJustification: string | null;
  readonly respondedBy: string | null;
  readonly respondedAt: string | null;
  readonly answered: boolean;
}

export interface QuestionInput {
  readonly questionText: string;
  readonly criterion: Criterion | '';
  readonly responseType: ResponseType;
  readonly options: readonly string[];
  readonly required: boolean;
  readonly guidance: string;
}

export interface QuestionResponse {
  readonly responseText: string | null;
  readonly responseValue: number | null;
  readonly responseOptions: readonly string[];
  readonly responseJustification: string;
}

export interface Method {
  readonly id: string;
  readonly method: string;
  readonly sampling: string | null;
  readonly description: string | null;
  readonly verificationSource: string | null;
}

export interface MethodInput {
  readonly method: string;
  readonly sampling: string;
  readonly description: string;
}

export interface Finding {
  readonly id: string;
  readonly criterion: Criterion | null;
  readonly questionId: string | null;
  readonly findingText: string;
  readonly description: string | null;
  readonly analysis: string | null;
  readonly source: string | null;
  readonly importance: Importance | null;
  readonly recommendationId: string | null;
}

export interface FindingInput {
  readonly criterion: Criterion | '';
  readonly findingText: string;
  readonly analysis: string;
  readonly source: string;
  readonly importance: Importance;
}

export interface Evidence {
  readonly id: string;
  readonly findingId: string;
  readonly documentId: string | null;
  readonly reference: string | null;
  readonly title: string | null;
  readonly note: string | null;
}

export interface Recommendation {
  readonly id: string;
  readonly evaluationId: string;
  readonly projectId: string;
  readonly criterion: Criterion | null;
  readonly findingId: string | null;
  readonly title: string;
  readonly description: string | null;
  readonly proposedAction: string | null;
  readonly priority: Importance;
  readonly ownerId: string | null;
  readonly dueDate: string | null;
  readonly status: RecommendationStatus;
  readonly progressPercent: number;
  readonly evidenceDocumentIds: readonly string[] | null;
  readonly implementationNote: string | null;
  readonly verificationComment: string | null;
  readonly closureComment: string | null;
  readonly cancelledReason: string | null;
  readonly overdue: boolean;
  readonly createdAt: string;
}

export interface RecommendationInput {
  readonly title: string;
  readonly proposedAction: string;
  readonly priority: Importance;
  readonly ownerId: string;
  readonly dueDate: string;
  readonly criterion: Criterion | '';
  readonly findingId: string;
}

export interface RecommendationUpdate {
  readonly id: string;
  readonly updateType: string;
  readonly progressComment: string | null;
  readonly progressPercent: number | null;
  readonly status: RecommendationStatus | null;
  readonly evidenceDocumentIds: readonly string[] | null;
  readonly createdBy: string | null;
  readonly createdAt: string;
}

export interface HistoryEvent {
  readonly id: string;
  readonly action: string;
  readonly comment: string | null;
  readonly actorId: string | null;
  readonly occurredAt: string;
}

export interface EvaluationReport {
  readonly weightedScore: number | null;
}

/** Une évaluation ne se modifie qu'avant sa soumission. */
export function isEditable(evaluation: Evaluation): boolean {
  return evaluation.status === 'PLANNED' || evaluation.status === 'DRAFT';
}

export function isRecommendationActive(recommendation: Recommendation): boolean {
  return recommendation.status !== 'CLOSED' && recommendation.status !== 'CANCELLED';
}

/** Lecture d'une réponse pour l'affichage. */
export function answerText(question: EvaluationQuestion): string {
  if (!question.answered) return '';
  switch (question.responseType) {
    case 'YES_NO':
      return question.responseText === 'OUI' || question.responseText === 'TRUE' ? 'Oui' : 'Non';
    case 'SCALE':
      return `${question.responseValue ?? 0} / 100`;
    case 'NUMBER':
      return String(question.responseValue ?? '');
    case 'SELECT':
    case 'MULTI_SELECT':
      return question.responseOptions.join(', ');
    case 'DATE':
      return (question.responseText ?? '').split('-').reverse().join('/');
    default:
      return question.responseText ?? '';
  }
}
