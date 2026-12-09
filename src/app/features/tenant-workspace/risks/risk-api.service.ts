import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  Assessment,
  AssessmentType,
  Mitigation,
  MitigationInput,
  MitigationStatus,
  Risk,
  RiskEvent,
  RiskInput,
  RiskStatus,
} from './risk-api.model';

/** Registre des risques, évaluations, mesures d'atténuation et clôture (module M09). */
@Injectable({ providedIn: 'root' })
export class RiskApiService {
  private readonly api = inject(ApiClient);

  // Registre ---------------------------------------------------------------------------

  list(projectId: string): Observable<Risk[]> {
    return this.api.all<Risk>('/risks', { projectId });
  }

  get(id: string): Observable<Risk> {
    return this.api.get<Risk>(`/risks/${id}`);
  }

  create(projectId: string, input: RiskInput): Observable<Risk> {
    return this.api.post<Risk>('/risks', {
      projectId,
      ...toBody(input),
      probability: input.probability,
      impact: input.impact,
      identifiedAt: new Date().toISOString(),
    });
  }

  /** Probabilité et impact ne changent que par une évaluation, pour garder la trace. */
  update(id: string, input: RiskInput): Observable<Risk> {
    return this.api.patch<Risk>(`/risks/${id}`, toBody(input));
  }

  setStatus(id: string, status: RiskStatus): Observable<Risk> {
    return this.api.patch<Risk>(`/risks/${id}`, { status });
  }

  close(id: string, justification: string): Observable<Risk> {
    return this.api.post<Risk>(`/risks/${id}/close`, { justification: justification.trim() });
  }

  reopen(id: string, motive: string): Observable<Risk> {
    return this.api.post<Risk>(`/risks/${id}/reopen`, { motive: motive.trim() });
  }

  linkCorrectiveAction(id: string, correctiveActionId: string): Observable<Risk> {
    return this.api.post<Risk>(`/risks/${id}/link-corrective-action`, { correctiveActionId });
  }

  history(id: string): Observable<RiskEvent[]> {
    return this.api
      .get<RiskEvent[]>(`/risks/${id}/history`)
      .pipe(map((items) => [...items].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))));
  }

  // Évaluations ------------------------------------------------------------------------

  assessments(id: string): Observable<Assessment[]> {
    return this.api
      .get<Assessment[]>(`/risks/${id}/assessments`)
      .pipe(
        map((items) =>
          [...items].sort((a, b) => (b.assessedAt ?? '').localeCompare(a.assessedAt ?? '')),
        ),
      );
  }

  /** Réévaluation, ou évaluation du risque résiduel une fois les mesures en place. */
  assess(
    id: string,
    type: Exclude<AssessmentType, 'INITIAL'>,
    probability: number,
    impact: number,
    comment: string,
    nextReviewAt: string,
  ): Observable<Assessment> {
    const body = {
      type,
      probability,
      impact,
      comment: comment.trim() || null,
      nextReviewAt: nextReviewAt ? new Date(`${nextReviewAt}T00:00:00`).toISOString() : null,
    };
    const path = type === 'RESIDUAL' ? `/risks/${id}/residual` : `/risks/${id}/assessments`;
    return this.api.post<Assessment>(path, body);
  }

  // Mesures d'atténuation ----------------------------------------------------------------

  mitigations(id: string): Observable<Mitigation[]> {
    return this.api
      .get<Mitigation[]>(`/risks/${id}/mitigations`)
      .pipe(map((items) => items.map(normalizeMitigation)));
  }

  addMitigation(id: string, input: MitigationInput): Observable<Mitigation> {
    return this.api.post<Mitigation>(`/risks/${id}/mitigations`, {
      description: input.description.trim(),
      ownerId: input.ownerId || null,
      dueDate: input.dueDate || null,
      budget: input.budget,
      status: 'PLANNED',
      progress: 0,
    });
  }

  mitigationProgress(
    mitigationId: string,
    progress: number,
    status: MitigationStatus,
    comment: string,
  ): Observable<Mitigation> {
    return this.api.post<Mitigation>(`/mitigations/${mitigationId}/progress`, {
      progress,
      status,
      progressComment: comment.trim() || null,
    });
  }

  verifyMitigation(mitigationId: string): Observable<Mitigation> {
    return this.api.post<Mitigation>(`/mitigations/${mitigationId}/verify`, {});
  }
}

function toBody(input: RiskInput): Record<string, unknown> {
  return {
    title: input.title.trim(),
    code: input.code.trim() || null,
    category: input.category || null,
    description: input.description.trim() || null,
    origin: input.origin.trim() || null,
    ownerId: input.ownerId || null,
    activityId: input.activityId || null,
  };
}

function normalizeMitigation(mitigation: Mitigation): Mitigation {
  return {
    ...mitigation,
    budget: apiNumber(mitigation.budget),
    progress: apiNumber(mitigation.progress) ?? 0,
  };
}
