import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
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

/** Tableau hiérarchique de la structure budgétaire, avec l'exécution rattachée si elle est disponible. */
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
      return {
        node,
        depth,
        children,
        rest: node.budget - children,
        planned,
        spent,
        ratio:
          node.budget > 0
            ? Math.min(100, Math.round((spent / node.budget) * 100))
            : spent > 0
              ? 100
              : 0,
        over: spent > node.budget + 0.005,
      };
    });
  });
  readonly allocated = computed(() => structureAllocated(this.structure(), ''));
  money(value: number): string {
    return `${new Intl.NumberFormat('fr', { maximumFractionDigits: 2 }).format(value)} ${this.currency()}`;
  }
  person(id: string): string {
    return id ? this.store.person(id) : '';
  }
}
