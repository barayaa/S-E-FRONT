import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient } from '../../../core/services/api-client';
import type { FieldMission, MissionInput, MissionStatus } from './field-mission.model';

const BASE = '/field-missions';

/** Zone d'intervention du projet telle que renvoyée par `/projects/{id}/zones`. */
interface ApiZone {
  readonly id: string;
  readonly regionName: string | null;
  readonly departmentName: string | null;
  readonly communeName: string | null;
  readonly villageName: string | null;
}

export interface MissionZone {
  readonly id: string;
  readonly label: string;
}

/** Missions de terrain : préparation, départ, retour avec rapport, validation (M5). */
@Injectable({ providedIn: 'root' })
export class FieldMissionService {
  private readonly api = inject(ApiClient);

  list(projectId: string): Observable<FieldMission[]> {
    return this.api
      .get<FieldMission[]>(`/projects/${projectId}/field-missions`)
      .pipe(map((items) => items.map(normalize)));
  }

  /** Zones du projet : une mission ne peut viser qu'une zone d'intervention déclarée. */
  zones(projectId: string): Observable<MissionZone[]> {
    return this.api
      .get<ApiZone[]>(`/projects/${projectId}/zones`)
      .pipe(map((zones) => zones.map(toZone)));
  }

  create(projectId: string, input: MissionInput): Observable<FieldMission> {
    return this.api.post<FieldMission>(BASE, { projectId, ...toBody(input) });
  }

  /** Le serveur ignore les champs absents : on n'envoie que ce qui est renseigné. */
  update(id: string, input: MissionInput): Observable<FieldMission> {
    return this.api.patch<FieldMission>(`${BASE}/${id}`, toBody(input));
  }

  start(id: string): Observable<FieldMission> {
    return this.changeStatus(id, 'IN_PROGRESS', {});
  }

  /** Retour de mission : le rapport et les constats accompagnent le passage à « terminée ». */
  finish(
    id: string,
    report: string,
    findings: string,
    evidenceDocumentIds: readonly string[] = [],
  ): Observable<FieldMission> {
    return this.changeStatus(id, 'DONE', {
      report: report.trim() || null,
      findings: findings.trim() || null,
      evidenceDocumentIds,
    });
  }

  cancel(id: string): Observable<FieldMission> {
    return this.changeStatus(id, 'CANCELLED', {});
  }

  validate(id: string, comment: string): Observable<FieldMission> {
    return this.api.post<FieldMission>(`${BASE}/${id}/validate`, {
      comment: comment.trim() || null,
    });
  }

  private changeStatus(
    id: string,
    status: MissionStatus,
    extra: Record<string, unknown>,
  ): Observable<FieldMission> {
    return this.api.post<FieldMission>(`${BASE}/${id}/status`, { status, ...extra });
  }
}

function toBody(input: MissionInput): Record<string, unknown> {
  return {
    title: input.title.trim(),
    objective: input.objective.trim() || null,
    zoneId: input.zoneId || null,
    location: input.location.trim() || null,
    plannedStart: toInstant(input.plannedStart, 'start'),
    plannedEnd: toInstant(input.plannedEnd, 'end'),
    program: input.program.trim() || null,
    agentUserId: input.agentUserId || null,
    responsibleUserId: input.responsibleUserId || null,
    teamUserIds: input.teamUserIds,
  };
}

/** Le serveur attend un instant : début de journée au départ, fin de journée au retour. */
function toInstant(date: string, edge: 'start' | 'end'): string | null {
  if (!date) return null;
  const time = edge === 'start' ? 'T00:00:00' : 'T23:59:59';
  return new Date(`${date}${time}`).toISOString();
}

function normalize(mission: FieldMission): FieldMission {
  return { ...mission, teamUserIds: mission.teamUserIds ?? [] };
}

/** « Village · Commune · Région » : du plus précis au plus large. */
function toZone(zone: ApiZone): MissionZone {
  const parts = [zone.villageName, zone.communeName, zone.departmentName, zone.regionName];
  const label = parts.filter((part) => !!part).join(' · ') || 'Zone sans nom';
  return { id: zone.id, label };
}
