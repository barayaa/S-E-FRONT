import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { downloadBlob } from '../indicators/indicator-csv';
import { DocumentsStore } from './documents.store';
import { dataUrlBlob, readDocumentFiles } from './documents.files';
import {
  DOCUMENT_STATUSES,
  DOCUMENT_TYPES,
  currentVersion,
  fileSizeLabel,
  normalizeText,
  parseTags,
  type DocumentFile,
  type DocumentType,
  type LibraryDocument,
} from './documents.model';
const text = (max: number, mandatory = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
@Component({
  selector: 'binov-documents',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzPaginationModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
  ],
  templateUrl: './documents.component.html',
  styleUrls: ['./documents.scss', './documents-editor.scss'],
})
export class DocumentsComponent {
  readonly store = inject(DocumentsStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly types = DOCUMENT_TYPES;
  readonly statuses = DOCUMENT_STATUSES;
  readonly typeOptions = Object.entries(DOCUMENT_TYPES);
  readonly sizeLabel = fileSizeLabel;
  readonly current = currentVersion;
  readonly mode = signal<'list' | 'detail' | 'edit' | 'version'>('list');
  readonly selectedId = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly files = signal<readonly DocumentFile[]>([]);
  readonly reading = signal(false);
  private readEpoch = 0;
  private editorKey = '';
  readonly search = new FormControl('', { nonNullable: true });
  readonly type = new FormControl('', { nonNullable: true });
  readonly tag = new FormControl('', { nonNullable: true });
  readonly status = new FormControl('active', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly typeFilter = toSignal(this.type.valueChanges, { initialValue: '' });
  private readonly tagFilter = toSignal(this.tag.valueChanges, { initialValue: '' });
  private readonly statusFilter = toSignal(this.status.valueChanges, { initialValue: 'active' });
  readonly infoForm = new FormGroup({
    title: text(180, true),
    type: new FormControl<DocumentType>('report', { nonNullable: true }),
    description: text(3000),
    tags: text(400),
  });
  readonly versionForm = new FormGroup({ comment: text(1000) });
  readonly archiveReason = text(1000);
  readonly selected = computed(
    () => this.store.documents().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly allTags = computed(() =>
    [...new Set(this.store.documents().flatMap((item) => item.tags))].sort((a, b) =>
      a.localeCompare(b, 'fr'),
    ),
  );
  readonly filtered = computed(() => {
    const term = normalizeText(this.term());
    return this.store
      .documents()
      .filter(
        (item) =>
          (!term ||
            normalizeText(
              `${item.title} ${item.description} ${item.tags.join(' ')} ${item.versions.flatMap((version) => [version.comment, ...version.files.map((file) => file.name)]).join(' ')}`,
            ).includes(term)) &&
          (!this.typeFilter() || item.type === this.typeFilter()) &&
          (!this.tagFilter() || item.tags.includes(this.tagFilter())) &&
          (!this.statusFilter() || item.status === this.statusFilter()),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  });
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / 10))),
  );
  readonly rows = computed(() =>
    this.filtered().slice((this.shownPage() - 1) * 10, this.shownPage() * 10),
  );
  readonly archivedCount = computed(
    () => this.store.documents().filter((item) => item.status === 'archived').length,
  );
  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.search.reset();
        this.type.reset();
        this.tag.reset();
        this.status.reset();
        this.page.set(1);
        this.clearMessages();
      });
    });
  }
  hasUnsavedChanges(): boolean {
    return (
      this.infoForm.dirty ||
      this.versionForm.dirty ||
      this.archiveReason.dirty ||
      this.files().length > 0
    );
  }
  private confirmDiscard(): boolean {
    return (
      !this.hasUnsavedChanges() ||
      globalThis.confirm('Quitter cette saisie sans enregistrer les modifications ?')
    );
  }
  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }
  private reset(): void {
    ++this.readEpoch;
    this.reading.set(false);
    this.mode.set('list');
    this.selectedId.set('');
    this.files.set([]);
    this.infoForm.reset({ type: 'report' });
    this.versionForm.reset();
    this.archiveReason.reset('');
  }
  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.store.context.selectProject(select.value))
      select.value = this.store.context.activeProject()?.id ?? '';
  }
  back(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
  }
  detail(item: LibraryDocument): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.selectedId.set(item.id);
    this.mode.set('detail');
    this.clearMessages();
  }
  edit(item?: LibraryDocument): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.editorKey = this.store.key();
    this.selectedId.set(item?.id ?? '');
    if (item)
      this.infoForm.reset({
        title: item.title,
        type: item.type,
        description: item.description,
        tags: item.tags.join(', '),
      });
    this.mode.set('edit');
  }
  newVersion(item: LibraryDocument): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.editorKey = this.store.key();
    this.selectedId.set(item.id);
    this.mode.set('version');
  }
  async addFiles(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const chosen = Array.from(input.files ?? []);
    input.value = '';
    if (!chosen.length) return;
    this.error.set('');
    const epoch = ++this.readEpoch;
    const key = this.store.key();
    this.reading.set(true);
    try {
      const result = await readDocumentFiles(chosen, this.files().length);
      if (epoch === this.readEpoch && key === this.store.key() && !this.destroyRef.destroyed)
        this.files.update((items) => [...items, ...result]);
    } catch (error: unknown) {
      if (epoch === this.readEpoch)
        this.error.set(error instanceof Error ? error.message : 'Ajout impossible.');
    } finally {
      if (epoch === this.readEpoch) this.reading.set(false);
    }
  }
  removeFile(index: number): void {
    this.files.update((items) => items.filter((_, position) => position !== index));
  }
  save(): void {
    this.clearMessages();
    this.infoForm.markAllAsTouched();
    const item = this.selected();
    const isNew = !item;
    if (this.infoForm.invalid) {
      this.error.set('Renseignez au moins le titre du document.');
      return;
    }
    if (this.editorKey !== this.store.key() || this.reading()) {
      this.error.set(
        this.reading()
          ? 'Patientez pendant la lecture des fichiers.'
          : 'Votre contexte a changé. Rouvrez le formulaire.',
      );
      return;
    }
    if (isNew && !this.files().length) {
      this.error.set('Ajoutez au moins un fichier pour la première version.');
      return;
    }
    const { tags, ...raw } = this.infoForm.getRawValue();
    try {
      const input = { ...raw, tags: parseTags(tags) };
      const id = item
        ? item.id
        : this.store.create(input, {
            comment: this.versionForm.controls.comment.value,
            files: this.files(),
          }).id;
      if (item) this.store.update(item, input);
      this.reset();
      this.selectedId.set(id);
      this.mode.set('detail');
      this.success.set(
        isNew ? 'Le document a été enregistré.' : 'Les informations ont été mises à jour.',
      );
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Enregistrement impossible.');
    }
  }
  saveVersion(): void {
    this.clearMessages();
    const item = this.selected();
    if (!item || this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez le formulaire.');
      return;
    }
    if (this.reading()) {
      this.error.set('Patientez pendant la lecture des fichiers.');
      return;
    }
    try {
      this.store.addVersion(item, {
        comment: this.versionForm.controls.comment.value,
        files: this.files(),
      });
      this.reset();
      this.selectedId.set(item.id);
      this.mode.set('detail');
      this.success.set('La nouvelle version est désormais la version courante.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Ajout impossible.');
    }
  }
  toggleArchive(): void {
    const item = this.selected();
    this.clearMessages();
    if (!item) return;
    const archive = item.status === 'active';
    if (
      archive &&
      !globalThis.confirm('Archiver ce document ? Ses versions et son historique sont conservés.')
    )
      return;
    try {
      this.store.setArchived(item, archive, this.archiveReason.value);
      this.archiveReason.reset('');
      this.success.set(archive ? 'Le document a été archivé.' : 'Le document a été restauré.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Opération impossible.');
    }
  }
  download(file: DocumentFile): void {
    this.clearMessages();
    if (!this.store.can('export')) {
      this.error.set('Vous ne disposez pas du droit de télécharger ces fichiers.');
      return;
    }
    downloadBlob(file.name, dataUrlBlob(file));
  }
}
