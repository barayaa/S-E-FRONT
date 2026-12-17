import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { EXECUTION_REPOSITORY } from '../../execution/execution.repository';
import type { ExecutionActivity } from '../../execution/execution.model';
import { ProjectStore } from '../project.store';
import {
  structureAllocated,
  structureDescendantIds,
  structureOrdered,
  STRUCTURE_LEVELS,
  type StructureNode,
} from '../project-structure';

/** Profondeur affichée d'un coup : axes seuls, jusqu'aux composantes, ou tout. */
type DisplayLevel = 0 | 1 | 2;

/**
 * Tableau hiérarchique de la structure budgétaire, une ligne par élément, repliable, avec
 * l'exécution rattachée si elle est disponible.
 */
@Component({
  selector: 'binov-project-structure-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-structure-view.component.html',
  styleUrl: './project-structure-view.scss',
})
export class ProjectStructureViewComponent {
  private readonly store = inject(ProjectStore);
  private readonly execution = inject(EXECUTION_REPOSITORY);

  readonly structure = input.required<readonly StructureNode[]>();
  readonly budget = input(0);
  readonly currency = input('XOF');
  readonly withExecution = input(false);

  readonly levels = STRUCTURE_LEVELS;

  readonly displayLevels: readonly { readonly value: DisplayLevel; readonly label: string }[] = [
    { value: 0, label: 'Axes' },
    { value: 1, label: 'Composantes' },
    { value: 2, label: 'Tout' },
  ];

  /** Éléments repliés : leurs descendants sont masqués. */
  readonly collapsed = signal<ReadonlySet<string>>(new Set());

  private readonly activities = computed<readonly ExecutionActivity[]>(() => {
    if (!this.withExecution()) return [];

    try {
      return this.execution.read();
    } catch {
      return [];
    }
  });

  readonly foreign = computed(
    () =>
      this.activities().filter(
        (activity) => activity.structureId && activity.currency !== this.currency(),
      ).length,
  );

  readonly rows = computed(() => {
    const list = this.structure();
    const activities = this.activities().filter(
      (activity) => activity.structureId && activity.currency === this.currency(),
    );

    return structureOrdered(list).map(({ node, depth }) => {
      const ids = new Set(structureDescendantIds(list, node.id));
      const linked = activities.filter((activity) => ids.has(activity.structureId!));
      const planned = linked.reduce((sum, activity) => sum + activity.budget, 0);
      const spent = linked.reduce((sum, activity) => sum + activity.spent, 0);
      const children = structureAllocated(list, node.id);
      const hasChildren = list.some((item) => item.parentId === node.id);

      return {
        node,
        depth,
        hasChildren,
        children,
        rest: node.budget - children,
        planned,
        spent,
        ratio: this.ratio(spent, node.budget),
        over: spent > node.budget + 0.005,
      };
    });
  });

  /** Lignes visibles : aucun ancêtre replié. */
  readonly visibleRows = computed(() => {
    const collapsed = this.collapsed();
    const byId = new Map(this.structure().map((node) => [node.id, node]));

    return this.rows().filter((row) => {
      let parentId = row.node.parentId;

      while (parentId) {
        if (collapsed.has(parentId)) return false;
        parentId = byId.get(parentId)?.parentId ?? '';
      }

      return true;
    });
  });

  /** Niveau actif du sélecteur, ou null si l'utilisateur a replié à la main. */
  readonly activeLevel = computed<DisplayLevel | null>(() => {
    const match = this.displayLevels.find((level) =>
      this.sameSet(this.collapsed(), this.collapsedFor(level.value)),
    );

    return match ? match.value : null;
  });

  readonly allocated = computed(() => structureAllocated(this.structure(), ''));

  toggle(id: string): void {
    const next = new Set(this.collapsed());

    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }

    this.collapsed.set(next);
  }

  showLevel(level: DisplayLevel): void {
    this.collapsed.set(this.collapsedFor(level));
  }

  amount(value: number): string {
    return new Intl.NumberFormat('fr', { maximumFractionDigits: 2 }).format(value);
  }

  person(id: string): string {
    return id ? this.store.person(id) : '';
  }

  /** Replie tous les éléments qui ont des enfants à la profondeur donnée. */
  private collapsedFor(level: DisplayLevel): ReadonlySet<string> {
    return new Set(
      this.rows()
        .filter((row) => row.hasChildren && row.depth >= level)
        .map((row) => row.node.id),
    );
  }

  private sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
    return a.size === b.size && [...a].every((id) => b.has(id));
  }

  private ratio(spent: number, budget: number): number {
    if (budget > 0) return Math.min(100, Math.round((spent / budget) * 100));

    return spent > 0 ? 100 : 0;
  }
}
