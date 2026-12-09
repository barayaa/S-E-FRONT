import {
  STRUCTURE_LEVELS,
  type StructureLevel,
  type StructureNode,
} from '../../../core/models/tenant-workspace';
export { STRUCTURE_LEVELS, type StructureLevel, type StructureNode };
const CODE = /^[A-Z0-9][A-Z0-9._-]{0,19}$/;
export const structureChildren = (
  structure: readonly StructureNode[],
  parentId: string,
): readonly StructureNode[] => structure.filter((node) => node.parentId === parentId);
/** Identifiant de l'élément et de tous ses descendants. */
export function structureDescendantIds(
  structure: readonly StructureNode[],
  id: string,
): readonly string[] {
  return [
    id,
    ...structureChildren(structure, id).flatMap((child) =>
      structureDescendantIds(structure, child.id),
    ),
  ];
}
/** Libellé court « C1 · Titre » ; vide si l'identifiant n'existe plus. */
export function structureLabel(
  structure: readonly StructureNode[] | undefined,
  id: string | undefined,
): string {
  const node = structure?.find((item) => item.id === id);
  return node ? `${node.code} · ${node.title}` : '';
}
/** Chemin « Axe 1 / Composante 1.1 / Sous-composante 1.1.1 » en codes. */
export function structurePath(
  structure: readonly StructureNode[] | undefined,
  id: string | undefined,
): string {
  const names: string[] = [];
  let node = structure?.find((item) => item.id === id);
  while (node) {
    names.unshift(node.code);
    node = structure?.find((item) => item.id === node!.parentId);
  }
  return names.join(' / ');
}
/** Éléments dans l'ordre d'affichage (parents avant enfants), avec leur profondeur. */
export function structureOrdered(
  structure: readonly StructureNode[] | undefined,
): readonly { readonly node: StructureNode; readonly depth: number }[] {
  const list = structure ?? [];
  const walk = (parentId: string, depth: number): { node: StructureNode; depth: number }[] =>
    structureChildren(list, parentId).flatMap((node) => [
      { node, depth },
      ...walk(node.id, depth + 1),
    ]);
  return walk('', 0);
}
/** Budget alloué aux enfants directs d'un élément (ou à la racine si parentId vaut ''). */
export const structureAllocated = (structure: readonly StructureNode[], parentId: string): number =>
  structureChildren(structure, parentId).reduce((sum, node) => sum + node.budget, 0);
/** Contrôles bloquants de la structure ; lève une erreur en français. */
export function validateStructure(
  structure: readonly StructureNode[],
  projectBudget: number,
): void {
  const fail = (message: string): never => {
    throw new Error(message);
  };
  if (structure.length > 200) fail('La structure est limitée à 200 éléments.');
  const byId = new Map(structure.map((node) => [node.id, node]));
  if (byId.size !== structure.length)
    fail('Deux éléments de la structure portent le même identifiant.');
  const codes = new Set<string>();
  const hasAxes = structure.some((node) => node.level === 'axis');
  for (const node of structure) {
    if (!Object.hasOwn(STRUCTURE_LEVELS, node.level)) fail('Niveau de structure inconnu.');
    const code = node.code.trim().toUpperCase();
    if (!CODE.test(code) || node.code !== code)
      fail(
        `Code invalide « ${node.code} » : 1 à 20 lettres majuscules, chiffres, points ou tirets.`,
      );
    if (codes.has(code)) fail(`Le code « ${code} » est utilisé deux fois dans la structure.`);
    codes.add(code);
    if (node.title.trim().length < 3 || node.title.length > 160)
      fail(`${code} : l’intitulé doit comporter de 3 à 160 caractères.`);
    if (!Number.isFinite(node.budget) || node.budget < 0 || node.budget > 1e15)
      fail(`${code} : le budget doit être positif ou nul.`);
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (node.parentId && !parent) fail(`${code} : l’élément parent n’existe pas.`);
    if (node.level === 'axis' && node.parentId) fail(`${code} : un axe est de niveau supérieur.`);
    if (node.level === 'component' && (hasAxes ? parent?.level !== 'axis' : !!node.parentId))
      fail(
        `${code} : une composante se rattache à un axe (si le projet en comporte) ou au projet.`,
      );
    if (node.level === 'subcomponent' && parent?.level !== 'component')
      fail(`${code} : une sous-composante se rattache à une composante.`);
  }
  const money = (value: number): string =>
    new Intl.NumberFormat('fr', { maximumFractionDigits: 2 }).format(value);
  if (structureAllocated(structure, '') > projectBudget + 0.005)
    fail(
      `Les budgets de premier niveau (${money(structureAllocated(structure, ''))}) dépassent le budget du projet (${money(projectBudget)}).`,
    );
  for (const node of structure) {
    const allocated = structureAllocated(structure, node.id);
    if (allocated > node.budget + 0.005)
      fail(
        `${node.code} : les budgets de ses sous-éléments (${money(allocated)}) dépassent son budget (${money(node.budget)}).`,
      );
  }
}
