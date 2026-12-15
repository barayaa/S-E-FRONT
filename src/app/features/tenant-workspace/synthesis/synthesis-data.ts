// Données et calculs communs aux pages de synthèse (projet et composante).
// Une seule source : GET /projects/{id}/synthesis. Les pages ne recalculent rien d'autre.

import { map, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import type { ApiClient } from '../../../core/services/api-client';
import type {
  ProjectSynthesis as BaseSynthesis,
  SynthesisActivity,
  SynthesisNode,
} from '../home/project-synthesis/project-synthesis.component';

export type { SynthesisActivity, SynthesisNode };

/** Un document relié à une activité (et donc à sa sous-composante et sa composante). */
export interface SynthesisDocument {
  readonly id: string;
  readonly title: string;
  readonly category: string | null;
  readonly createdAt: string;
  readonly activityId: string;
  readonly subcomponentId: string;
  readonly componentId: string;
  /** D'où vient le lien : ACTIVITE, DEPENSE (devis) ou REALISATION (pièce d'avancement). */
  readonly source: 'ACTIVITE' | 'DEPENSE' | 'REALISATION';
}

export const DOCUMENT_SOURCES: Record<SynthesisDocument['source'], string> = {
  ACTIVITE: 'Pièce de l’activité',
  DEPENSE: 'Devis de dépense',
  REALISATION: 'Preuve de réalisation',
};

export type ProjectSynthesis = BaseSynthesis & { readonly documents: readonly SynthesisDocument[] };

/** Au-delà de cet écart (en points) entre dépense et réalisation, on alerte. */
export const GAP_ALERT = 25;

export const ACTIVITY_STATUS: Record<string, string> = {
  PLANIFIEE: 'Planifiée',
  EN_COURS: 'En cours',
  ACHEVEE: 'Achevée',
  SUSPENDUE: 'Suspendue',
  ANNULEE: 'Annulée',
};

/** Une activité avec sa composante et sa sous-composante. */
export interface ActivityRow extends SynthesisActivity {
  readonly componentKey: string;
  readonly group: string;
}

export interface ActivityGroup {
  readonly title: string;
  readonly items: readonly ActivityRow[];
}

export interface Alert {
  readonly level: 'high' | 'medium';
  readonly detail: string;
  readonly activity: ActivityRow;
}

// Chargement ------------------------------------------------------------------------------

export function loadSynthesis(api: ApiClient, projectId: string): Observable<ProjectSynthesis> {
  return api.get<ProjectSynthesis>(`/projects/${projectId}/synthesis`).pipe(map(normalize));
}

/** Nombre de documents par composante. */
export function documentCounts(documents: readonly SynthesisDocument[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const doc of documents) counts.set(doc.componentId, (counts.get(doc.componentId) ?? 0) + 1);
  return counts;
}

export function nodeKey(node: SynthesisNode): string {
  return node.id ?? node.code;
}

/** Les activités d'une composante, regroupées par sous-composante. */
export function activityGroups(component: SynthesisNode): ActivityGroup[] {
  const componentKey = nodeKey(component);
  const groups = component.children
    .filter((sub) => sub.items.length)
    .map((sub) => ({
      title: `${sub.code} · ${sub.name}`,
      items: sub.items.map((item) => ({ ...item, componentKey, group: sub.code })),
    }));
  if (component.items.length) {
    groups.push({
      title: 'Rattachées à la composante',
      items: component.items.map((item) => ({ ...item, componentKey, group: '' })),
    });
  }
  return groups;
}

/** Ce qui demande une décision, les plus graves d'abord. */
export function alertsOf(components: readonly SynthesisNode[]): Alert[] {
  const alerts: Alert[] = [];
  for (const activity of components.flatMap(activityGroups).flatMap((g) => g.items)) {
    const spent = Math.round(spentRate(activity));
    const done = Math.round(activity.physicalRate);
    if (activity.blocked) {
      alerts.push({ level: 'high', detail: 'Activité bloquée', activity });
    } else if (spent > 100) {
      alerts.push({ level: 'high', detail: `Budget dépassé : ${spent} %`, activity });
    } else if (spent - done > GAP_ALERT) {
      alerts.push({ level: 'medium', detail: `Dépensé ${spent} %, réalisé ${done} %`, activity });
    }
  }
  return alerts.sort((a, b) => (a.level === b.level ? 0 : a.level === 'high' ? -1 : 1));
}

// Calculs ---------------------------------------------------------------------------------

export function isAlert(node: { financialRate: number; physicalRate: number }): boolean {
  return node.financialRate > 100 || node.financialRate - node.physicalRate > GAP_ALERT;
}

export function spentRate(activity: SynthesisActivity): number {
  return activity.budget ? (activity.spent / activity.budget) * 100 : 0;
}

/** Coût par unité : prévu (budget ÷ cible) et réel (dépensé ÷ réalisé). */
export function unitCost(activity: SynthesisActivity): { planned: number; actual: number } | null {
  if (!activity.plannedQuantity || !activity.achievedQuantity) return null;
  return {
    planned: activity.budget / activity.plannedQuantity,
    actual: activity.spent / activity.achievedQuantity,
  };
}

export function activityStatus(activity: SynthesisActivity): string {
  if (activity.blocked) return 'Bloquée';
  return ACTIVITY_STATUS[activity.status] ?? activity.status;
}

// Formats ---------------------------------------------------------------------------------

/** Montant court : 211,4 M. */
export function money(value: number): string {
  return new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 }).format(
    value,
  );
}

export function count(value: number): string {
  return value.toLocaleString('fr-FR', { maximumFractionDigits: 0 });
}

export function pct(value: number): string {
  return `${count(value)} %`;
}

/** Largeur d'une barre, bornée entre 0 et 100 %. */
export function width(value: number | null): number {
  return Math.max(0, Math.min(100, value ?? 0));
}

// Normalisation : l'API renvoie des montants en chaîne ou en nombre ------------------------

const n = (value: unknown): number => apiNumber(value) ?? 0;

function normalize(value: ProjectSynthesis): ProjectSynthesis {
  return {
    ...value,
    budget: n(value.budget),
    spent: n(value.spent),
    received: n(value.received),
    financialRate: n(value.financialRate),
    physicalRate: n(value.physicalRate),
    axes: value.axes.map(normalizeNode),
    components: value.components.map(normalizeNode),
    documents: value.documents ?? [],
  };
}

function normalizeNode(node: SynthesisNode): SynthesisNode {
  return {
    ...node,
    budget: n(node.budget),
    spent: n(node.spent),
    financialRate: n(node.financialRate),
    physicalRate: n(node.physicalRate),
    children: node.children.map(normalizeNode),
    items: node.items.map((item) => ({
      ...item,
      budget: n(item.budget),
      spent: n(item.spent),
      plannedQuantity: apiNumber(item.plannedQuantity),
      achievedQuantity: n(item.achievedQuantity),
      physicalRate: n(item.physicalRate),
    })),
  };
}
