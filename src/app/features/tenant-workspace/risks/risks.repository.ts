import { InjectionToken } from '@angular/core';
import {
  type Incident,
  type IncidentInput,
  type Risk,
  type RiskData,
  type RiskInput,
} from './risks.model';
export interface RisksRepository {
  read(): RiskData;
  saveRisk(id: string | null, revision: number, input: RiskInput, reason: string): Risk;
  saveIncident(id: string | null, revision: number, input: IncidentInput, reason: string): Incident;
}
export const RISKS_REPOSITORY = new InjectionToken<RisksRepository>('RisksRepository');
