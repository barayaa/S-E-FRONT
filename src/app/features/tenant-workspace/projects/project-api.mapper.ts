import type { StructureNode } from './project-structure';
import type { PortfolioRecord, ProjectInformation, ProjectStatus } from './project.model';
import type {
  ApiCreateProjectRequest,
  ApiProjectDetail,
  ApiProjectFields,
  ApiProjectStatus,
  ApiStructureNode,
} from './project-api.model';
import { zoneInput, zoneKeyOf, type ApiZoneInput } from './project-zones';
import type { CalendarItem } from './details/project-details.model';

// ---------------------------------------------------------------------------
// Statuts et transitions
// ---------------------------------------------------------------------------

const STATUS_FROM_API: Record<ApiProjectStatus, ProjectStatus> = {
  EN_PREPARATION: 'draft',
  SOUMIS: 'submitted',
  APPROUVE: 'approved',
  EN_COURS: 'active',
  SUSPENDU: 'on_hold',
  CLOTURE: 'completed',
};

/** Workflow d'approbation imposé par le backend (ProjectService). */
export const API_PROJECT_TRANSITIONS: Record<ProjectStatus, readonly ProjectStatus[]> = {
  draft: ['submitted'],
  submitted: ['approved', 'draft'],
  approved: ['active'],
  active: ['on_hold', 'completed'],
  on_hold: ['active', 'completed'],
  planned: [],
  completed: [],
  archived: [],
};

export interface TransitionCall {
  readonly path: string;
  readonly body: object;
}

/** Route et corps de la requête correspondant à un changement d'état. */
export function transitionCall(
  projectId: string,
  from: ProjectStatus,
  to: ProjectStatus,
  reason: string,
): TransitionCall | null {
  const base = `/projects/${projectId}`;

  if (from === 'draft' && to === 'submitted') return { path: `${base}/submit`, body: {} };
  if (from === 'submitted' && to === 'approved') return { path: `${base}/approve`, body: {} };
  if (from === 'submitted' && to === 'draft') return { path: `${base}/return`, body: { reason } };
  if (from === 'approved' && to === 'active') return { path: `${base}/start`, body: {} };
  if (from === 'active' && to === 'on_hold') return { path: `${base}/suspend`, body: { reason } };
  if (from === 'on_hold' && to === 'active') return { path: `${base}/resume`, body: {} };
  if (to === 'completed') return { path: `${base}/close`, body: { note: reason } };

  return null;
}

// ---------------------------------------------------------------------------
// Lecture : backend -> front
// ---------------------------------------------------------------------------

/** Collections demandées avec la fiche : un seul appel au lieu de cinq (B3). */
export const PROJECT_EXPAND = 'zones,partners,structure,team';

export function statusOf(detail: ApiProjectDetail): ProjectStatus {
  return STATUS_FROM_API[detail.status] ?? 'draft';
}

/**
 * Fiche du portefeuille à partir du détail enrichi (`?expand=`). Le calendrier, servi
 * à part, fournit les jalons ; il est absent si l'utilisateur ne peut pas le lire.
 */
export function toPortfolioRecord(
  detail: ApiProjectDetail,
  calendar: readonly CalendarItem[] = [],
): PortfolioRecord {
  return {
    id: detail.id,
    tenantId: detail.organizationId,
    kind: detail.kind === 'PROGRAM' ? 'program' : 'project',
    code: detail.code,
    name: detail.name,
    description: detail.description ?? '',
    objective: detail.generalObjective ?? '',
    startDate: detail.startDate ?? '',
    endDate: detail.endDate ?? '',
    status: statusOf(detail),
    revision: detail.version,
    budget: detail.budget ?? 0,
    currency: detail.currency ?? 'XOF',
    beneficiaryTarget: detail.beneficiariesTarget ?? 0,
    leaderId: detail.managerId ?? '',
    programId: detail.programId ?? '',
    zoneIds: (detail.zones ?? []).map(zoneKeyOf).filter((key): key is string => !!key),
    sectorIds: [...(detail.sectorIds ?? [])],
    partnerIds: (detail.partners ?? [])
      .filter((partner) => partner.active)
      .map((partner) => partner.partnerId),
    fundingIds: fundingIdsOf(detail),
    structure: toStructure(detail.structure ?? []),
    teamIds: (detail.team ?? []).filter((member) => member.active).map((member) => member.userId),
    milestones: calendar
      .filter((item) => item.milestone)
      .map((item) => ({ title: item.label, date: item.startDate })),
    submittedAt: detail.submittedAt ?? '',
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
    history: [],
  };
}

/** Bailleurs du projet : le bailleur principal d'abord, puis les autres financements. */
function fundingIdsOf(detail: ApiProjectDetail): string[] {
  const donorIds = [
    ...(detail.donorId ? [detail.donorId] : []),
    ...(detail.fundings ?? []).map((funding) => funding.donorId),
  ];

  return [...new Set(donorIds)];
}

/**
 * Structure à plat du backend. Un axe n'a pas de budget côté serveur : on affiche
 * la somme de ses composantes, ce qui satisfait les contrôles du formulaire.
 */
export function toStructure(nodes: readonly ApiStructureNode[]): StructureNode[] {
  const sorted = [...nodes].sort((a, b) => a.sortOrder - b.sortOrder);

  const structure: StructureNode[] = sorted.map((node) => ({
    id: node.id,
    level: STRUCTURE_LEVEL_FROM_API[node.level],
    parentId: node.parentId ?? '',
    code: node.code ?? '',
    title: node.name,
    budget: node.budget ?? 0,
    responsibleId: '',
  }));

  return structure.map((node) =>
    node.level === 'axis' ? { ...node, budget: childrenBudget(structure, node.id) } : node,
  );
}

const STRUCTURE_LEVEL_FROM_API: Record<ApiStructureNode['level'], StructureNode['level']> = {
  AXIS: 'axis',
  COMPONENT: 'component',
  SUBCOMPONENT: 'subcomponent',
};

function childrenBudget(structure: readonly StructureNode[], parentId: string): number {
  return structure
    .filter((node) => node.parentId === parentId)
    .reduce((sum, node) => sum + node.budget, 0);
}

// ---------------------------------------------------------------------------
// Écriture : front -> backend
// ---------------------------------------------------------------------------

export function toProjectFields(input: ProjectInformation): ApiProjectFields {
  return {
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    description: input.description.trim(),
    generalObjective: input.objective.trim(),
    // Le premier bailleur reste le bailleur principal ; tous figurent dans les financements.
    donorId: input.fundingIds[0] ?? null,
    budget: input.budget,
    currency: input.currency,
    startDate: input.startDate,
    endDate: input.endDate,
    beneficiariesTarget: input.beneficiaryTarget,
    managerId: input.leaderId || null,
    kind: input.kind === 'program' ? 'PROGRAM' : 'PROJECT',
    programId: input.kind === 'project' && input.programId ? input.programId : null,
    sectorIds: [...input.sectorIds],
    fundings: input.fundingIds.map((donorId) => ({ donorId })),
  };
}

export function toCreateRequest(input: ProjectInformation): ApiCreateProjectRequest {
  return {
    ...toProjectFields(input),
    zones: toZones(input.zoneIds),
    objectives: input.objective.trim() ? [{ type: 'GENERAL', text: input.objective.trim() }] : [],
  };
}

export function toZones(zoneIds: readonly string[]): ApiZoneInput[] {
  return zoneIds.map(zoneInput);
}

export function toPartners(partnerIds: readonly string[]): { partnerId: string }[] {
  return partnerIds.map((partnerId) => ({ partnerId }));
}

/**
 * Éléments que le backend ne sait pas encore stocker. Ils sont signalés à
 * l'utilisateur plutôt qu'ignorés en silence.
 */
export function unsupportedFields(input: ProjectInformation): string[] {
  const structure = input.structure ?? [];
  const issues: string[] = [];

  // Le serveur ne porte pas de budget sur l'axe : il vaut la somme de ses composantes.
  const axisMismatch = structure.some(
    (node) =>
      node.level === 'axis' && Math.abs(node.budget - childrenBudget(structure, node.id)) > 0.005,
  );
  if (axisMismatch) {
    issues.push('un budget d’axe différent de la somme de ses composantes');
  }

  return issues;
}
