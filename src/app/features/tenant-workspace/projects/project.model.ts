import type { StructureNode } from './project-structure';

export type PortfolioKind = 'project' | 'program';

/**
 * Statuts affichés. Le backend en produit six (voir `project-api.mapper.ts`) ;
 * `planned` et `archived` ne sont plus attribués mais restent lisibles.
 */
export type ProjectStatus =
  | 'draft'
  | 'submitted'
  | 'approved'
  | 'planned'
  | 'active'
  | 'on_hold'
  | 'completed'
  | 'archived';

export const PROJECT_STATUSES: Record<ProjectStatus, string> = {
  draft: 'Brouillon',
  submitted: 'Soumis',
  approved: 'Approuvé',
  planned: 'Planifié',
  active: 'En cours',
  on_hold: 'En pause',
  completed: 'Clôturé',
  archived: 'Archivé',
};

export interface ProjectMilestone {
  readonly title: string;
  readonly date: string;
}
export interface ProjectInformation {
  readonly kind: PortfolioKind;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly objective: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly programId: string;
  readonly zoneIds: readonly string[];
  readonly sectorIds: readonly string[];
  readonly partnerIds: readonly string[];
  readonly fundingIds: readonly string[];
  readonly budget: number;
  readonly currency: string;
  readonly beneficiaryTarget: number;
  readonly leaderId: string;
  readonly teamIds: readonly string[];
  readonly milestones: readonly ProjectMilestone[];
  /** Axes, composantes et sous-composantes budgétées. Absent de la saisie : la structure existante est conservée. */
  readonly structure?: readonly StructureNode[];
}
export interface ProjectEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
  readonly changes: readonly string[];
}
export interface PortfolioRecord extends Omit<ProjectInformation, 'structure'> {
  readonly structure: readonly StructureNode[];
  readonly id: string;
  readonly tenantId: string;
  readonly status: ProjectStatus;
  readonly revision: number;
  /** Vide si le projet n'a jamais été soumis (condition de suppression, B27). */
  readonly submittedAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly history: readonly ProjectEvent[];
}
