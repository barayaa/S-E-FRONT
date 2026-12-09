import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ProjectStore } from '../projects/project.store';
import { RISKS_REPOSITORY } from './risks.repository';
import type { Incident, IncidentInput, Risk, RiskData, RiskInput } from './risks.model';
const EMPTY: RiskData = { risks: [], incidents: [] };
@Injectable()
export class RisksStore {
  readonly projects = inject(ProjectStore);
  readonly context = this.projects.context;
  private readonly repository = inject(RISKS_REPOSITORY);
  private readonly data = signal<{ key: string; value: RiskData } | null>(null);
  readonly error = signal('');
  readonly key = computed(
    () =>
      `${this.context.organization()?.id}/${this.context.activeProject()?.id}/${this.context.user()?.id}/${this.can('read')}`,
  );
  private readonly current = computed(() =>
    this.data()?.key === this.key() && this.can('read') ? (this.data()?.value ?? EMPTY) : EMPTY,
  );
  readonly risks = computed(() => this.current().risks);
  readonly incidents = computed(() => this.current().incidents);
  can(action: string): boolean {
    return (
      this.projects.admin.can('module.M09.read') && this.projects.admin.can(`module.M09.${action}`)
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
      this.data.set({ key: this.key(), value: this.repository.read() });
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Impossible de charger les risques.');
    }
  }
  people(): readonly { id: string; name: string; status: string }[] {
    return this.projects.admin.modulePeople('M09');
  }
  saveRisk(item: Risk | null, input: RiskInput, reason: string): Risk {
    const result = this.repository.saveRisk(item?.id ?? null, item?.revision ?? 0, input, reason);
    this.refresh();
    return result;
  }
  saveIncident(item: Incident | null, input: IncidentInput, reason: string): Incident {
    const result = this.repository.saveIncident(
      item?.id ?? null,
      item?.revision ?? 0,
      input,
      reason,
    );
    this.refresh();
    return result;
  }
}
