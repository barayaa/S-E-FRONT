import type { StructureNode } from './project-structure';
import type { PortfolioRecord, ProjectInformation, ProjectStatus } from './project.model';
import type {
  ApiComponent,
  ApiCreateProjectRequest,
  ApiProjectDetail,
  ApiProjectFields,
  ApiProjectPartner,
  ApiProjectStatus,
  ApiProjectZone,
  ApiSubcomponent,
} from './project-api.model';
import { zoneInput, zoneKeyOf, type ApiZoneInput } from './project-zones';
import type { ApiTeamMember, CalendarItem } from './details/project-details.model';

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

export interface ProjectParts {
  readonly detail: ApiProjectDetail;
  readonly zones: readonly ApiProjectZone[];
  readonly partners: readonly ApiProjectPartner[];
  readonly components: readonly ApiComponent[];
  readonly subcomponents: readonly ApiSubcomponent[];
  /** Équipe et calendrier : absents si l'utilisateur n'a pas le droit de les lire. */
  readonly team?: readonly ApiTeamMember[];
  readonly calendar?: readonly CalendarItem[];
}

export function toPortfolioRecord(parts: ProjectParts): PortfolioRecord {
  const { detail } = parts;

  return {
    id: detail.id,
    tenantId: detail.organizationId,
    kind: 'project',
    code: detail.code,
    name: detail.name,
    description: detail.description ?? '',
    objective: detail.generalObjective ?? '',
    startDate: detail.startDate ?? '',
    endDate: detail.endDate ?? '',
    status: STATUS_FROM_API[detail.status] ?? 'draft',
    revision: detail.version,
    budget: detail.budget ?? 0,
    currency: detail.currency ?? 'XOF',
    beneficiaryTarget: detail.beneficiariesTarget ?? 0,
    leaderId: detail.managerId ?? '',
    zoneIds: parts.zones.map(zoneKeyOf).filter((key): key is string => !!key),
    partnerIds: parts.partners
      .filter((partner) => partner.active)
      .map((partner) => partner.partnerId),
    fundingIds: detail.donorId ? [detail.donorId] : [],
    structure: toStructure(parts.components, parts.subcomponents),
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,

    // Non gérés par le backend : voir docs/integration/BACKEND_TOPO.md.
    programId: '',
    sectorIds: [],
    teamIds: (parts.team ?? []).filter((member) => member.active).map((member) => member.userId),
    milestones: (parts.calendar ?? [])
      .filter((item) => item.milestone)
      .map((item) => ({ title: item.label, date: item.startDate })),
    history: [],
  };
}

/** Composantes et sous-composantes du backend, sans axe ni budget. */
export function toStructure(
  components: readonly ApiComponent[],
  subcomponents: readonly ApiSubcomponent[],
): StructureNode[] {
  const nodes: StructureNode[] = [];

  for (const component of [...components].sort((a, b) => a.sortOrder - b.sortOrder)) {
    nodes.push({
      id: component.id,
      level: 'component',
      parentId: '',
      code: component.code ?? '',
      title: component.name,
      budget: 0,
      responsibleId: '',
    });

    const children = subcomponents
      .filter((item) => item.componentId === component.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    for (const child of children) {
      nodes.push({
        id: child.id,
        level: 'subcomponent',
        parentId: component.id,
        code: child.code ?? '',
        title: child.name,
        budget: 0,
        responsibleId: '',
      });
    }
  }

  return nodes;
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
    // Le backend n'accepte qu'un bailleur principal par projet.
    donorId: input.fundingIds[0] ?? null,
    budget: input.budget,
    currency: input.currency,
    startDate: input.startDate,
    endDate: input.endDate,
    beneficiariesTarget: input.beneficiaryTarget,
    managerId: input.leaderId || null,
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
  const issues: string[] = [];

  if (input.kind === 'program') issues.push('les programmes');
  if (input.programId) issues.push('le rattachement à un programme');
  if (input.sectorIds.length) issues.push('les secteurs');
  if (input.fundingIds.length > 1) issues.push('plusieurs sources de financement');
  if (input.structure?.some((node) => node.level === 'axis')) issues.push('les axes');
  if (input.structure?.some((node) => node.budget > 0)) issues.push('le budget par composante');

  return issues;
}
