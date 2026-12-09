import {
  Injectable,
  computed,
  effect,
  inject,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { ProjectStore } from '../projects/project.store';
import { EXECUTION_REPOSITORY } from '../execution/execution.repository';
import type { StructureNode } from '../projects/project-structure';
import { FINANCE_REPOSITORY } from './finance.repository';
import { lineFigures } from './finance.calculations';
import type {
  BudgetLine,
  BudgetLineInput,
  Commitment,
  CommitmentInput,
  CommitmentStatus,
  Expense,
  ExpenseInput,
  FinanceData,
  Funder,
  FunderInput,
  LineFigures,
} from './finance.model';
const EMPTY: FinanceData = { funders: [], lines: [], commitments: [], expenses: [] };
@Injectable()
export class FinanceStore {
  readonly projects = inject(ProjectStore);
  readonly context = this.projects.context;
  private readonly repository = inject(FINANCE_REPOSITORY);
  private readonly execution = inject(EXECUTION_REPOSITORY);
  private readonly loaded = signal<{ key: string; data: FinanceData } | null>(null);
  readonly error = signal('');
  readonly key = computed(
    () =>
      `${this.context.organization()?.id}/${this.context.activeProject()?.id}/${this.context.user()?.id}/${this.can('read')}`,
  );
  readonly data: Signal<FinanceData> = computed(() =>
    this.loaded()?.key === this.key() && this.can('read') ? (this.loaded()?.data ?? EMPTY) : EMPTY,
  );
  readonly structure: Signal<readonly StructureNode[]> = computed(
    () => this.context.activeProject()?.structure ?? [],
  );
  readonly currency: Signal<string> = computed(
    () => this.context.activeProject()?.currency ?? 'XOF',
  );
  can(action: string): boolean {
    return (
      this.projects.admin.can('module.M05.read') && this.projects.admin.can(`module.M05.${action}`)
    );
  }
  constructor() {
    effect(() => {
      this.key();
      untracked(() => this.refresh());
    });
  }
  refresh(): void {
    this.loaded.set(null);
    this.error.set('');
    if (!this.context.activeProject() || !this.can('read')) return;
    try {
      this.loaded.set({ key: this.key(), data: this.repository.read() });
    } catch (error: unknown) {
      this.error.set(
        error instanceof Error ? error.message : 'Impossible de charger le budget et les finances.',
      );
    }
  }
  private readonly figuresByLine = computed(() => {
    const data = this.data();
    return new Map(
      data.lines.map(
        (line) => [line.id, lineFigures(line, data.commitments, data.expenses)] as const,
      ),
    );
  });
  figures(lineId: string): LineFigures {
    return (
      this.figuresByLine().get(lineId) ?? {
        budget: 0,
        committed: 0,
        spent: 0,
        pending: 0,
        available: 0,
        rate: null,
      }
    );
  }
  private readonly references = computed(() => {
    const admin = this.projects.admin;
    return [...admin.references(), ...admin.projectReferences()].filter(
      (item) => item.type === 'funding',
    );
  });
  funderName(funder: Funder): string {
    return (
      this.references().find((item) => item.id === funder.referenceId)?.name ?? 'Bailleur supprimé'
    );
  }
  fundingReferences(): readonly { id: string; name: string }[] {
    const seen = new Set<string>();
    return this.references()
      .filter((item) => item.active && !seen.has(item.id) && !!seen.add(item.id))
      .map(({ id, name }) => ({ id, name }));
  }
  activities(): readonly { id: string; code: string; name: string }[] {
    try {
      return this.execution.read().map(({ id, code, name }) => ({ id, code, name }));
    } catch {
      return [];
    }
  }
  lineLabel(id: string): string {
    const line = this.data().lines.find((item) => item.id === id);
    return line ? `${line.code} · ${line.label}` : 'Ligne supprimée';
  }
  saveFunder(id: string | null, revision: number, input: FunderInput): Funder {
    const result = this.repository.saveFunder(id, revision, input);
    this.refresh();
    return result;
  }
  saveLine(
    id: string | null,
    revision: number,
    input: BudgetLineInput,
    reason: string,
  ): BudgetLine {
    const result = this.repository.saveLine(id, revision, input, reason);
    this.refresh();
    return result;
  }
  reallocate(from: string, to: string, amount: number, reason: string): void {
    this.repository.reallocate(from, to, amount, reason);
    this.refresh();
  }
  saveCommitment(id: string | null, revision: number, input: CommitmentInput): Commitment {
    const result = this.repository.saveCommitment(id, revision, input);
    this.refresh();
    return result;
  }
  setCommitmentStatus(
    id: string,
    revision: number,
    status: CommitmentStatus,
    reason: string,
  ): void {
    this.repository.setCommitmentStatus(id, revision, status, reason);
    this.refresh();
  }
  saveExpense(id: string | null, revision: number, input: ExpenseInput): Expense {
    const result = this.repository.saveExpense(id, revision, input);
    this.refresh();
    return result;
  }
  decideExpense(
    id: string,
    revision: number,
    decision: 'validated' | 'rejected',
    comment: string,
  ): void {
    this.repository.decideExpense(id, revision, decision, comment);
    this.refresh();
  }
}
