import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { catchError, map, of, type Subscription } from 'rxjs';
import { apiNumber } from '../../../../core/models/api-response';
import { ApiClient } from '../../../../core/services/api-client';
import { BreakdownBarsComponent } from '../charts/breakdown-bars/breakdown-bars.component';
import {
  StatusDonutComponent,
  type StatusSlice,
} from '../charts/status-donut/status-donut.component';
import type { BreakdownBar } from '../dashboard/project-dashboard.model';

export interface SynthesisActivity {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: string;
  readonly blocked: boolean;
  readonly budget: number;
  readonly spent: number;
  readonly plannedQuantity: number | null;
  readonly achievedQuantity: number;
  readonly unit: string | null;
  readonly physicalRate: number;
}

export interface SynthesisNode {
  readonly level: 'AXIS' | 'COMPONENT' | 'SUBCOMPONENT';
  readonly id: string | null;
  readonly code: string;
  readonly name: string;
  readonly budget: number;
  readonly spent: number;
  readonly financialRate: number;
  readonly physicalRate: number;
  readonly activities: number;
  readonly completed: number;
  readonly children: readonly SynthesisNode[];
  readonly items: readonly SynthesisActivity[];
}

export interface ProjectSynthesis {
  readonly currency: string;
  readonly budget: number;
  readonly spent: number;
  readonly received: number;
  readonly financialRate: number;
  readonly physicalRate: number;
  readonly axes: readonly SynthesisNode[];
  readonly components: readonly SynthesisNode[];
  readonly timeline: readonly { date: string; spent: number; received: number }[];
}

const STATUS: Record<string, { label: string; tone: string }> = {
  PLANIFIEE: { label: 'Planifiée', tone: 'muted' },
  EN_COURS: { label: 'En cours', tone: 'info' },
  ACHEVEE: { label: 'Achevée', tone: 'success' },
  SUSPENDUE: { label: 'Suspendue', tone: 'warning' },
  ANNULEE: { label: 'Annulée', tone: 'muted' },
};
const PALETTE = ['#1f5fd6', '#0f9d8a', '#f59e0b', '#8b5cf6', '#e11d48', '#0ea5e9'];

const n = (value: unknown): number => apiNumber(value) ?? 0;
function toActivity(item: SynthesisActivity): SynthesisActivity {
  return {
    ...item,
    budget: n(item.budget),
    spent: n(item.spent),
    plannedQuantity: apiNumber(item.plannedQuantity),
    achievedQuantity: n(item.achievedQuantity),
    physicalRate: n(item.physicalRate),
  };
}
function toNode(item: SynthesisNode): SynthesisNode {
  return {
    ...item,
    budget: n(item.budget),
    spent: n(item.spent),
    financialRate: n(item.financialRate),
    physicalRate: n(item.physicalRate),
    children: item.children.map(toNode),
    items: item.items.map(toActivity),
  };
}

/**
 * Synthèse d'exécution du projet pour la décision : par axe, composante et sous-composante,
 * le budget consommé face aux réalisations physiques, la répartition des dépenses et leur
 * rythme face aux fonds reçus, puis le détail par activité.
 */
@Component({
  selector: 'binov-execution-synthesis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreakdownBarsComponent, StatusDonutComponent],
  templateUrl: './project-synthesis.component.html',
  styleUrl: './project-synthesis.component.scss',
})
export class ExecutionSynthesisComponent {
  readonly projectId = input.required<string>();
  /** compact : un panneau du tableau de bord ; full : la page Synthèse, en vues. */
  readonly mode = input<'compact' | 'full'>('full');
  /** Vue affichée : choisie par la page Synthèse, qui porte un seul niveau d'onglets. */
  readonly view = input<'cards' | 'charts' | 'detail'>('cards');
  /** Change à chaque « Actualiser » de la page pour relire les chiffres. */
  readonly reloadKey = input(0);
  /** Remonte les chiffres à la page : une seule source pour les chiffres clés. */
  readonly loaded = output<ProjectSynthesis | null>();
  private readonly api = inject(ApiClient);
  private request?: Subscription;

  readonly data = signal<ProjectSynthesis | null>(null);
  readonly failed = signal(false);
  readonly open = signal<ReadonlySet<string>>(new Set());

  constructor() {
    effect(() => {
      const id = this.projectId();
      this.reloadKey();
      untracked(() => this.load(id));
    });
  }

  private load(projectId: string): void {
    this.request?.unsubscribe();
    this.data.set(null);
    this.failed.set(false);
    this.loaded.emit(null);
    this.request = this.api
      .get<ProjectSynthesis>(`/projects/${projectId}/synthesis`)
      .pipe(
        map((value) => ({
          ...value,
          budget: n(value.budget),
          spent: n(value.spent),
          received: n(value.received),
          financialRate: n(value.financialRate),
          physicalRate: n(value.physicalRate),
          axes: value.axes.map(toNode),
          components: value.components.map(toNode),
          timeline: value.timeline.map((point) => ({
            date: point.date,
            spent: n(point.spent),
            received: n(point.received),
          })),
        })),
        catchError(() => {
          this.failed.set(true);
          return of(null);
        }),
      )
      .subscribe((value) => {
        this.data.set(value);
        this.loaded.emit(value);
        // Composantes dépliées d'office.
        if (value) this.open.set(new Set(value.components.map((item) => this.key(item))));
      });
  }

  // Lecture ----------------------------------------------------------------------------

  /** Écart entre consommation financière et avancement physique, en points. */
  readonly gap = computed(() => {
    const value = this.data();
    return value ? Math.round(value.financialRate - value.physicalRate) : 0;
  });

  readonly subcomponentBars = computed<readonly BreakdownBar[]>(() =>
    (this.data()?.components ?? []).flatMap((component) =>
      component.children.length
        ? component.children.map((sub) => ({
            key: sub.code,
            label: `${sub.code} · ${sub.name}`,
            planned: sub.budget,
            spent: sub.spent,
          }))
        : [
            {
              key: component.code,
              label: `${component.code} · ${component.name}`,
              planned: component.budget,
              spent: component.spent,
            },
          ],
    ),
  );

  readonly spendingSlices = computed<readonly StatusSlice[]>(() =>
    (this.data()?.components ?? [])
      .filter((component) => component.spent > 0)
      .map((component, index) => ({
        key: component.code,
        label: `${component.code} · ${component.name}`,
        value: Math.round(component.spent),
        color: PALETTE[index % PALETTE.length]!,
      })),
  );

  /** Courbes cumulées (dépenses, fonds reçus) en coordonnées SVG 600 × 200. */
  readonly curve = computed(() => {
    const points = this.data()?.timeline ?? [];
    if (points.length < 2) return null;
    const max = Math.max(...points.map((point) => Math.max(point.spent, point.received)), 1);
    const x = (index: number) => 40 + (index / (points.length - 1)) * 545;
    const y = (value: number) => 180 - (value / max) * 160;
    const step = (key: 'spent' | 'received') =>
      points
        .map((point, index) => {
          const previous = index ? y(points[index - 1]![key]) : y(point[key]);
          return `${index ? `L${x(index)},${previous} ` : `M${x(index)},${previous} `}L${x(index)},${y(point[key])}`;
        })
        .join(' ');
    const ticks = [0, 0.5, 1].map((ratio) => ({
      y: y(max * ratio),
      label: this.short(max * ratio),
    }));
    const labels = points.map((point, index) => ({
      x: x(index),
      text: point.date.slice(8, 10) + '/' + point.date.slice(5, 7),
    }));
    const spentArea = `${step('spent')} L${x(points.length - 1)},180 L${x(0)},180 Z`;
    return { spent: step('spent'), received: step('received'), spentArea, ticks, labels };
  });

  key(node: SynthesisNode): string {
    return `${node.level}:${node.id ?? node.code}`;
  }

  toggle(node: SynthesisNode): void {
    const next = new Set(this.open());
    const key = this.key(node);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.open.set(next);
  }

  status(code: string): { label: string; tone: string } {
    return STATUS[code] ?? { label: code, tone: 'muted' };
  }

  /** Ton d'un taux de consommation au regard de l'avancement physique. */
  tone(node: {
    financialRate?: number;
    physicalRate: number;
    budget: number;
    spent: number;
  }): string {
    const financial = node.financialRate ?? (node.budget ? (node.spent / node.budget) * 100 : 0);
    if (financial > 100) return 'danger';
    if (financial - node.physicalRate > 25) return 'warning';
    return 'ok';
  }

  rate(spent: number, budget: number): number {
    return budget ? Math.round((spent / budget) * 1000) / 10 : 0;
  }

  money(value: number): string {
    return Math.round(value).toLocaleString('fr-FR');
  }

  short(value: number): string {
    if (value >= 1_000_000)
      return `${(value / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} M`;
    if (value >= 1_000) return `${Math.round(value / 1_000)} k`;
    return `${Math.round(value)}`;
  }

  pct(value: number): string {
    return value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  }

  width(value: number): number {
    return Math.max(0, Math.min(100, value));
  }
}
