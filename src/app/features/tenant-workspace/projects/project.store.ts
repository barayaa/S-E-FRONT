import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Subscription, tap, type Observable } from 'rxjs';
import { ApiError } from '../../../core/models/api-response';
import { TenantAdministrationStore } from '../administration/tenant-administration.store';
import { PROJECT_REPOSITORY } from './project.repository';
import type { PortfolioRecord, ProjectInformation, ProjectStatus } from './project.model';

interface PortfolioState {
  readonly tenantId: string;
  readonly actorId: string;
  readonly records: readonly PortfolioRecord[];
}

/**
 * État du portefeuille pour l'organisation et l'utilisateur courants.
 * Les données d'une autre organisation ou d'un autre utilisateur ne sont jamais exposées,
 * et une réponse arrivée après un changement de contexte est ignorée.
 */
@Injectable()
export class ProjectStore {
  readonly admin = inject(TenantAdministrationStore);
  readonly context = this.admin.context;
  private readonly repository = inject(PROJECT_REPOSITORY);

  private readonly state = signal<PortfolioState | null>(null);
  private loading?: Subscription;

  readonly error = signal('');
  readonly pending = signal(false);

  readonly records = computed(() => {
    const state = this.state();
    if (!state || !this.admin.can('module.M01.read')) return [];

    const sameContext =
      state.tenantId === this.context.organization()?.id &&
      state.actorId === this.context.user()?.id;
    return sameContext ? state.records : [];
  });
  readonly projects = computed(() => this.records().filter((item) => item.kind === 'project'));
  readonly programs = computed(() => this.records().filter((item) => item.kind === 'program'));

  constructor() {
    effect(() => {
      const tenantId = this.context.organization()?.id;
      const actorId = this.context.user()?.id;
      const allowed = this.context.canWork();
      this.admin.permissions();

      untracked(() => {
        this.state.set(null);
        if (tenantId && actorId && allowed) this.refresh();
        else if (tenantId) this.context.setProjects(tenantId, []);
      });
    });
  }

  refresh(): void {
    const tenantId = this.context.organization()?.id;
    const actorId = this.context.user()?.id;
    this.loading?.unsubscribe();
    this.error.set('');

    if (!tenantId || !actorId || !this.context.canWork()) {
      this.state.set(null);
      if (tenantId) this.context.setProjects(tenantId, []);
      return;
    }

    this.pending.set(true);
    this.loading = this.repository.load(tenantId).subscribe({
      next: ({ records, directory }) => {
        if (!this.isCurrent(tenantId, actorId)) return;
        this.state.set({ tenantId, actorId, records });
        this.context.setProjects(tenantId, directory.projects, directory.referenceIds);
        this.pending.set(false);
      },
      error: (error: unknown) => {
        if (!this.isCurrent(tenantId, actorId)) return;
        this.state.set(null);
        this.context.setProjects(tenantId, []);
        this.error.set(ApiError.from(error).message);
        this.pending.set(false);
      },
    });
  }

  save(
    id: string | null,
    revision: number,
    input: ProjectInformation,
  ): Observable<PortfolioRecord> {
    const tenantId = this.context.organization()?.id ?? '';
    return this.repository.save(tenantId, id, revision, input).pipe(tap(() => this.refresh()));
  }

  transition(
    item: PortfolioRecord,
    status: ProjectStatus,
    reason: string,
  ): Observable<PortfolioRecord> {
    return this.repository
      .transition(item.tenantId, item.id, item.revision, status, reason)
      .pipe(tap(() => this.refresh()));
  }

  /** Suppression d'un projet en préparation jamais soumis ; le portefeuille est rechargé. */
  remove(item: PortfolioRecord): Observable<void> {
    return this.repository.remove(item.tenantId, item.id).pipe(tap(() => this.refresh()));
  }

  /** États proposés dans la fiche, selon la source (démonstration ou backend). */
  transitionsFor(status: ProjectStatus): readonly ProjectStatus[] {
    return this.repository.transitions(status);
  }

  person(id: string): string {
    return this.admin.projectPeople().find((item) => item.id === id)?.name ?? 'Non renseigné';
  }

  referenceNames(ids: readonly string[]): string {
    const names = this.admin
      .projectReferences()
      .filter((item) => ids.includes(item.id))
      .map((item) => item.name);
    return names.join(', ') || 'Non renseigné';
  }

  private isCurrent(tenantId: string, actorId: string): boolean {
    return this.context.organization()?.id === tenantId && this.context.user()?.id === actorId;
  }
}
