import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ProjectStore } from '../projects/project.store';
import { EXECUTION_REPOSITORY } from './execution.repository';
import type {
  ActivityMilestone,
  ActivityPlan,
  ActivityTracking,
  ExecutionActivity,
} from './execution.model';
@Injectable()
export class ExecutionStore {
  readonly projects = inject(ProjectStore);
  readonly context = this.projects.context;
  private readonly repository = inject(EXECUTION_REPOSITORY);
  private readonly data = signal<{ key: string; activities: readonly ExecutionActivity[] } | null>(
    null,
  );
  readonly error = signal('');
  readonly key = computed(
    () =>
      `${this.context.organization()?.id}/${this.context.activeProject()?.id}/${this.context.user()?.id}/${this.can('read')}`,
  );
  readonly activities = computed(() =>
    this.data()?.key === this.key() && this.can('read') ? (this.data()?.activities ?? []) : [],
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
    this.data.set(null);
    this.error.set('');
    if (!this.context.activeProject() || !this.can('read')) return;
    try {
      this.data.set({ key: this.key(), activities: this.repository.read() });
    } catch (error: unknown) {
      this.error.set(
        error instanceof Error ? error.message : 'Impossible de charger les activités.',
      );
    }
  }
  savePlan(
    id: string | null,
    revision: number,
    input: ActivityPlan,
    reason: string,
  ): ExecutionActivity {
    const result = this.repository.savePlan(id, revision, input, reason);
    this.refresh();
    return result;
  }
  saveTracking(item: ExecutionActivity, input: ActivityTracking): void {
    this.repository.saveTracking(item.id, item.revision, input);
    this.refresh();
  }
  frameworkActivities(): readonly { readonly id: string; readonly title: string }[] {
    return this.repository.frameworkActivities();
  }
  saveMilestones(item: ExecutionActivity, milestones: readonly ActivityMilestone[]): void {
    this.repository.saveMilestones(item.id, item.revision, milestones);
    this.refresh();
  }
  validate(item: ExecutionActivity, decision: 'validated' | 'rejected', comment: string): void {
    this.repository.validate(item.id, item.revision, decision, comment);
    this.refresh();
  }
}
