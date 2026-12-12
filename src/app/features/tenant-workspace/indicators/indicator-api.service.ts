import { Injectable, inject } from '@angular/core';
import { catchError, forkJoin, map, of, type Observable } from 'rxjs';
import { ApiClient } from '../../../core/services/api-client';
import type {
  Disaggregation,
  IndicatorDetail,
  IndicatorEvent,
  IndicatorInput,
  IndicatorSummary,
  Performance,
  Realisation,
  RealisationInput,
  Target,
  TargetInput,
} from './indicator-api.model';

/** Indicateurs, cibles, désagrégations, mesures et performance (module M3). */
@Injectable({ providedIn: 'root' })
export class IndicatorApiService {
  private readonly api = inject(ApiClient);

  // Indicateurs ---------------------------------------------------------------

  getByProject(projectId: string): Observable<IndicatorSummary[]> {
    return this.api.all<IndicatorSummary>('/indicators', { projectId, sort: 'code,asc' });
  }

  getById(indicatorId: string): Observable<IndicatorDetail> {
    return this.api.get<IndicatorDetail>(`/indicators/${indicatorId}`);
  }

  create(projectId: string, input: IndicatorInput): Observable<IndicatorDetail> {
    return this.api.post<IndicatorDetail>('/indicators', { projectId, ...toIndicatorBody(input) });
  }

  update(indicatorId: string, input: IndicatorInput): Observable<IndicatorDetail> {
    return this.api.patch<IndicatorDetail>(`/indicators/${indicatorId}`, toIndicatorBody(input));
  }

  // Performance --------------------------------------------------------------

  getPerformance(indicatorId: string): Observable<Performance> {
    return this.api.get<Performance>(`/indicators/${indicatorId}/performance`);
  }

  /** Performance de plusieurs indicateurs ; un échec isolé n'empêche pas l'affichage. */
  getPerformances(indicatorIds: readonly string[]): Observable<Record<string, Performance | null>> {
    if (!indicatorIds.length) return of({});

    return forkJoin(
      indicatorIds.map((id) =>
        this.getPerformance(id).pipe(
          map((performance) => [id, performance] as const),
          catchError(() => of([id, null] as const)),
        ),
      ),
    ).pipe(map((entries) => Object.fromEntries(entries)));
  }

  getHistory(indicatorId: string): Observable<IndicatorEvent[]> {
    return this.api
      .get<IndicatorEvent[]>(`/indicators/${indicatorId}/history`)
      .pipe(map((events) => [...events].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))));
  }

  // Cibles ---------------------------------------------------------------------

  getTargets(indicatorId: string): Observable<Target[]> {
    return this.api
      .get<Target[]>(`/indicators/${indicatorId}/targets`)
      .pipe(
        map((targets) => [...targets].sort((a, b) => a.periodStart.localeCompare(b.periodStart))),
      );
  }

  createTarget(indicatorId: string, input: TargetInput): Observable<Target> {
    return this.api.post<Target>(`/indicators/${indicatorId}/targets`, toTargetBody(input));
  }

  /** Une cible n'est jamais effacée : elle est désactivée et reste dans l'historique. */
  deactivateTarget(targetId: string): Observable<unknown> {
    return this.api.delete(`/targets/${targetId}`);
  }

  // Désagrégations -------------------------------------------------------------

  getDisaggregations(indicatorId: string): Observable<Disaggregation[]> {
    return this.api.get<Disaggregation[]>(`/indicators/${indicatorId}/disaggregations`);
  }

  addDisaggregation(
    indicatorId: string,
    dimension: string,
    values: readonly string[],
  ): Observable<Disaggregation> {
    return this.api.post<Disaggregation>(`/indicators/${indicatorId}/disaggregations`, {
      dimension: dimension.trim(),
      valuesJson: JSON.stringify(values),
    });
  }

  deleteDisaggregation(indicatorId: string, disaggregationId: string): Observable<unknown> {
    return this.api.delete(`/indicators/${indicatorId}/disaggregations/${disaggregationId}`);
  }

  // Mesures ----------------------------------------------------------------------

  getRealisations(indicatorId: string): Observable<Realisation[]> {
    return this.api
      .all<Realisation>(`/indicators/${indicatorId}/realisations`)
      .pipe(
        map((items) =>
          [...items].sort((a, b) => (b.periodStart ?? '').localeCompare(a.periodStart ?? '')),
        ),
      );
  }

  createRealisation(indicatorId: string, input: RealisationInput): Observable<Realisation> {
    return this.api.post<Realisation>(
      `/indicators/${indicatorId}/realisations`,
      toRealisationBody(input),
    );
  }

  /** Correction d'une mesure non encore validée (par exemple après un rejet). */
  updateRealisation(realisationId: string, input: RealisationInput): Observable<Realisation> {
    return this.api.patch<Realisation>(`/realisations/${realisationId}`, toRealisationBody(input));
  }

  validateRealisation(realisationId: string): Observable<Realisation> {
    return this.api.post<Realisation>(`/realisations/${realisationId}/validate`);
  }

  rejectRealisation(realisationId: string, reason: string): Observable<Realisation> {
    return this.api.post<Realisation>(`/realisations/${realisationId}/reject`, {
      reason: reason.trim(),
    });
  }
}

function clean(value: string): string | null {
  return value.trim() || null;
}

function toIndicatorBody(input: IndicatorInput) {
  return {
    code: input.code.trim().toUpperCase(),
    title: input.title.trim(),
    definition: clean(input.definition),
    type: input.type || null,
    level: input.level || null,
    unit: clean(input.unit),
    baseline: input.baseline,
    baselineDate: input.baselineDate || null,
    frequency: input.frequency || null,
    direction: input.direction,
    calculationMethod: input.calculationMethod,
    source: clean(input.source),
    meansOfVerification: clean(input.meansOfVerification),
    managerId: input.managerId || null,
    status: input.status,
    dataSource: input.dataSource,
    sourceActivityId: input.sourceActivityId || null,
    sourceInterventionType: input.sourceInterventionType || null,
  };
}

function toTargetBody(input: TargetInput) {
  return {
    periodType: input.periodType,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    targetValue: input.targetValue,
    disaggregationId: null,
    disaggregationValue: null,
  };
}

function toRealisationBody(input: RealisationInput) {
  return {
    value: input.value,
    numerator: input.numerator,
    denominator: input.denominator,
    textValue: clean(input.textValue),
    periodStart: input.periodStart || null,
    periodEnd: input.periodEnd || null,
    source: clean(input.source),
    justification: clean(input.justification),
    zoneLabel: clean(input.zoneLabel),
    disaggregationId: input.disaggregationId || null,
    disaggregationValue: input.disaggregationId ? clean(input.disaggregationValue) : null,
  };
}
