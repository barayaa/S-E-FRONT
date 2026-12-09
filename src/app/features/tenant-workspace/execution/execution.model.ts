export const ACTIVITY_STATUSES = {
  planned: 'Planifiée',
  in_progress: 'En cours',
  blocked: 'Bloquée',
  completed: 'Terminée',
} as const;
export type ActivityStatus = keyof typeof ACTIVITY_STATUSES;
export interface ActivityPlan {
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly responsibleId: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly budget: number;
  readonly currency: string;
  readonly frameworkNodeId: string;
  readonly structureId?: string;
}
export interface ActivityTracking {
  readonly status: ActivityStatus;
  readonly progress: number;
  readonly spent: number;
  readonly actualStart: string;
  readonly actualEnd: string;
  readonly correctiveAction: string;
  readonly notes: string;
  readonly evidenceUrl: string;
}
export const VALIDATION_STATES = {
  declared: 'Déclarée',
  validated: 'Validée',
  rejected: 'À corriger',
} as const;
export type ValidationState = keyof typeof VALIDATION_STATES;
export interface ActivityValidation {
  readonly state: ValidationState;
  readonly by: string;
  readonly date: string;
  readonly comment: string;
  readonly progress: number;
  readonly spent: number;
}
export const MILESTONE_KINDS = { milestone: 'Jalon', deliverable: 'Livrable' } as const;
export type MilestoneKind = keyof typeof MILESTONE_KINDS;
export interface ActivityMilestone {
  readonly id: string;
  readonly kind: MilestoneKind;
  readonly title: string;
  readonly dueDate: string;
  readonly doneDate: string;
}
export interface ActivityEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}
export interface ExecutionActivity extends ActivityPlan, ActivityTracking {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly initialStart: string;
  readonly initialEnd: string;
  readonly revision: number;
  readonly validation: ActivityValidation;
  readonly milestones: readonly ActivityMilestone[];
  readonly history: readonly ActivityEvent[];
}
export function validActivityDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
