import { Injectable, inject } from '@angular/core';
import { catchError, forkJoin, map, of, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  ActivityExecution,
  ActivityTimeline,
  ExecutionSummary,
  PendingProgress,
  Progress,
  ProgressInput,
} from './execution-api.model';

/** Suivi de l'exécution : avancement des activités et circuit de validation (module M5). */
@Injectable({ providedIn: 'root' })
export class ExecutionApiService {
  private readonly api = inject(ApiClient);

  // Vue d'ensemble -------------------------------------------------------------------

  getSummary(projectId: string): Observable<ExecutionSummary> {
    return this.api
      .get<ExecutionSummary>(`/projects/${projectId}/execution`)
      .pipe(map(normalizeSummary));
  }

  getTimeline(activityId: string): Observable<ActivityTimeline> {
    return this.api.get<ActivityTimeline>(`/activities/${activityId}/timeline`).pipe(
      map((timeline) => ({
        ...timeline,
        executionRate: optionalNumber(timeline.executionRate),
        progress: timeline.progress.map(normalizeProgress),
      })),
    );
  }

  // Déclarations d'avancement ---------------------------------------------------------

  getProgress(activityId: string): Observable<Progress[]> {
    return this.api
      .get<Progress[]>(`/activities/${activityId}/progress`)
      .pipe(map((items) => items.map(normalizeProgress)));
  }

  /** Déclarations soumises de toutes les activités, pour l'écran « À valider ». */
  getPending(activities: readonly ActivityExecution[]): Observable<PendingProgress[]> {
    if (!activities.length) return of([]);

    return forkJoin(
      activities.map((activity) =>
        this.getProgress(activity.activityId).pipe(
          map((items) =>
            items
              .filter((progress) => progress.status === 'SUBMITTED')
              .map((progress) => ({ progress, activity })),
          ),
          catchError(() => of([] as PendingProgress[])),
        ),
      ),
    ).pipe(map((lists) => lists.flat()));
  }

  createProgress(activityId: string, input: ProgressInput): Observable<Progress> {
    return this.api
      .post<Progress>(`/activities/${activityId}/progress`, toBody(input))
      .pipe(map(normalizeProgress));
  }

  updateProgress(progressId: string, input: ProgressInput): Observable<Progress> {
    return this.api
      .patch<Progress>(`/progress/${progressId}`, toBody(input))
      .pipe(map(normalizeProgress));
  }

  /** Nouvelle version d'une déclaration validée ou rejetée. */
  createCorrective(progressId: string, input: ProgressInput): Observable<Progress> {
    return this.api
      .post<Progress>(`/progress/${progressId}/corrective`, toBody(input))
      .pipe(map(normalizeProgress));
  }

  submit(progressId: string): Observable<Progress> {
    return this.api
      .post<Progress>(`/progress/${progressId}/submit`, {})
      .pipe(map(normalizeProgress));
  }

  validate(progressId: string, comment: string): Observable<Progress> {
    return this.api
      .post<Progress>(`/progress/${progressId}/validate`, { comment: comment.trim() || null })
      .pipe(map(normalizeProgress));
  }

  reject(progressId: string, comment: string): Observable<Progress> {
    return this.api
      .post<Progress>(`/progress/${progressId}/reject`, { comment: comment.trim() })
      .pipe(map(normalizeProgress));
  }
}

// Conversions -------------------------------------------------------------------------------

function toBody(input: ProgressInput) {
  return {
    quantityCompleted: input.quantityCompleted,
    unit: input.unit.trim() || null,
    reportedAt: input.reportedAt,
    comment: input.comment.trim() || null,
    evidenceDocumentIds: input.evidenceDocumentIds,
  };
}

/** Le backend sérialise les BigDecimal : on les ramène en nombres. */
function optionalNumber(value: unknown): number | null {
  return apiNumber(value);
}

function normalizeProgress(progress: Progress): Progress {
  return { ...progress, quantityCompleted: apiNumber(progress.quantityCompleted) ?? 0 };
}

function normalizeActivity(activity: ActivityExecution): ActivityExecution {
  return {
    ...activity,
    plannedQuantity: optionalNumber(activity.plannedQuantity),
    completedQuantity: apiNumber(activity.completedQuantity) ?? 0,
    executionRate: optionalNumber(activity.executionRate),
    remainingQuantity: optionalNumber(activity.remainingQuantity),
  };
}

function normalizeSummary(summary: ExecutionSummary): ExecutionSummary {
  return {
    ...summary,
    averageExecutionRate: optionalNumber(summary.averageExecutionRate),
    projectExecutionRate: optionalNumber(summary.projectExecutionRate),
    components: summary.components.map((component) => ({
      ...component,
      plannedQuantity: optionalNumber(component.plannedQuantity),
      completedQuantity: optionalNumber(component.completedQuantity),
      executionRate: optionalNumber(component.executionRate),
    })),
    activities: summary.activities.map(normalizeActivity),
  };
}
