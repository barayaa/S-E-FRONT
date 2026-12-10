import type { WorkspaceProject } from '../../../core/models/tenant-workspace';
import { InjectionToken } from '@angular/core';
import { type Observable } from 'rxjs';
import { type PortfolioRecord, type ProjectInformation, type ProjectStatus } from './project.model';

export interface ProjectDirectory {
  readonly projects: readonly WorkspaceProject[];
  readonly referenceIds: readonly string[];
}

export interface PortfolioSnapshot {
  readonly records: readonly PortfolioRecord[];
  readonly directory: ProjectDirectory;
}

/** Accès au portefeuille, servi par le backend (voir `HttpProjectRepository`). */
export interface ProjectRepository {
  load(tenantId: string): Observable<PortfolioSnapshot>;
  save(
    tenantId: string,
    id: string | null,
    revision: number,
    input: ProjectInformation,
  ): Observable<PortfolioRecord>;
  transition(
    tenantId: string,
    id: string,
    revision: number,
    status: ProjectStatus,
    reason: string,
  ): Observable<PortfolioRecord>;
  /** Suppression logique, réservée par le serveur aux projets jamais soumis. */
  remove(tenantId: string, id: string): Observable<void>;
  /** États atteignables depuis `status`, selon le workflow du backend. */
  transitions(status: ProjectStatus): readonly ProjectStatus[];
}
export const PROJECT_REPOSITORY = new InjectionToken<ProjectRepository>('ProjectRepository');
