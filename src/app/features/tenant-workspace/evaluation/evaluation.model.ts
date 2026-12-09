export const EVALUATION_TYPES = {
  initial: 'Initiale',
  intermediate: 'Intermédiaire',
  final: 'Finale',
} as const;
export type EvaluationType = keyof typeof EVALUATION_TYPES;
export const EVALUATION_STATUSES = {
  planned: 'Planifiée',
  in_progress: 'En cours',
  report_delivered: 'Rapport remis',
  closed: 'Clôturée',
} as const;
export type EvaluationStatus = keyof typeof EVALUATION_STATUSES;
export const EVALUATION_TRANSITIONS: Readonly<
  Record<EvaluationStatus, readonly EvaluationStatus[]>
> = {
  planned: ['in_progress'],
  in_progress: ['report_delivered'],
  report_delivered: ['in_progress', 'closed'],
  closed: [],
};
export const CRITERIA = {
  relevance: 'Pertinence',
  effectiveness: 'Efficacité',
  efficiency: 'Efficience',
  sustainability: 'Durabilité',
  impact: 'Impact',
} as const;
export type Criterion = keyof typeof CRITERIA;
export const PRIORITIES = { high: 'Haute', medium: 'Moyenne', low: 'Basse' } as const;
export type Priority = keyof typeof PRIORITIES;
export const RECOMMENDATION_STATUSES = {
  todo: 'À faire',
  in_progress: 'En cours',
  implemented: 'Mise en œuvre',
  abandoned: 'Abandonnée',
} as const;
export type RecommendationStatus = keyof typeof RECOMMENDATION_STATUSES;
export interface EvaluationPlan {
  readonly title: string;
  readonly type: EvaluationType;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly evaluatorId: string;
  readonly questions: readonly string[];
  readonly methodology: string;
}
export interface EvaluationAssessment {
  readonly findings: Readonly<Record<Criterion, string>>;
  readonly conclusions: string;
}
export interface Recommendation {
  readonly id: string;
  readonly text: string;
  readonly priority: Priority;
  readonly responsibleId: string;
  readonly dueDate: string;
  readonly status: RecommendationStatus;
  readonly comment: string;
}
export interface EvaluationEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}
export interface ProjectEvaluation extends EvaluationPlan, EvaluationAssessment {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly status: EvaluationStatus;
  readonly recommendations: readonly Recommendation[];
  readonly revision: number;
  readonly history: readonly EvaluationEvent[];
}
export function validEvaluationDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export function isRecommendationLate(
  item: Recommendation,
  today = new Date().toISOString().slice(0, 10),
): boolean {
  return (
    (item.status === 'todo' || item.status === 'in_progress') &&
    !!item.dueDate &&
    item.dueDate < today
  );
}
