import { InjectionToken } from '@angular/core';
import {
  type EvaluationAssessment,
  type EvaluationPlan,
  type EvaluationStatus,
  type ProjectEvaluation,
  type Recommendation,
} from './evaluation.model';
export interface EvaluationRepository {
  read(): readonly ProjectEvaluation[];
  savePlan(
    id: string | null,
    revision: number,
    input: EvaluationPlan,
    reason: string,
  ): ProjectEvaluation;
  saveAssessment(id: string, revision: number, input: EvaluationAssessment): ProjectEvaluation;
  changeStatus(
    id: string,
    revision: number,
    status: EvaluationStatus,
    comment: string,
  ): ProjectEvaluation;
  saveRecommendation(id: string, revision: number, input: Recommendation): ProjectEvaluation;
  removeRecommendation(id: string, revision: number, recommendationId: string): ProjectEvaluation;
}
export const EVALUATION_REPOSITORY = new InjectionToken<EvaluationRepository>(
  'EvaluationRepository',
);
