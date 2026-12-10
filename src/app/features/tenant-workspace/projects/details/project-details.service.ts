import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient } from '../../../../core/services/api-client';
import type {
  Activity,
  ActivityInput,
  Milestone,
  MilestoneInput,
  ApiHistoryEvent,
  BudgetLine,
  BudgetLineInput,
  ApiTeamMember,
  CalendarItem,
  TeamAssignment,
} from './project-details.model';

/**
 * Détails d'un projet (module M1) : équipe, historique, calendrier, lignes budgétaires,
 * activités et jalons. Chargés à l'ouverture de la fiche, jamais pour toute la liste.
 */
@Injectable({ providedIn: 'root' })
export class ProjectDetailsService {
  private readonly api = inject(ApiClient);

  // Équipe ------------------------------------------------------------------

  getTeam(projectId: string): Observable<ApiTeamMember[]> {
    return this.api.get<ApiTeamMember[]>(`/projects/${projectId}/team`);
  }

  assignTeamMember(projectId: string, assignment: TeamAssignment): Observable<ApiTeamMember> {
    return this.api.post<ApiTeamMember>(`/projects/${projectId}/team`, {
      userId: assignment.userId,
      roleLabel: assignment.roleLabel.trim() || null,
      startDate: assignment.startDate || null,
    });
  }

  /** Le backend historise l'affectation au lieu de la supprimer. */
  removeTeamMember(projectId: string, assignmentId: string): Observable<unknown> {
    return this.api.delete(`/projects/${projectId}/team/${assignmentId}`);
  }

  // Historique --------------------------------------------------------------

  getHistory(projectId: string): Observable<ApiHistoryEvent[]> {
    return this.api
      .all<ApiHistoryEvent>(`/projects/${projectId}/history`)
      .pipe(map((events) => events.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))));
  }

  // Calendrier --------------------------------------------------------------

  getCalendar(projectId: string): Observable<CalendarItem[]> {
    return this.api
      .get<CalendarItem[]>(`/projects/${projectId}/calendar`)
      .pipe(map((items) => [...items].sort((a, b) => a.startDate.localeCompare(b.startDate))));
  }

  /** Le calendrier est remplacé en bloc : on envoie la liste complète. */
  replaceCalendar(projectId: string, items: readonly CalendarItem[]): Observable<CalendarItem[]> {
    const body = {
      items: items.map((item, index) => ({
        label: item.label.trim(),
        description: item.description.trim() || null,
        startDate: item.startDate,
        endDate: item.endDate || item.startDate,
        milestone: item.milestone,
        sortOrder: index,
      })),
    };
    return this.api.put<CalendarItem[]>(`/projects/${projectId}/calendar`, body);
  }

  // Lignes budgétaires -------------------------------------------------------

  getBudgetLines(projectId: string): Observable<BudgetLine[]> {
    return this.api.get<BudgetLine[]>(`/projects/${projectId}/budget-lines`);
  }

  createBudgetLine(projectId: string, input: BudgetLineInput): Observable<BudgetLine> {
    return this.api.post<BudgetLine>(`/projects/${projectId}/budget-lines`, toBudgetBody(input));
  }

  updateBudgetLine(
    projectId: string,
    lineId: string,
    input: BudgetLineInput,
  ): Observable<BudgetLine> {
    return this.api.patch<BudgetLine>(
      `/projects/${projectId}/budget-lines/${lineId}`,
      toBudgetBody(input),
    );
  }

  // Activités ----------------------------------------------------------------

  getActivities(projectId: string): Observable<Activity[]> {
    return this.api.all<Activity>(`/projects/${projectId}/activities`);
  }

  createActivity(projectId: string, input: ActivityInput): Observable<Activity> {
    return this.api.post<Activity>('/activities', {
      projectId,
      subcomponentId: input.subcomponentId,
      ...toActivityBody(input),
    });
  }

  updateActivity(activityId: string, input: ActivityInput): Observable<Activity> {
    return this.api.patch<Activity>(`/activities/${activityId}`, toActivityBody(input));
  }

  completeActivity(activityId: string, comment: string): Observable<Activity> {
    return this.api.post<Activity>(`/activities/${activityId}/complete`, { comment });
  }

  cancelActivity(activityId: string, reason: string): Observable<Activity> {
    return this.api.post<Activity>(`/activities/${activityId}/cancel`, { reason });
  }

  // Jalons d'activité --------------------------------------------------------

  getMilestones(activityId: string): Observable<Milestone[]> {
    return this.api.get<Milestone[]>(`/activities/${activityId}/milestones`);
  }

  createMilestone(activityId: string, input: MilestoneInput): Observable<Milestone> {
    return this.api.post<Milestone>(`/activities/${activityId}/milestones`, toMilestoneBody(input));
  }

  completeMilestone(
    activityId: string,
    milestoneId: string,
    comment: string,
  ): Observable<Milestone> {
    return this.api.post<Milestone>(
      `/activities/${activityId}/milestones/${milestoneId}/complete`,
      { comment },
    );
  }

  deleteMilestone(activityId: string, milestoneId: string): Observable<unknown> {
    return this.api.delete(`/activities/${activityId}/milestones/${milestoneId}`);
  }
}

function toBudgetBody(input: BudgetLineInput) {
  return {
    code: input.code.trim() || null,
    label: input.label.trim(),
    plannedAmount: input.plannedAmount,
    committedAmount: input.committedAmount,
    actualAmount: input.actualAmount,
    currency: input.currency.trim().toUpperCase(),
    periodLabel: input.periodLabel.trim() || null,
  };
}

function toActivityBody(input: ActivityInput) {
  return {
    code: input.code.trim() || null,
    name: input.name.trim(),
    description: input.description.trim() || null,
    startDate: input.startDate || null,
    endDate: input.endDate || null,
    quantity: input.quantity,
    unit: input.unit.trim() || null,
    weight: input.weight,
    responsibleId: input.responsibleId || null,
    blocked: input.blocked,
    blockedReason: input.blocked ? input.blockedReason.trim() : null,
    // Le serveur ignore un montant absent : zéro est la seule façon d'effacer un budget.
    plannedBudgetAmount: input.plannedBudget ?? 0,
    plannedBudgetCurrency: input.currency,
  };
}

function toMilestoneBody(input: MilestoneInput) {
  return {
    title: input.title.trim(),
    plannedDate: input.plannedDate || null,
    deliverable: input.deliverable.trim() || null,
  };
}
