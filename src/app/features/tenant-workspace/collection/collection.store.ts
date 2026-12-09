import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ProjectStore } from '../projects/project.store';
import { COLLECTION_REPOSITORY } from './collection.repository';
import type {
  Campaign,
  CampaignInput,
  CollectionData,
  CollectionForm,
  FormInput,
  Submission,
} from './collection.model';
const EMPTY: CollectionData = { forms: [], campaigns: [], submissions: [] };
@Injectable()
export class CollectionStore {
  readonly projects = inject(ProjectStore);
  readonly context = this.projects.context;
  private readonly repository = inject(COLLECTION_REPOSITORY);
  private readonly data = signal<{ key: string; value: CollectionData } | null>(null);
  readonly error = signal('');
  readonly key = computed(
    () =>
      `${this.context.organization()?.id}/${this.context.activeProject()?.id}/${this.context.user()?.id}/${this.can('read')}`,
  );
  private readonly current = computed(() =>
    this.data()?.key === this.key() && this.can('read') ? (this.data()?.value ?? EMPTY) : EMPTY,
  );
  readonly forms = computed(() => this.current().forms);
  readonly campaigns = computed(() => this.current().campaigns);
  readonly submissions = computed(() => this.current().submissions);
  can(action: string): boolean {
    return (
      this.projects.admin.can('module.M04.read') && this.projects.admin.can(`module.M04.${action}`)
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
      this.error.set(error instanceof Error ? error.message : 'Impossible de charger la collecte.');
    }
  }
  people(): readonly { id: string; name: string; status: string }[] {
    return this.projects.admin.modulePeople('M04');
  }
  saveForm(item: CollectionForm | null, input: FormInput): CollectionForm {
    const result = this.repository.saveForm(item?.id ?? null, item?.revision ?? 0, input);
    this.refresh();
    return result;
  }
  publishForm(item: CollectionForm): void {
    this.repository.publishForm(item.id, item.revision);
    this.refresh();
  }
  newVersion(item: CollectionForm): CollectionForm {
    const result = this.repository.newVersion(item.id);
    this.refresh();
    return result;
  }
  saveCampaign(item: Campaign | null, input: CampaignInput): Campaign {
    const result = this.repository.saveCampaign(item?.id ?? null, item?.revision ?? 0, input);
    this.refresh();
    return result;
  }
  submit(
    campaignId: string,
    agentId: string,
    date: string,
    answers: Readonly<Record<string, string>>,
  ): Submission {
    const result = this.repository.submit(campaignId, agentId, date, answers);
    this.refresh();
    return result;
  }
  decide(item: Submission, decision: 'validated' | 'rejected', comment: string): void {
    this.repository.decide(item.id, item.revision, decision, comment);
    this.refresh();
  }
}
