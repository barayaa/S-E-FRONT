import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient } from '../../../core/services/api-client';
import type {
  AssumptionInput,
  Logframe,
  LogframeEvent,
  LogframeNarrative,
  LogframeSummary,
  ProjectObjective,
  ResultInput,
} from './logframe.model';

/** Cadre logique (module M2) : versions, résultats, hypothèses, liens et workflow. */
@Injectable({ providedIn: 'root' })
export class LogframeService {
  private readonly api = inject(ApiClient);

  // Versions -----------------------------------------------------------------

  getVersions(projectId: string): Observable<LogframeSummary[]> {
    return this.api
      .get<LogframeSummary[]>(`/projects/${projectId}/logframes`)
      .pipe(map((items) => [...items].sort((a, b) => b.versionNumber - a.versionNumber)));
  }

  getById(logframeId: string): Observable<Logframe> {
    return this.api.get<Logframe>(`/logframes/${logframeId}`);
  }

  create(projectId: string): Observable<Logframe> {
    return this.api.post<Logframe>(`/projects/${projectId}/logframes`, {});
  }

  /** Copie la version courante en un nouveau brouillon (révision). */
  createVersion(logframeId: string): Observable<Logframe> {
    return this.api.post<Logframe>(`/logframes/${logframeId}/versions`, {});
  }

  updateNarrative(logframeId: string, narrative: LogframeNarrative): Observable<Logframe> {
    return this.api.patch<Logframe>(`/logframes/${logframeId}`, {
      title: clean(narrative.title),
      description: clean(narrative.description),
      problemStatement: clean(narrative.problemStatement),
      causes: clean(narrative.causes),
      expectedChanges: clean(narrative.expectedChanges),
      resultChain: clean(narrative.resultChain),
      externalConditions: clean(narrative.externalConditions),
    });
  }

  getHistory(logframeId: string): Observable<LogframeEvent[]> {
    return this.api
      .get<LogframeEvent[]>(`/logframes/${logframeId}/history`)
      .pipe(map((events) => [...events].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))));
  }

  // Résultats ----------------------------------------------------------------

  createResult(logframeId: string, input: ResultInput): Observable<unknown> {
    return this.api.post(`/logframes/${logframeId}/results`, toResultBody(input));
  }

  updateResult(resultId: string, input: ResultInput): Observable<unknown> {
    return this.api.patch(`/results/${resultId}`, toResultBody(input));
  }

  deleteResult(resultId: string): Observable<unknown> {
    return this.api.delete(`/results/${resultId}`);
  }

  // Hypothèses et liens ------------------------------------------------------

  addAssumption(resultId: string, input: AssumptionInput): Observable<unknown> {
    return this.api.post(`/results/${resultId}/assumptions`, {
      description: input.description.trim(),
      assumptionType: input.assumptionType,
    });
  }

  deleteAssumption(resultId: string, assumptionId: string): Observable<unknown> {
    return this.api.delete(`/results/${resultId}/assumptions/${assumptionId}`);
  }

  linkActivities(resultId: string, activityIds: readonly string[]): Observable<unknown> {
    return this.api.post(`/results/${resultId}/activities`, { activityIds });
  }

  /** Le serveur remplace la liste entière des indicateurs du résultat. */
  linkIndicators(resultId: string, indicatorIds: readonly string[]): Observable<unknown> {
    return this.api.post(`/results/${resultId}/indicators`, { indicatorIds });
  }

  unlinkActivity(resultId: string, activityId: string): Observable<unknown> {
    return this.api.delete(`/results/${resultId}/activities/${activityId}`);
  }

  // Workflow -----------------------------------------------------------------

  submit(logframeId: string): Observable<Logframe> {
    return this.api.post<Logframe>(`/logframes/${logframeId}/submit`);
  }

  validate(logframeId: string): Observable<Logframe> {
    return this.api.post<Logframe>(`/logframes/${logframeId}/validate`);
  }

  returnForCorrection(logframeId: string, reason: string): Observable<Logframe> {
    return this.api.post<Logframe>(`/logframes/${logframeId}/return`, { reason: reason.trim() });
  }

  publish(logframeId: string): Observable<Logframe> {
    return this.api.post<Logframe>(`/logframes/${logframeId}/publish`);
  }

  // Objectifs du projet (M1) ----------------------------------------------------

  getObjectives(projectId: string): Observable<ProjectObjective[]> {
    return this.api
      .get<ProjectObjective[]>(`/projects/${projectId}/objectives`)
      .pipe(map((items) => [...items].sort((a, b) => a.sortOrder - b.sortOrder)));
  }

  addObjective(projectId: string, type: 'GENERAL' | 'SPECIFIC', text: string): Observable<unknown> {
    return this.api.post(`/projects/${projectId}/objectives`, { type, text: text.trim() });
  }

  updateObjective(objectiveId: string, text: string): Observable<unknown> {
    return this.api.patch(`/objectives/${objectiveId}`, { text: text.trim() });
  }
}

function clean(value: string): string | null {
  return value.trim() || null;
}

function toResultBody(input: ResultInput) {
  return {
    level: input.level,
    parentResultId: input.level === 'IMPACT' ? null : input.parentResultId || null,
    code: clean(input.code),
    title: input.title.trim(),
    description: clean(input.description),
    verificationSources: clean(input.verificationSources),
  };
}
