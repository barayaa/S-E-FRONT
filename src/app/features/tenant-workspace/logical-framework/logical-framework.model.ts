export const RESULT_LEVELS = [
  {
    code: 'impact',
    label: 'Impact',
    plural: 'Impacts',
    prompt: 'Quel changement durable visez-vous ?',
  },
  {
    code: 'outcome',
    label: 'Effet',
    plural: 'Effets',
    prompt: 'Quel changement de situation ou de pratique est attendu ?',
  },
  {
    code: 'result',
    label: 'Résultat',
    plural: 'Résultats',
    prompt: 'Quel résultat concret permettra d’obtenir cet effet ?',
  },
  {
    code: 'output',
    label: 'Produit',
    plural: 'Produits',
    prompt: 'Quel bien ou service sera livré ?',
  },
  {
    code: 'activity',
    label: 'Activité',
    plural: 'Activités',
    prompt: 'Quelle action permettra de produire ce livrable ?',
  },
] as const;
export type ResultLevel = (typeof RESULT_LEVELS)[number]['code'];
export type FrameworkStatus = 'draft' | 'in_review' | 'approved';
export const FRAMEWORK_STATUSES: Record<FrameworkStatus, string> = {
  draft: 'Brouillon',
  in_review: 'En validation',
  approved: 'Approuvé',
};
export interface ResultNodeInput {
  readonly level: ResultLevel;
  readonly parentId: string;
  readonly title: string;
  readonly description: string;
  readonly assumptions: string;
  readonly risks: string;
  readonly verificationSources: string;
  /** Élément de la structure du projet (axe, composante ou sous-composante) auquel ce résultat se rattache ; vide si aucun. */
  readonly structureId?: string;
}
export interface ResultNode extends ResultNodeInput {
  readonly id: string;
  readonly indicatorIds: readonly string[];
}
export interface CausalLink {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  readonly rationale: string;
}
export interface FrameworkEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}
export interface LogicalFramework {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly version: number;
  readonly revision: number;
  readonly status: FrameworkStatus;
  readonly basedOnId: string;
  readonly overallObjective: string;
  readonly specificObjectives: readonly string[];
  readonly nodes: readonly ResultNode[];
  readonly links: readonly CausalLink[];
  readonly history: readonly FrameworkEvent[];
  readonly createdAt: string;
  readonly updatedAt: string;
}
export function resultLevelRank(level: ResultLevel): number {
  return RESULT_LEVELS.findIndex((item) => item.code === level);
}
/** Parentage causal : enfant -> parent. Les liens libres utilisent le même sens. */
export function validateResultGraph(
  nodes: readonly ResultNode[],
  links: readonly CausalLink[],
): void {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  if (byId.size !== nodes.length) throw new Error('Deux éléments portent le même identifiant.');
  for (const node of nodes) {
    if (!RESULT_LEVELS.some((level) => level.code === node.level))
      throw new Error('Niveau de résultat inconnu.');
    const parent = byId.get(node.parentId);
    if (node.parentId && (!parent || resultLevelRank(parent.level) >= resultLevelRank(node.level)))
      throw new Error('Rattachez cet élément à un niveau supérieur de la chaîne de résultats.');
    if (!node.parentId && node.level !== 'impact')
      throw new Error('Rattachez cet élément à un parent. Seul un impact peut être à la racine.');
  }
  const edges = new Map(
    nodes.map((node) => [node.id, node.parentId ? [node.parentId] : ([] as string[])]),
  );
  const pairs = new Set<string>();
  for (const link of links) {
    if (link.fromId === link.toId || !byId.has(link.fromId) || !byId.has(link.toId))
      throw new Error('Un lien doit relier deux éléments différents de ce cadre.');
    const key = `${link.fromId}/${link.toId}`;
    if (pairs.has(key) || byId.get(link.fromId)?.parentId === link.toId)
      throw new Error('Ce lien existe déjà dans la chaîne de résultats.');
    pairs.add(key);
    edges.get(link.fromId)!.push(link.toId);
  }
  const active = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): void => {
    if (active.has(id))
      throw new Error('Ce lien créerait une boucle dans la théorie du changement.');
    if (visited.has(id)) return;
    active.add(id);
    edges.get(id)?.forEach(visit);
    active.delete(id);
    visited.add(id);
  };
  nodes.forEach((node) => visit(node.id));
}
