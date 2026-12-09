import { InjectionToken } from '@angular/core';
import { type GeneratedReport, type ReportDraft } from './reporting.model';
export interface ReportingRepository {
  read(): readonly GeneratedReport[];
  save(input: ReportDraft): GeneratedReport;
}
export const REPORTING_REPOSITORY = new InjectionToken<ReportingRepository>('ReportingRepository');
