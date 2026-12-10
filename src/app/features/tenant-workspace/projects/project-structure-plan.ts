import type { ApiStructureNode } from './project-api.model';
import type { StructureLevel, StructureNode } from './project-structure';

/** Nœud à créer ou à modifier, avec son rang parmi ses frères. */
export interface StructureSave {
  readonly node: StructureNode;
  readonly sortOrder: number;
}

export interface StructureRequest {
  readonly create: boolean;
  readonly path: string;
  readonly body: object;
}

export interface BudgetDecrease {
  readonly path: string;
  readonly budget: number;
}

const API_LEVEL: Record<StructureLevel, ApiStructureNode['level']> = {
  axis: 'AXIS',
  component: 'COMPONENT',
  subcomponent: 'SUBCOMPONENT',
};

const RESOURCE: Record<StructureLevel, string> = {
  axis: 'axes',
  component: 'components',
  subcomponent: 'subcomponents',
};

/** Les niveaux du haut vers le bas : les parents existent avant leurs enfants. */
const TOP_DOWN: readonly StructureLevel[] = ['axis', 'component', 'subcomponent'];

/**
 * Compare la structure saisie à celle du serveur et produit les appels à faire.
 * Les identifiants des nœuds créés sont retenus au fil des appels, pour rattacher
 * les enfants à leur parent tout juste créé.
 */
export class StructurePlan {
  private readonly current: ReadonlyMap<string, ApiStructureNode>;
  private readonly serverIds = new Map<string, string>();

  constructor(
    private readonly projectId: string,
    private readonly wanted: readonly StructureNode[],
    current: readonly ApiStructureNode[],
  ) {
    this.current = new Map(current.map((node) => [node.id, node]));
  }

  // -------------------------------------------------------------------------
  // Contrôles
  // -------------------------------------------------------------------------

  /** Déplacements que le serveur ne sait pas faire (voir B52). */
  conflicts(): string[] {
    const issues: string[] = [];

    for (const node of this.wanted) {
      const existing = this.current.get(node.id);
      if (!existing) continue;

      const parentChanged = (existing.parentId ?? '') !== node.parentId;
      if (node.level === 'subcomponent' && parentChanged) {
        issues.push(`${node.code} : une sous-composante ne peut pas changer de composante`);
      }
      if (node.level === 'component' && parentChanged && !node.parentId) {
        issues.push(`${node.code} : une composante ne peut pas être détachée de son axe`);
      }
    }

    return issues;
  }

  // -------------------------------------------------------------------------
  // Étapes
  // -------------------------------------------------------------------------

  /** Nœuds retirés de la saisie, des feuilles vers les axes. */
  deletions(): string[] {
    const kept = new Set(this.wanted.map((node) => node.id));
    const removed = [...this.current.values()].filter((node) => !kept.has(node.id));

    return [...TOP_DOWN]
      .reverse()
      .flatMap((level) =>
        removed
          .filter((node) => node.level === API_LEVEL[level])
          .map((node) => `/${RESOURCE[level]}/${node.id}`),
      );
  }

  /** Baisses de budget, appliquées d'abord aux enfants. */
  budgetDecreases(): BudgetDecrease[] {
    const levels: readonly StructureLevel[] = ['subcomponent', 'component'];

    return levels.flatMap((level) =>
      this.wanted
        .filter((node) => node.level === level)
        .filter((node) => {
          const existing = this.current.get(node.id);
          return !!existing && node.budget < (existing.budget ?? 0);
        })
        .map((node) => ({ path: `/${RESOURCE[level]}/${node.id}`, budget: node.budget })),
    );
  }

  /** Créations et modifications, des axes vers les sous-composantes ; inchangés exclus. */
  saves(): StructureSave[] {
    return TOP_DOWN.flatMap((level) =>
      this.wanted
        .filter((node) => node.level === level)
        .map((node) => ({ node, sortOrder: this.siblingRank(node) }))
        .filter((save) => this.changed(save)),
    );
  }

  // -------------------------------------------------------------------------
  // Requêtes
  // -------------------------------------------------------------------------

  /** À appeler au moment de l'envoi : le parent a pu être créé juste avant. */
  request(save: StructureSave): StructureRequest {
    const { node, sortOrder } = save;
    const create = !this.current.has(node.id);
    const base = { code: node.code, name: node.title, sortOrder };

    if (node.level === 'axis') {
      return create
        ? { create, path: `/projects/${this.projectId}/axes`, body: base }
        : { create, path: `/axes/${node.id}`, body: base };
    }

    if (node.level === 'component') {
      const body = { ...base, budget: node.budget, axisId: this.serverId(node.parentId) };
      return create
        ? { create, path: `/projects/${this.projectId}/components`, body }
        : { create, path: `/components/${node.id}`, body };
    }

    const body = { ...base, budget: node.budget };
    return create
      ? { create, path: `/components/${this.serverId(node.parentId)}/subcomponents`, body }
      : { create, path: `/subcomponents/${node.id}`, body };
  }

  remember(localId: string, serverId: string): void {
    this.serverIds.set(localId, serverId);
  }

  // -------------------------------------------------------------------------
  // Outils
  // -------------------------------------------------------------------------

  private serverId(localId: string): string | null {
    if (!localId) return null;
    return this.serverIds.get(localId) ?? localId;
  }

  private siblingRank(node: StructureNode): number {
    return this.wanted
      .filter((item) => item.level === node.level && item.parentId === node.parentId)
      .indexOf(node);
  }

  private changed({ node, sortOrder }: StructureSave): boolean {
    const existing = this.current.get(node.id);
    if (!existing) return true;

    return (
      (existing.code ?? '') !== node.code ||
      existing.name !== node.title ||
      existing.sortOrder !== sortOrder ||
      (existing.parentId ?? '') !== node.parentId ||
      (node.level !== 'axis' && (existing.budget ?? 0) !== node.budget)
    );
  }
}
