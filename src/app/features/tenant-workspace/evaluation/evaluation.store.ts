import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ProjectStore } from '../projects/project.store';
import { EVALUATION_REPOSITORY } from './evaluation.repository';
import type {
  EvaluationAssessment,
  EvaluationPlan,
  EvaluationStatus,
  ProjectEvaluation,
  Recommendation,
} from './evaluation.model';
@Injectable()
export class EvaluationStore {
  readonly projects = inject(ProjectStore);
  readonly context = this.projects.context;
  private readonly repository = inject(EVALUATION_REPOSITORY);
  private readonly data = signal<{ key: string; evaluations: readonly ProjectEvaluation[] } | null>(
    null,
  );
  readonly error = signal('');
  readonly key = computed(
    () =>
      `${this.context.organization()?.id}/${this.context.activeProject()?.id}/${this.context.user()?.id}/${this.can('read')}`,
  );
  readonly evaluations = computed(() =>
    this.data()?.key === this.key() && this.can('read') ? (this.data()?.evaluations ?? []) : [],
  );
  readonly people = computed(() => this.projects.admin.modulePeople('M07'));
  can(action: string): boolean {
    return (
      this.projects.admin.can('module.M07.read') && this.projects.admin.can(`module.M07.${action}`)
    );
  }
  constructor() {
    effect(() => {
      this.key();
      untracked(() => this.refresh());
    });
  }
  refresh(): void {
    this.data.set(null);
    this.error.set('');
    if (!this.context.activeProject() || !this.can('read')) return;
    try {
      this.data.set({ key: this.key(), evaluations: this.repository.read() });
    } catch (error: unknown) {
      this.error.set(
        error instanceof Error ? error.message : 'Impossible de charger les évaluations.',
      );
    }
  }
  savePlan(
    id: string | null,
    revision: number,
    input: EvaluationPlan,
    reason: string,
  ): ProjectEvaluation {
    const result = this.repository.savePlan(id, revision, input, reason);
    this.refresh();
    return result;
  }
  saveAssessment(item: ProjectEvaluation, input: EvaluationAssessment): void {
    this.repository.saveAssessment(item.id, item.revision, input);
    this.refresh();
  }
  changeStatus(item: ProjectEvaluation, status: EvaluationStatus, comment: string): void {
    this.repository.changeStatus(item.id, item.revision, status, comment);
    this.refresh();
  }
  saveRecommendation(item: ProjectEvaluation, input: Recommendation): void {
    this.repository.saveRecommendation(item.id, item.revision, input);
    this.refresh();
  }
  removeRecommendation(item: ProjectEvaluation, recommendationId: string): void {
    this.repository.removeRecommendation(item.id, item.revision, recommendationId);
    this.refresh();
  }
}
