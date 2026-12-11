import { Injectable, inject } from '@angular/core';
import {
  catchError,
  concat,
  defer,
  forkJoin,
  last,
  map,
  of,
  switchMap,
  tap,
  throwError,
  type Observable,
} from 'rxjs';
import { ApiError } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type { StructureNode } from './project-structure';
import type { CalendarItem } from './details/project-details.model';
import { ProjectDetailsService } from './details/project-details.service';
import type {
  PortfolioRecord,
  ProjectInformation,
  ProjectMilestone,
  ProjectStatus,
} from './project.model';
import type { ApiProjectDetail, ApiProjectListItem, ApiStructureNode } from './project-api.model';
import {
  API_PROJECT_TRANSITIONS,
  PROJECT_EXPAND,
  statusOf,
  toCreateRequest,
  toPartners,
  toPortfolioRecord,
  toProjectFields,
  toZones,
  transitionCall,
  unsupportedFields,
} from './project-api.mapper';
import { StructurePlan, type StructureSave } from './project-structure-plan';
import type { PortfolioSnapshot, ProjectDirectory, ProjectRepository } from './project.repository';

/**
 * Portefeuille servi par le backend S&E (module M1). Le contrôle des droits, des
 * transitions et des versions reste côté serveur : ce dépôt traduit et relaie.
 */
/**
 * Le projet est créé, mais une étape suivante (partenaires, structure, équipe, échéances)
 * a échoué. Le formulaire ne doit pas recréer le projet : il propose de l'ouvrir.
 */
export class PartialCreationError extends Error {
  constructor(
    readonly projectId: string,
    cause: string,
  ) {
    super(
      `Le projet a bien été créé, mais une partie n’a pas été enregistrée : ${cause} ` +
        'Ouvrez le projet pour compléter, sans le recréer.',
    );
  }
}

@Injectable()
export class HttpProjectRepository implements ProjectRepository {
  private readonly api = inject(ApiClient);
  private readonly details = inject(ProjectDetailsService);

  // -------------------------------------------------------------------------
  // Lecture
  // -------------------------------------------------------------------------

  load(_tenantId: string): Observable<PortfolioSnapshot> {
    return this.api.all<ApiProjectListItem>('/projects').pipe(
      switchMap((items) =>
        items.length ? forkJoin(items.map((item) => this.loadRecord(item.id))) : of([]),
      ),
      map((records) => ({ records, directory: toDirectory(records) })),
    );
  }

  /** Fiche complète : détail enrichi (zones, partenaires, structure, équipe) et calendrier. */
  private loadRecord(projectId: string): Observable<PortfolioRecord> {
    return forkJoin({
      detail: this.api.get<ApiProjectDetail>(`/projects/${projectId}`, { expand: PROJECT_EXPAND }),
      calendar: this.details.getCalendar(projectId).pipe(catchError(() => of([]))),
    }).pipe(map(({ detail, calendar }) => toPortfolioRecord(detail, calendar)));
  }

  // -------------------------------------------------------------------------
  // Écriture
  // -------------------------------------------------------------------------

  save(
    _tenantId: string,
    id: string | null,
    revision: number,
    input: ProjectInformation,
  ): Observable<PortfolioRecord> {
    const unsupported = unsupportedFields(input);
    if (unsupported.length) {
      return throwError(
        () =>
          new ApiError(
            400,
            'BAD_REQUEST',
            `Le serveur ne gère pas encore ${unsupported.join(', ')}. Retirez ces éléments pour enregistrer.`,
          ),
      );
    }

    return id ? this.update(id, revision, input) : this.create(input);
  }

  private create(input: ProjectInformation): Observable<PortfolioRecord> {
    const structure = input.structure ?? [];

    return this.api.post<ApiProjectDetail>('/projects', toCreateRequest(input)).pipe(
      switchMap((created) =>
        concat(
          this.replacePartners(created.id, input.partnerIds),
          // Un projet neuf n'a aucune composante : rien à comparer si la saisie est vide.
          structure.length ? this.syncStructure(created.id, structure) : of(null),
          this.syncTeam(created.id, input.teamIds, input.startDate),
          this.syncMilestones(created.id, input.milestones),
        ).pipe(
          last(undefined, null),
          switchMap(() => this.loadRecord(created.id)),
          // Le projet existe déjà : un nouvel essai créerait un doublon. On le signale.
          catchError((error: unknown) => {
            throw new PartialCreationError(created.id, ApiError.from(error).message);
          }),
        ),
      ),
    );
  }

  private update(
    id: string,
    revision: number,
    input: ProjectInformation,
  ): Observable<PortfolioRecord> {
    const base = `/projects/${id}`;

    return this.api.patch<ApiProjectDetail>(base, toProjectFields(input), revision).pipe(
      switchMap(() =>
        concat(
          this.api.put(`${base}/zones`, { zones: toZones(input.zoneIds) }),
          this.replacePartners(id, input.partnerIds),
          this.syncStructure(id, input.structure),
          this.syncTeam(id, input.teamIds, input.startDate),
          this.syncMilestones(id, input.milestones),
        ).pipe(last(undefined, null)),
      ),
      switchMap(() => this.loadRecord(id)),
    );
  }

  /**
   * Aligne l'équipe sur la saisie : affecte les nouveaux membres, retire les autres.
   * Le serveur historise un retrait au lieu de l'effacer.
   */
  private syncTeam(
    projectId: string,
    userIds: readonly string[],
    startDate: string,
  ): Observable<unknown> {
    return this.details.getTeam(projectId).pipe(
      switchMap((team) => {
        const active = team.filter((member) => member.active);
        const current = new Set(active.map((member) => member.userId));
        const wanted = new Set(userIds);

        const added = userIds
          .filter((userId) => !current.has(userId))
          .map((userId) =>
            this.details.assignTeamMember(projectId, { userId, roleLabel: '', startDate }),
          );
        const removed = active
          .filter((member) => !wanted.has(member.userId))
          .map((member) => this.details.removeTeamMember(projectId, member.id));

        const calls = [...added, ...removed];
        return calls.length ? concat(...calls).pipe(last(undefined, null)) : of(null);
      }),
    );
  }

  /**
   * Les jalons du projet sont les échéances ponctuelles de son calendrier. Le calendrier
   * se remplace en bloc : on garde les périodes existantes et on remplace les jalons.
   */
  private syncMilestones(
    projectId: string,
    milestones: readonly ProjectMilestone[],
  ): Observable<unknown> {
    return this.details.getCalendar(projectId).pipe(
      switchMap((calendar) => {
        const current = calendar.filter((item) => item.milestone);
        const unchanged =
          current.length === milestones.length &&
          current.every(
            (item, index) =>
              item.label === milestones[index]?.title && item.startDate === milestones[index]?.date,
          );
        if (unchanged) return of(null);

        const periods = calendar.filter((item) => !item.milestone);
        const items: CalendarItem[] = milestones.map((milestone, index) => ({
          label: milestone.title,
          description: '',
          startDate: milestone.date,
          endDate: milestone.date,
          milestone: true,
          sortOrder: index,
        }));

        const merged = [...periods, ...items].sort((a, b) =>
          a.startDate.localeCompare(b.startDate),
        );
        return this.details.replaceCalendar(projectId, merged);
      }),
    );
  }

  private replacePartners(projectId: string, partnerIds: readonly string[]): Observable<unknown> {
    return this.api.put(`/projects/${projectId}/partners`, { partners: toPartners(partnerIds) });
  }

  /**
   * Aligne la structure du serveur sur la saisie. `structure` absent signifie
   * « structure inchangée ». Ordre imposé par les contrôles du serveur :
   * 1. suppression des sous-composantes retirées ;
   * 2. baisses de budget, des sous-composantes vers les composantes, pour ne jamais
   *    laisser des enfants au-dessus de leur parent (BUDGET_OVERFLOW) ;
   * 3. créations, modifications et déplacements, des axes vers les sous-composantes ;
   * 4. suppression des composantes puis des axes retirés, désormais vides.
   */
  private syncStructure(
    projectId: string,
    structure: readonly StructureNode[] | undefined,
  ): Observable<unknown> {
    if (!structure) return of(null);

    return this.api.get<ApiStructureNode[]>(`/projects/${projectId}/structure`).pipe(
      switchMap((current) => {
        const plan = new StructurePlan(projectId, structure, current);

        const conflicts = plan.conflicts();
        if (conflicts.length) {
          return throwError(() => new ApiError(400, 'BAD_REQUEST', `${conflicts.join(' ; ')}.`));
        }

        const calls = [
          ...plan.leafDeletions().map((call) => this.api.delete(call)),
          ...plan.budgetDecreases().map(({ path, budget }) => this.api.patch(path, { budget })),
          ...plan.saves().map((save) => defer(() => this.saveNode(save, plan))),
          ...plan.parentDeletions().map((call) => this.api.delete(call)),
        ];

        return calls.length ? concat(...calls).pipe(last(undefined, null)) : of(null);
      }),
    );
  }

  /** Crée ou modifie un nœud ; un nœud créé reçoit son identifiant serveur. */
  private saveNode(save: StructureSave, plan: StructurePlan): Observable<unknown> {
    const request = plan.request(save);
    if (!request.create) return this.api.patch(request.path, request.body);

    return this.api
      .post<{ readonly id: string }>(request.path, request.body)
      .pipe(tap((created) => plan.remember(save.node.id, created.id)));
  }

  // -------------------------------------------------------------------------
  // Workflow
  // -------------------------------------------------------------------------

  transition(
    _tenantId: string,
    id: string,
    _revision: number,
    status: ProjectStatus,
    reason: string,
  ): Observable<PortfolioRecord> {
    return this.api.get<ApiProjectDetail>(`/projects/${id}`).pipe(
      switchMap((detail) => {
        const call = transitionCall(id, statusOf(detail), status, reason.trim());
        if (!call) {
          return throwError(
            () => new ApiError(400, 'BAD_REQUEST', 'Ce changement d’état n’est pas autorisé.'),
          );
        }
        return this.api.post<ApiProjectDetail>(call.path, call.body);
      }),
      switchMap(() => this.loadRecord(id)),
    );
  }

  remove(_tenantId: string, id: string): Observable<void> {
    return this.api.delete(`/projects/${id}`);
  }

  transitions(status: ProjectStatus): readonly ProjectStatus[] {
    return API_PROJECT_TRANSITIONS[status];
  }
}

/** Projets proposés dans le sélecteur de l'en-tête et références utilisées. */
function toDirectory(records: readonly PortfolioRecord[]): ProjectDirectory {
  return {
    projects: records.map(
      ({ id, name, code, startDate, endDate, currency, budget, structure, status }) => ({
        id,
        name,
        code,
        startDate,
        endDate,
        currency,
        budget,
        structure,
        archived: status === 'archived',
      }),
    ),
    referenceIds: [
      ...new Set(
        records.flatMap((item) => [...item.zoneIds, ...item.partnerIds, ...item.fundingIds]),
      ),
    ],
  };
}
