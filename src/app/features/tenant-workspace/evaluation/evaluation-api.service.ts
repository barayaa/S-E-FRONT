import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  CriterionInput,
  CriterionScore,
  Evaluation,
  EvaluationInput,
  EvaluationQuestion,
  EvaluationReport,
  Evaluator,
  EvaluatorRole,
  Evidence,
  Finding,
  FindingInput,
  HistoryEvent,
  Method,
  MethodInput,
  QuestionInput,
  QuestionResponse,
  Recommendation,
  RecommendationInput,
  RecommendationStatus,
  RecommendationUpdate,
} from './evaluation-api.model';

/** Évaluations, leur contenu et les recommandations qui en découlent (module M07). */
@Injectable({ providedIn: 'root' })
export class EvaluationApiService {
  private readonly api = inject(ApiClient);

  // Évaluations -------------------------------------------------------------------------------

  list(projectId: string): Observable<Evaluation[]> {
    return this.api.all<Evaluation>('/evaluations', { projectId });
  }

  get(id: string): Observable<Evaluation> {
    return this.api.get<Evaluation>(`/evaluations/${id}`);
  }

  create(projectId: string, input: EvaluationInput): Observable<Evaluation> {
    return this.api.post<Evaluation>('/evaluations', { projectId, ...toEvaluationBody(input) });
  }

  update(id: string, input: EvaluationInput): Observable<Evaluation> {
    return this.api.patch<Evaluation>(`/evaluations/${id}`, toEvaluationBody(input));
  }

  start(id: string): Observable<Evaluation> {
    return this.workflow(id, 'start');
  }

  submit(id: string): Observable<Evaluation> {
    return this.workflow(id, 'submit');
  }

  approve(id: string, comment: string): Observable<Evaluation> {
    return this.workflow(id, 'approve', { comment });
  }

  /** Retour à l'équipe d'évaluation, motif obligatoire. */
  reject(id: string, reason: string): Observable<Evaluation> {
    return this.workflow(id, 'reject', { reason });
  }

  publish(id: string, comment: string): Observable<Evaluation> {
    return this.workflow(id, 'publish', { comment });
  }

  history(id: string): Observable<HistoryEvent[]> {
    return this.api
      .get<HistoryEvent[]>(`/evaluations/${id}/history`)
      .pipe(map((items) => [...items].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))));
  }

  /** Le rapport donne la note globale pondérée, calculée par le serveur. */
  report(id: string): Observable<EvaluationReport> {
    return this.api
      .get<{ weightedScore: unknown }>(`/evaluations/${id}/report`)
      .pipe(map((report) => ({ weightedScore: apiNumber(report.weightedScore) })));
  }

  export(id: string, format: 'pdf' | 'csv'): Observable<Blob> {
    return this.api.blob(`/evaluations/${id}/export`, { format });
  }

  // Équipe ----------------------------------------------------------------------------------

  evaluators(id: string): Observable<Evaluator[]> {
    return this.api.get<Evaluator[]>(`/evaluations/${id}/evaluators`);
  }

  addEvaluator(id: string, userId: string, role: EvaluatorRole): Observable<Evaluator> {
    return this.api.post<Evaluator>(`/evaluations/${id}/evaluators`, { userId, role });
  }

  removeEvaluator(id: string, evaluatorId: string): Observable<unknown> {
    return this.api.delete(`/evaluations/${id}/evaluators/${evaluatorId}`);
  }

  // Critères ----------------------------------------------------------------------------------

  criteria(id: string): Observable<CriterionScore[]> {
    return this.api.get<CriterionScore[]>(`/evaluations/${id}/criteria`).pipe(
      map((items) =>
        items.map((item) => ({
          ...item,
          ratingValue: apiNumber(item.ratingValue),
          weight: apiNumber(item.weight),
        })),
      ),
    );
  }

  /** Crée le critère s'il n'existe pas encore, sinon le met à jour. */
  saveCriterion(evaluationId: string, existingId: string | null, input: CriterionInput) {
    const body = {
      criterion: input.criterion,
      analysis: input.analysis.trim() || null,
      ratingValue: input.ratingValue,
      weight: input.weight,
      verificationSource: input.verificationSource.trim() || null,
      justification: input.justification.trim() || null,
    };
    return existingId
      ? this.api.patch<CriterionScore>(`/evaluation-criteria/${existingId}`, body)
      : this.api.post<CriterionScore>(`/evaluations/${evaluationId}/criteria`, body);
  }

  // Questions -------------------------------------------------------------------------------

  questions(id: string): Observable<EvaluationQuestion[]> {
    return this.api.get<EvaluationQuestion[]>(`/evaluations/${id}/questions`).pipe(
      map((items) =>
        items.map((item) => ({
          ...item,
          options: item.options ?? [],
          responseOptions: item.responseOptions ?? [],
          responseValue: apiNumber(item.responseValue),
        })),
      ),
    );
  }

  addQuestion(id: string, input: QuestionInput): Observable<EvaluationQuestion> {
    return this.api.post<EvaluationQuestion>(`/evaluations/${id}/questions`, toQuestionBody(input));
  }

  deleteQuestion(questionId: string): Observable<unknown> {
    return this.api.delete(`/evaluation-questions/${questionId}`);
  }

  respond(questionId: string, response: QuestionResponse): Observable<EvaluationQuestion> {
    return this.api.post<EvaluationQuestion>(`/evaluation-questions/${questionId}/response`, {
      ...response,
      responseJustification: response.responseJustification.trim() || null,
    });
  }

  // Méthodes ----------------------------------------------------------------------------------

  methods(id: string): Observable<Method[]> {
    return this.api.get<Method[]>(`/evaluations/${id}/methods`);
  }

  addMethod(id: string, input: MethodInput): Observable<Method> {
    return this.api.post<Method>(`/evaluations/${id}/methods`, {
      method: input.method.trim(),
      sampling: input.sampling.trim() || null,
      description: input.description.trim() || null,
    });
  }

  deleteMethod(methodId: string): Observable<unknown> {
    return this.api.delete(`/evaluation-methods/${methodId}`);
  }

  // Constats --------------------------------------------------------------------------------

  findings(id: string): Observable<Finding[]> {
    return this.api.get<Finding[]>(`/evaluations/${id}/findings`);
  }

  addFinding(id: string, input: FindingInput): Observable<Finding> {
    return this.api.post<Finding>(`/evaluations/${id}/findings`, {
      criterion: input.criterion || null,
      findingText: input.findingText.trim(),
      analysis: input.analysis.trim() || null,
      source: input.source.trim() || null,
      importance: input.importance,
    });
  }

  deleteFinding(findingId: string): Observable<unknown> {
    return this.api.delete(`/evaluation-findings/${findingId}`);
  }

  evidence(findingId: string): Observable<Evidence[]> {
    return this.api.get<Evidence[]>(`/findings/${findingId}/evidence`);
  }

  /** Une preuve est un document de la bibliothèque, ou une simple référence citée. */
  addEvidence(findingId: string, documentId: string | null, reference: string, title: string) {
    return this.api.post<Evidence>(`/findings/${findingId}/evidence`, {
      documentId,
      reference: reference.trim() || null,
      title: title.trim() || null,
    });
  }

  deleteEvidence(evidenceId: string): Observable<unknown> {
    return this.api.delete(`/evaluation-evidence/${evidenceId}`);
  }

  // Recommandations ---------------------------------------------------------------------------

  recommendations(projectId: string): Observable<Recommendation[]> {
    return this.api.get<Recommendation[]>('/recommendations', { projectId });
  }

  recommendationsOf(evaluationId: string): Observable<Recommendation[]> {
    return this.api.get<Recommendation[]>(`/evaluations/${evaluationId}/recommendations`);
  }

  createRecommendation(
    evaluationId: string,
    input: RecommendationInput,
    evidence: readonly string[],
  ) {
    return this.api.post<Recommendation>(`/evaluations/${evaluationId}/recommendations`, {
      title: input.title.trim(),
      proposedAction: input.proposedAction.trim() || null,
      priority: input.priority,
      ownerId: input.ownerId || null,
      dueDate: input.dueDate || null,
      criterion: input.criterion || null,
      findingId: input.findingId || null,
      evidenceDocumentIds: evidence,
    });
  }

  assign(id: string, ownerId: string, dueDate: string): Observable<Recommendation> {
    return this.api.post<Recommendation>(`/recommendations/${id}/assign`, {
      ownerId,
      dueDate: dueDate || null,
    });
  }

  progress(
    id: string,
    percent: number,
    comment: string,
    status: RecommendationStatus | null,
    evidence: readonly string[],
  ): Observable<Recommendation> {
    return this.api.post<Recommendation>(`/recommendations/${id}/progress`, {
      progressPercent: percent,
      progressComment: comment.trim() || null,
      status,
      evidenceDocumentIds: evidence,
    });
  }

  implement(id: string, comment: string, evidence: readonly string[]): Observable<Recommendation> {
    return this.step(id, 'implement', { comment, evidenceDocumentIds: evidence });
  }

  verify(id: string, comment: string, evidence: readonly string[]): Observable<Recommendation> {
    return this.step(id, 'verify', { verificationComment: comment, evidenceDocumentIds: evidence });
  }

  close(id: string, comment: string, evidence: readonly string[]): Observable<Recommendation> {
    return this.step(id, 'close', { comment, evidenceDocumentIds: evidence });
  }

  cancel(id: string, reason: string): Observable<Recommendation> {
    return this.step(id, 'cancel', { reason });
  }

  updates(id: string): Observable<RecommendationUpdate[]> {
    return this.api
      .get<RecommendationUpdate[]>(`/recommendations/${id}/updates`)
      .pipe(map((items) => [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
  }

  // Interne -----------------------------------------------------------------------------------

  private workflow(id: string, action: string, body: Record<string, string> = {}) {
    return this.api.post<Evaluation>(`/evaluations/${id}/${action}`, trimAll(body));
  }

  private step(id: string, action: string, body: Record<string, unknown>) {
    return this.api.post<Recommendation>(`/recommendations/${id}/${action}`, trimAll(body));
  }
}

function toEvaluationBody(input: EvaluationInput): Record<string, unknown> {
  return {
    type: input.type,
    title: input.title.trim(),
    objective: input.objective.trim() || null,
    methodology: input.methodology.trim() || null,
    scope: input.scope.trim() || null,
    plannedStart: input.plannedStart || null,
    plannedEnd: input.plannedEnd || null,
    leadEvaluatorId: input.leadEvaluatorId || null,
  };
}

function toQuestionBody(input: QuestionInput): Record<string, unknown> {
  const choice = input.responseType === 'SELECT' || input.responseType === 'MULTI_SELECT';
  return {
    questionText: input.questionText.trim(),
    criterion: input.criterion || null,
    responseType: input.responseType,
    options: choice ? input.options : [],
    required: input.required,
    guidance: input.guidance.trim() || null,
  };
}

/** Textes vides envoyés comme absents. */
function trimAll(body: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(body).map(([key, value]) => [
      key,
      typeof value === 'string' ? value.trim() || null : value,
    ]),
  );
}
