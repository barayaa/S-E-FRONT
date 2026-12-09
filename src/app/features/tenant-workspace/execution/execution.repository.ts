import { InjectionToken } from '@angular/core';
import {
  type ActivityMilestone,
  type ActivityPlan,
  type ActivityTracking,
  type ExecutionActivity,
} from './execution.model';
export interface ExecutionRepository {
  read(): readonly ExecutionActivity[];
  savePlan(
    id: string | null,
    revision: number,
    input: ActivityPlan,
    reason: string,
  ): ExecutionActivity;
  saveTracking(id: string, revision: number, input: ActivityTracking): ExecutionActivity;
  validate(
    id: string,
    revision: number,
    decision: 'validated' | 'rejected',
    comment: string,
  ): ExecutionActivity;
  saveMilestones(
    id: string,
    revision: number,
    milestones: readonly ActivityMilestone[],
  ): ExecutionActivity;
  frameworkActivities(): readonly { readonly id: string; readonly title: string }[];
}
export const EXECUTION_REPOSITORY = new InjectionToken<ExecutionRepository>('ExecutionRepository');
