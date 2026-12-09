import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ProjectStore } from '../projects/project.store';
import { DOCUMENTS_REPOSITORY } from './documents.repository';
import type { DocumentInput, LibraryDocument, VersionInput } from './documents.model';
@Injectable()
export class DocumentsStore {
  readonly projects = inject(ProjectStore);
  readonly context = this.projects.context;
  private readonly repository = inject(DOCUMENTS_REPOSITORY);
  private readonly data = signal<{ key: string; documents: readonly LibraryDocument[] } | null>(
    null,
  );
  readonly error = signal('');
  readonly key = computed(
    () =>
      `${this.context.organization()?.id}/${this.context.activeProject()?.id}/${this.context.user()?.id}/${this.can('read')}`,
  );
  readonly documents = computed(() =>
    this.data()?.key === this.key() && this.can('read') ? (this.data()?.documents ?? []) : [],
  );
  can(action: string): boolean {
    return (
      this.projects.admin.can('module.M10.read') && this.projects.admin.can(`module.M10.${action}`)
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
      this.data.set({ key: this.key(), documents: this.repository.read() });
    } catch (error: unknown) {
      this.error.set(
        error instanceof Error ? error.message : 'Impossible de charger les documents.',
      );
    }
  }
  create(input: DocumentInput, version: VersionInput): LibraryDocument {
    const result = this.repository.create(input, version);
    this.refresh();
    return result;
  }
  update(item: LibraryDocument, input: DocumentInput): void {
    this.repository.update(item.id, item.revision, input);
    this.refresh();
  }
  addVersion(item: LibraryDocument, version: VersionInput): void {
    this.repository.addVersion(item.id, item.revision, version);
    this.refresh();
  }
  setArchived(item: LibraryDocument, archived: boolean, reason: string): void {
    this.repository.setArchived(item.id, item.revision, archived, reason);
    this.refresh();
  }
}
