import { Injectable, inject } from '@angular/core';
import {
  catchError,
  concat,
  forkJoin,
  last,
  map,
  of,
  switchMap,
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
import type {
  ApiComponent,
  ApiObjective,
  ApiProjectDetail,
  ApiProjectListItem,
  ApiProjectPartner,
  ApiProjectZone,
  ApiSubcomponent,
} from './project-api.model';
import {
  API_PROJECT_TRANSITIONS,
  toCreateRequest,
  toPartners,
  toPortfolioRecord,
  toProjectFields,
  toZones,
  transitionCall,
  unsupportedFields,
  type ProjectParts,
} from './project-api.mapper';
import type { PortfolioSnapshot, ProjectDirectory, ProjectRepository } from './project.repository';

/**
 * Portefeuille servi par le backend S&E (module M1). Le contrôle des droits, des
 * transitions et des versions reste côté serveur : ce dépôt traduit et relaie.
 */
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

  /**
   * Une fiche complète demande plusieurs appels (détail, zones, partenaires, structure).
   * À remplacer par un endpoint agrégé si le portefeuille grossit : retour à faire au backend.
   */
  private loadRecord(projectId: string): Observable<PortfolioRecord> {
    const base = `/projects/${projectId}`;

    return forkJoin({
      detail: this.api.get<ApiProjectDetail>(base),
      zones: this.api.get<ApiProjectZone[]>(`${base}/zones`),
      partners: this.api.get<ApiProjectPartner[]>(`${base}/partners`),
      components: this.api.get<ApiComponent[]>(`${base}/components`),
      team: this.details.getTeam(projectId).pipe(catchError(() => of([]))),
      calendar: this.details.getCalendar(projectId).pipe(catchError(() => of([]))),
    }).pipe(
      switchMap((parts) =>
        this.loadSubcomponents(parts.components).pipe(
          map((subcomponents): ProjectParts => ({ ...parts, subcomponents })),
        ),
      ),
      map(toPortfolioRecord),
    );
  }

  private loadSubcomponents(components: readonly ApiComponent[]): Observable<ApiSubcomponent[]> {
    if (!components.length) return of([]);

    return forkJoin(
      components.map((component) =>
        this.api.get<ApiSubcomponent[]>(`/components/${component.id}/subcomponents`),
      ),
    ).pipe(map((lists) => lists.flat()));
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
          this.syncGeneralObjective(id, input.objective),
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
   * Le backend stocke l'objectif général deux fois : `generalObjective` et une entrée
   * GENERAL de la liste `objectives` (exigée pour la soumission). On garde les deux alignés.
   */
  private syncGeneralObjective(projectId: string, objective: string): Observable<unknown> {
    const text = objective.trim();
    if (!text) return of(null);

    return this.api.get<ApiObjective[]>(`/projects/${projectId}/objectives`).pipe(
      switchMap((objectives) => {
        const general = objectives.find((item) => item.type === 'GENERAL');
        if (!general) {
          return this.api.post(`/projects/${projectId}/objectives`, { type: 'GENERAL', text });
        }
        return general.text === text
          ? of(null)
          : this.api.patch(`/objectives/${general.id}`, { text });
      }),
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
   * Crée les composantes et sous-composantes nouvelles et renomme les existantes.
   * Le backend ne permet pas de supprimer une composante : une suppression est refusée.
   * `structure` absent signifie « structure inchangée ».
   */
  private syncStructure(
    projectId: string,
    structure: readonly StructureNode[] | undefined,
  ): Observable<unknown> {
    if (!structure) return of(null);

    return this.api.get<ApiComponent[]>(`/projects/${projectId}/components`).pipe(
      switchMap((components) =>
        this.loadSubcomponents(components).pipe(
          map((subcomponents) => ({ components, subcomponents })),
        ),
      ),
      switchMap(({ components, subcomponents }) => {
        const existing = new Set([...components, ...subcomponents].map((item) => item.id));
        const kept = new Set(structure.map((node) => node.id));
        if ([...existing].some((nodeId) => !kept.has(nodeId))) {
          return throwError(
            () =>
              new ApiError(
                400,
                'BAD_REQUEST',
                'Le serveur ne permet pas encore de supprimer une composante ou une sous-composante.',
              ),
          );
        }

        const requests = structure
          .filter((node) => node.level === 'component')
          .map((component) => this.saveComponent(projectId, component, structure, existing));

        return requests.length ? concat(...requests).pipe(last(undefined, null)) : of(null);
      }),
    );
  }

  private saveComponent(
    projectId: string,
    component: StructureNode,
    structure: readonly StructureNode[],
    existing: ReadonlySet<string>,
  ): Observable<unknown> {
    const body = { code: component.code, name: component.title };
    const saved$ = existing.has(component.id)
      ? this.api.patch<ApiComponent>(`/components/${component.id}`, body)
      : this.api.post<ApiComponent>(`/projects/${projectId}/components`, body);

    return saved$.pipe(
      switchMap((saved) => {
        const children = structure
          .filter((node) => node.level === 'subcomponent' && node.parentId === component.id)
          .map((child) => {
            const childBody = { code: child.code, name: child.title };
            return existing.has(child.id)
              ? this.api.patch(`/subcomponents/${child.id}`, childBody)
              : this.api.post(`/components/${saved.id}/subcomponents`, childBody);
          });

        return children.length ? concat(...children).pipe(last(undefined, null)) : of(null);
      }),
    );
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
      map((detail) =>
        toPortfolioRecord({ detail, zones: [], partners: [], components: [], subcomponents: [] }),
      ),
      switchMap((current) => {
        const call = transitionCall(id, current.status, status, reason.trim());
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
