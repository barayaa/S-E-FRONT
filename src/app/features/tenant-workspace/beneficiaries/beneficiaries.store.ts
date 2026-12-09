import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ProjectStore } from '../projects/project.store';
import { BENEFICIARIES_REPOSITORY } from './beneficiaries.repository';
import type {
  Beneficiary,
  BeneficiaryInput,
  BeneficiaryService,
  BeneficiaryStatus,
} from './beneficiaries.model';
const LOCATION_TYPES: readonly string[] = ['country', 'region', 'commune', 'office'];
@Injectable()
export class BeneficiariesStore {
  readonly projects = inject(ProjectStore);
  readonly context = this.projects.context;
  private readonly repository = inject(BENEFICIARIES_REPOSITORY);
  private readonly data = signal<{ key: string; beneficiaries: readonly Beneficiary[] } | null>(
    null,
  );
  readonly error = signal('');
  readonly key = computed(
    () =>
      `${this.context.organization()?.id}/${this.context.activeProject()?.id}/${this.context.user()?.id}/${this.can('read')}`,
  );
  readonly beneficiaries = computed(() =>
    this.data()?.key === this.key() && this.can('read') ? (this.data()?.beneficiaries ?? []) : [],
  );
  readonly locations = computed(() =>
    this.projects.admin
      .references()
      .filter((item) => item.active && LOCATION_TYPES.includes(item.type)),
  );
  can(action: string): boolean {
    return (
      this.projects.admin.can('module.M08.read') && this.projects.admin.can(`module.M08.${action}`)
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
      this.data.set({ key: this.key(), beneficiaries: this.repository.read() });
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Impossible de charger le registre.');
    }
  }
  save(id: string | null, revision: number, input: BeneficiaryInput): Beneficiary {
    const result = this.repository.save(id, revision, input);
    this.refresh();
    return result;
  }
  changeStatus(item: Beneficiary, status: BeneficiaryStatus, reason: string): void {
    this.repository.changeStatus(item.id, item.revision, status, reason);
    this.refresh();
  }
  saveService(item: Beneficiary, input: Omit<BeneficiaryService, 'id'>): void {
    this.repository.saveService(item.id, item.revision, input);
    this.refresh();
  }
  removeService(item: Beneficiary, serviceId: string): void {
    this.repository.removeService(item.id, item.revision, serviceId);
    this.refresh();
  }
}
