import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import {
  structureAllocated,
  structureChildren,
  structureDescendantIds,
  structureOrdered,
  validateStructure,
  STRUCTURE_LEVELS,
  type StructureLevel,
  type StructureNode,
} from '../project-structure';

/** Éditeur d'arbre budgétaire : axe (facultatif) > composante > sous-composante. */
@Component({
  selector: 'binov-project-structure-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-structure-editor.component.html',
  styleUrl: './project-structure-editor.scss',
})
export class ProjectStructureEditorComponent {
  readonly nodes = input.required<readonly StructureNode[]>();
  readonly budget = input(0);
  readonly currency = input('XOF');
  readonly people = input<readonly { readonly id: string; readonly name: string }[]>([]);
  readonly nodesChange = output<readonly StructureNode[]>();
  readonly levels = STRUCTURE_LEVELS;
  readonly pending = signal('');
  readonly rows = computed(() =>
    structureOrdered(this.nodes()).map(({ node, depth }) => ({
      node,
      depth,
      rest: this.rest(node),
      children: structureChildren(this.nodes(), node.id).length,
    })),
  );
  readonly hasAxes = computed(() => this.nodes().some((node) => node.level === 'axis'));
  readonly allocated = computed(() => structureAllocated(this.nodes(), ''));
  readonly remaining = computed(() => this.budget() - this.allocated());
  readonly problem = computed(() => {
    try {
      validateStructure(this.nodes(), this.budget());
      return '';
    } catch (error: unknown) {
      return error instanceof Error ? error.message : 'Structure invalide.';
    }
  });
  money(value: number): string {
    return `${new Intl.NumberFormat('fr', { maximumFractionDigits: 2 }).format(value)} ${this.currency()}`;
  }
  /** Parent budgété d'un élément : son enveloppe, pour ne pas se perdre en saisissant. */
  parentOf(node: StructureNode): StructureNode | null {
    const parent = node.parentId ? this.nodes().find((item) => item.id === node.parentId) : null;
    return parent && parent.budget > 0 ? parent : null;
  }
  rest(node: StructureNode): number {
    return node.budget - structureAllocated(this.nodes(), node.id);
  }
  private nextCode(level: StructureLevel, parent?: StructureNode): string {
    const digits = parent?.code.replace(/^[A-Z]+/, '') ?? '';
    const letter = level === 'axis' ? 'A' : level === 'component' ? 'C' : 'S';
    const used = new Set(this.nodes().map((node) => node.code));
    for (let n = 1; ; n++) {
      const code = level === 'axis' || !digits ? `${letter}${n}` : `${letter}${digits}.${n}`;
      if (!used.has(code)) return code;
    }
  }
  add(level: StructureLevel, parentId = ''): void {
    const list = [...this.nodes()];
    const parent = list.find((node) => node.id === parentId);
    if (list.length >= 200) return;
    const code = this.nextCode(level, parent);
    const id = crypto.randomUUID();
    const next =
      level === 'axis' && !this.hasAxes()
        ? list.map((node) =>
            node.level === 'component' && !node.parentId ? { ...node, parentId: id } : node,
          )
        : list;
    this.nodesChange.emit([
      ...next,
      { id, level, parentId, code, title: '', budget: 0, responsibleId: '' },
    ]);
  }
  canAdd(level: StructureLevel): boolean {
    return level !== 'component' || !this.hasAxes();
  }
  patch(
    id: string,
    change: Partial<Pick<StructureNode, 'code' | 'title' | 'budget' | 'responsibleId'>>,
  ): void {
    this.nodesChange.emit(
      this.nodes().map((node) => (node.id === id ? { ...node, ...change } : node)),
    );
  }
  setBudget(id: string, raw: string): void {
    const value = Number(raw);
    this.patch(id, { budget: raw === '' || !Number.isFinite(value) ? 0 : value });
  }
  setCode(id: string, raw: string): void {
    this.patch(id, { code: raw.trim().toUpperCase() });
  }
  descendants(id: string): number {
    return structureDescendantIds(this.nodes(), id).length - 1;
  }
  remove(id: string): void {
    const gone = new Set(structureDescendantIds(this.nodes(), id));
    this.pending.set('');
    this.nodesChange.emit(this.nodes().filter((node) => !gone.has(node.id)));
  }
}
