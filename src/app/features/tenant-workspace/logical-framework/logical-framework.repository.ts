import { InjectionToken } from '@angular/core';
import {
  type LogicalFramework,
  type ResultNodeInput,
  type CausalLink,
} from './logical-framework.model';
export interface LogicalFrameworkRepository {
  read(tenantId: string, projectId: string): readonly LogicalFramework[];
  create(tenantId: string, projectId: string, basedOnId: string, reason: string): LogicalFramework;
  saveObjectives(
    id: string,
    revision: number,
    objective: string,
    specifics: readonly string[],
  ): LogicalFramework;
  saveNode(
    id: string,
    revision: number,
    nodeId: string | null,
    input: ResultNodeInput,
  ): LogicalFramework;
  removeNode(id: string, revision: number, nodeId: string): LogicalFramework;
  addLink(id: string, revision: number, input: Omit<CausalLink, 'id'>): LogicalFramework;
  removeLink(id: string, revision: number, linkId: string): LogicalFramework;
  transition(
    id: string,
    revision: number,
    action: 'submit' | 'approve' | 'return',
    reason: string,
  ): LogicalFramework;
}
export const LOGICAL_FRAMEWORK_REPOSITORY = new InjectionToken<LogicalFrameworkRepository>(
  'LogicalFrameworkRepository',
);
