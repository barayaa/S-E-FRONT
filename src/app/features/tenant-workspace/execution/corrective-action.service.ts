import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  CorrectiveAction,
  CorrectiveDetail,
  CorrectiveInput,
  CorrectiveStatus,
} from './corrective-action.model';

const BASE = '/corrective-actions';

/** Actions correctives : création, affectation, suivi, vérification et clôture (M5). */
@Injectable({ providedIn: 'root' })
export class CorrectiveActionService {
  private readonly api = inject(ApiClient);

  /** Actions d'un projet, éventuellement limitées à une activité. */
  list(projectId: string, activityId?: string): Observable<CorrectiveAction[]> {
    const query = activityId ? { projectId, activityId } : { projectId };
    return this.api.all<CorrectiveAction>(BASE, query).pipe(map((items) => items.map(normalize)));
  }

  get(id: string): Observable<CorrectiveDetail> {
    return this.api.get<CorrectiveDetail>(`${BASE}/${id}`).pipe(
      map((detail) => ({
        action: normalize(detail.action),
        updates: [...detail.updates].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      })),
    );
  }

  create(input: CorrectiveInput): Observable<CorrectiveAction> {
    const body = {
      ...input,
      cause: input.cause.trim() || null,
    };
    return this.api.post<CorrectiveAction>(BASE, body);
  }

  assign(id: string, ownerId: string): Observable<CorrectiveAction> {
    return this.api.post<CorrectiveAction>(`${BASE}/${id}/assign`, { ownerId });
  }

  /** Point d'avancement ; le statut ne peut être qu'ouvert ou en cours (clôture à part). */
  updateProgress(
    id: string,
    progressPercent: number,
    progressComment: string,
    status: CorrectiveStatus | null,
    evidenceDocumentIds: readonly string[] = [],
  ): Observable<CorrectiveAction> {
    return this.api.post<CorrectiveAction>(`${BASE}/${id}/update-progress`, {
      progressPercent,
      progressComment: progressComment.trim() || null,
      status,
      evidenceDocumentIds,
    });
  }

  verify(id: string, comment: string): Observable<CorrectiveAction> {
    return this.api.post<CorrectiveAction>(`${BASE}/${id}/verify`, {
      verificationComment: comment.trim() || null,
    });
  }

  /** La clôture peut s'appuyer sur des preuves (photos, attestation de réalisation…). */
  close(
    id: string,
    comment: string,
    evidenceDocumentIds: readonly string[] = [],
  ): Observable<CorrectiveAction> {
    return this.api.post<CorrectiveAction>(`${BASE}/${id}/close`, {
      comment: comment.trim() || null,
      evidenceDocumentIds,
    });
  }

  /** Le serveur exige un motif d'annulation. */
  cancel(id: string, comment: string): Observable<CorrectiveAction> {
    return this.api.post<CorrectiveAction>(`${BASE}/${id}/cancel`, { comment: comment.trim() });
  }
}

function normalize(action: CorrectiveAction): CorrectiveAction {
  return { ...action, progressPercent: apiNumber(action.progressPercent) ?? 0 };
}
