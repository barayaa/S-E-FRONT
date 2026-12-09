import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { IconName } from '../../shared/components/icon/icon.component';

export interface WorkspaceModule {
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly icon: IconName;
  readonly category: 'base' | 'complementary';
}
export const STRUCTURE_LEVELS = {
  axis: 'Axe',
  component: 'Composante',
  subcomponent: 'Sous-composante',
} as const;
export type StructureLevel = keyof typeof STRUCTURE_LEVELS;
/** Structure budgétaire d'un projet : axe (facultatif) > composante > sous-composante. Le budget est l'enveloppe allouée à l'élément, sous-éléments inclus. */
export interface StructureNode {
  readonly id: string;
  readonly level: StructureLevel;
  readonly parentId: string;
  readonly code: string;
  readonly title: string;
  readonly budget: number;
  readonly responsibleId: string;
}
export interface WorkspaceProject {
  readonly id: string;
  readonly name: string;
  readonly code?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly archived?: boolean;
  readonly currency?: string;
  readonly budget?: number;
  readonly structure?: readonly StructureNode[];
}
export interface WorkspaceOrganization {
  readonly projects: readonly WorkspaceProject[];
  readonly id: string;
  readonly name: string;
  readonly acronym: string;
  readonly country: string;
  readonly active: boolean;
  readonly environmentReady: boolean;
  readonly license: {
    readonly reference: string;
    readonly label: string;
    readonly valid: boolean;
    readonly startDate: string;
    readonly endDate: string;
  } | null;
  readonly modules: readonly WorkspaceModule[];
}
export interface WorkspaceSnapshot {
  readonly user: {
    readonly phone?: string;
    readonly jobTitle?: string;
    readonly id: string;
    readonly email: string;
    readonly name: string;
    readonly roleLabel: string;
  };
  readonly organizations: readonly WorkspaceOrganization[];
}
/** Projection en lecture seule ; les contrats HTTP et appartenances restent à harmoniser. */
export interface TenantWorkspaceSource {
  load(): Observable<WorkspaceSnapshot>;
}
export const TENANT_WORKSPACE_SOURCE = new InjectionToken<TenantWorkspaceSource>(
  'TenantWorkspaceSource',
);
