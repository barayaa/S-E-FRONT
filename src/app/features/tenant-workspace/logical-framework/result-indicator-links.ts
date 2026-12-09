import { Injectable, inject, signal } from '@angular/core';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
export interface ResultIndicatorLink {
  readonly tenantId: string;
  readonly projectId: string;
  readonly indicatorId: string;
  readonly frameworkId: string;
  readonly nodeId: string;
}
/** Propriétaire unique des associations ; ni M02 ni M03 ne recopient ces relations. */
@Injectable()
export class ResultIndicatorLinks {
  private readonly context = inject(TenantWorkspaceContext);
  private readonly data = signal<readonly ResultIndicatorLink[]>([]);
  read(tenantId: string, projectId: string): readonly ResultIndicatorLink[] {
    if (
      !this.context.canWork() ||
      tenantId !== this.context.organization()?.id ||
      projectId !== this.context.activeProject()?.id ||
      !['M02', 'M03'].some((code) => this.context.can(`module.${code}.read`))
    )
      return [];
    return this.data().filter((item) => item.tenantId === tenantId && item.projectId === projectId);
  }
  set(
    tenantId: string,
    projectId: string,
    indicatorId: string,
    frameworkId: string,
    nodeId: string,
  ): void {
    if (
      !this.context.can('module.M03.read') ||
      !['create', 'update'].some((action) => this.context.can(`module.M03.${action}`)) ||
      tenantId !== this.context.organization()?.id ||
      projectId !== this.context.activeProject()?.id
    )
      throw new Error('Rattachement non autorisé dans ce contexte.');
    this.data.update((items) => [
      ...items.filter(
        (item) =>
          !(
            item.tenantId === tenantId &&
            item.projectId === projectId &&
            item.indicatorId === indicatorId &&
            item.frameworkId === frameworkId
          ),
      ),
      ...(nodeId ? [{ tenantId, projectId, indicatorId, frameworkId, nodeId }] : []),
    ]);
  }
  copyVersion(tenantId: string, projectId: string, sourceId: string, targetId: string): void {
    if (
      !this.context.can('module.M02.create') ||
      tenantId !== this.context.organization()?.id ||
      projectId !== this.context.activeProject()?.id
    )
      throw new Error('Révision non autorisée.');
    const copies = this.read(tenantId, projectId)
      .filter((item) => item.frameworkId === sourceId)
      .map((item) => ({ ...item, frameworkId: targetId }));
    this.data.update((items) => [...items, ...copies]);
  }
}
