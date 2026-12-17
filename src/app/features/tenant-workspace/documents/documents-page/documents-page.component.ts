import { paginate } from '../../../../shared/table/paginate';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { last, tap, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { ProjectStore } from '../../projects/project.store';
import {
  ACCEPT_ATTRIBUTE,
  CONFIDENTIALITIES,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUSES,
  canPreview,
  checkFile,
  familyOf,
  formatSize,
  titleFromFileName,
  type Confidentiality,
  type DocumentVersion,
  type LibraryDocument,
  type UploadEvent,
} from '../document-api.model';
import { DocumentApiService } from '../document-api.service';

/** Un fichier en attente d'envoi, avec les informations saisies pour lui. */
interface QueueItem {
  readonly key: number;
  readonly file: File;
  title: string;
  progress: number;
  state: 'ready' | 'sending' | 'done' | 'failed';
  error: string;
}

type Action = 'archive' | 'delete' | null;

/** Bibliothèque documentaire : dépôt, classement, aperçu et versions des documents. */
@Component({
  selector: 'binov-documents-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    IconComponent,
    PageHeaderComponent,
    PageSizeComponent,
    TablePagerComponent,
  ],
  templateUrl: './documents-page.component.html',
  styleUrl: './documents-page.scss',
})
export class DocumentsPageComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly store = inject(ProjectStore);
  private readonly api = inject(DocumentApiService);
  private readonly session = inject(AuthSessionService);

  readonly accept = ACCEPT_ATTRIBUTE;
  readonly categories = DOCUMENT_CATEGORIES;
  readonly confidentialities = CONFIDENTIALITIES;
  readonly confidentialityCodes = Object.keys(CONFIDENTIALITIES) as Confidentiality[];
  readonly statuses = DOCUMENT_STATUSES;
  readonly familyOf = familyOf;
  readonly formatSize = formatSize;
  readonly canPreview = canPreview;

  readonly documents = signal<readonly LibraryDocument[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  /** Périmètre : un projet, ou toute la bibliothèque de l'organisation (`''`). */
  readonly scope = signal<string>('');
  readonly categoryFilter = signal('');
  readonly confidentialityFilter = signal<Confidentiality | ''>('');
  readonly showArchived = signal(false);
  readonly search = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly reload = signal(0);

  // Envoi
  readonly dragging = signal(false);
  readonly queue = signal<readonly QueueItem[]>([]);
  readonly uploading = signal(false);
  readonly uploadProject = signal('');
  readonly uploadCategory = signal('');
  readonly uploadConfidentiality = signal<Confidentiality>('PROJECT');
  private nextKey = 0;

  // Fiche
  readonly selected = signal<LibraryDocument | null>(null);
  readonly versions = signal<readonly DocumentVersion[]>([]);
  readonly editing = signal(false);
  readonly action = signal<Action>(null);
  readonly busy = signal(false);
  readonly versionProgress = signal<number | null>(null);
  readonly integrity = signal<'ok' | 'ko' | null>(null);
  readonly editTitle = new FormControl('', { nonNullable: true });
  readonly editCategory = new FormControl('', { nonNullable: true });
  readonly editConfidentiality = new FormControl<Confidentiality>('PROJECT', {
    nonNullable: true,
  });
  readonly actionReason = new FormControl('', { nonNullable: true });

  // Droits --------------------------------------------------------------------------------

  readonly canCreate = computed(() => this.session.has('document:create'));
  readonly canUpdate = computed(() => this.session.has('document:update'));
  readonly canArchive = computed(() => this.session.has('document:archive'));
  readonly canDelete = computed(() => this.session.has('document:delete'));
  readonly canIntegrity = computed(() => this.session.has('document:integrity'));
  readonly canSensitive = computed(() => this.session.has('document:read_sensitive'));

  // Lecture -------------------------------------------------------------------------------

  readonly visible = computed(() =>
    this.documents().filter((item) => this.showArchived() || item.status !== 'ARCHIVED'),
  );

  readonly rows = computed(() => {
    const term = normalize(this.term());
    return this.visible()
      .filter((item) => !this.categoryFilter() || item.category === this.categoryFilter())
      .filter(
        (item) =>
          !this.confidentialityFilter() || item.confidentiality === this.confidentialityFilter(),
      )
      .filter((item) => normalize(`${item.title} ${item.fileName}`).includes(term))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  });

  /** Pagination locale de la liste filtrée. */
  readonly pager = paginate(() => this.rows());

  readonly summary = computed(() => {
    const documents = this.documents();
    const active = documents.filter((item) => item.status === 'ACTIVE');
    return {
      total: active.length,
      size: active.reduce((sum, item) => sum + item.sizeBytes, 0),
      sensitive: active.filter(
        (item) => item.confidentiality === 'CONFIDENTIAL' || item.confidentiality === 'RESTRICTED',
      ).length,
      incomplete: documents.filter((item) => item.status === 'DRAFT').length,
      archived: documents.filter((item) => item.status === 'ARCHIVED').length,
    };
  });

  readonly categoryCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const item of this.visible()) {
      if (item.category) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  });

  readonly filtering = computed(
    () => !!this.categoryFilter() || !!this.confidentialityFilter() || !!this.term(),
  );

  readonly pendingCount = computed(
    () => this.queue().filter((item) => item.state === 'ready' || item.state === 'failed').length,
  );

  constructor() {
    // Par défaut, on suit le projet actif de l'espace de travail.
    effect(() => {
      const projectId = this.context.activeProject()?.id ?? '';
      untracked(() => this.scope.set(projectId));
    });

    effect(() => {
      const scope = this.scope();
      this.reload();
      untracked(() => this.load(scope));
    });
  }

  // Périmètre et filtres ------------------------------------------------------------------------

  chooseScope(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.scope.set(value);
    if (value) this.context.selectProject(value);
  }

  resetFilters(): void {
    this.categoryFilter.set('');
    this.confidentialityFilter.set('');
    this.search.reset();
  }

  projectName(id: string | null): string {
    if (!id) return 'Organisation';
    return this.context.projects().find((item) => item.id === id)?.name ?? 'Projet';
  }

  person(id: string | null): string {
    return id ? this.store.person(id) : '—';
  }

  // Dépôt de fichiers ----------------------------------------------------------------------------

  onDragOver(event: DragEvent): void {
    if (!this.canCreate()) return;
    event.preventDefault();
    this.dragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    // Survoler un élément enfant de la liste déclenche aussi « dragleave » : on l'ignore.
    const next = event.relatedTarget as Node | null;
    if (next && (event.currentTarget as Node).contains(next)) return;
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (!this.canCreate()) return;
    this.addFiles(event.dataTransfer?.files ?? null);
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.addFiles(input.files);
    input.value = '';
  }

  /** Les fichiers refusés sont signalés tout de suite, sans aller jusqu'au serveur. */
  addFiles(files: FileList | null): void {
    if (!files?.length) return;

    const refused: string[] = [];
    const accepted: QueueItem[] = [];

    for (const file of Array.from(files)) {
      const problem = checkFile(file);
      if (problem) {
        refused.push(problem);
        continue;
      }
      accepted.push({
        key: this.nextKey++,
        file,
        title: titleFromFileName(file.name),
        progress: 0,
        state: 'ready',
        error: '',
      });
    }

    this.error.set(refused.join(' '));
    if (!accepted.length) return;

    if (!this.queue().length) {
      this.uploadProject.set(this.scope());
      this.uploadCategory.set(this.categoryFilter());
      this.uploadConfidentiality.set('PROJECT');
    }
    this.queue.update((items) => [...items, ...accepted]);
  }

  rename(item: QueueItem, event: Event): void {
    item.title = (event.target as HTMLInputElement).value;
  }

  dropFromQueue(item: QueueItem): void {
    this.queue.update((items) => items.filter((entry) => entry.key !== item.key));
  }

  closeQueue(): void {
    if (this.uploading()) return;
    this.queue.set([]);
  }

  /** Envoie les fichiers un par un : plus lent, mais chaque échec reste isolé et lisible. */
  async sendAll(): Promise<void> {
    if (this.uploading()) return;
    this.uploading.set(true);
    this.error.set('');

    for (const item of this.queue()) {
      if (item.state === 'done' || item.state === 'sending') continue;
      await this.send(item);
    }

    this.uploading.set(false);
    const failed = this.queue().filter((item) => item.state === 'failed').length;
    const sent = this.queue().filter((item) => item.state === 'done').length;

    if (!failed) {
      this.success.set(`${sent} document(s) ajouté(s) à la bibliothèque.`);
      this.queue.set([]);
    }
    this.reload.update((value) => value + 1);
  }

  // Fiche document --------------------------------------------------------------------------------

  open(document: LibraryDocument): void {
    this.selected.set(document);
    this.editing.set(false);
    this.action.set(null);
    this.integrity.set(null);
    this.versionProgress.set(null);
    this.versions.set([]);
    this.error.set('');
    this.api.versions(document.id).subscribe({
      next: (versions) => this.versions.set(versions),
      error: () => this.versions.set([]),
    });
  }

  closeDetail(): void {
    if (this.versionProgress() !== null) return;
    this.selected.set(null);
  }

  /**
   * L'onglet est ouvert tout de suite, au clic, sinon le navigateur bloque la fenêtre
   * ouverte après l'appel réseau.
   */
  view(document: LibraryDocument, versionId?: string): void {
    const tab = window.open('', '_blank');
    this.api.link(document.id, versionId ? 'download' : 'preview', versionId).subscribe({
      next: (url) => {
        if (tab) tab.location.href = url;
        else window.location.assign(url);
      },
      error: (error: unknown) => {
        tab?.close();
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  download(document: LibraryDocument, versionId?: string): void {
    this.api.link(document.id, 'download', versionId).subscribe({
      next: (url) => window.location.assign(url),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  startEdit(document: LibraryDocument): void {
    this.editTitle.setValue(document.title);
    this.editCategory.setValue(document.category ?? '');
    this.editConfidentiality.setValue(document.confidentiality);
    this.editing.set(true);
  }

  saveEdit(document: LibraryDocument): void {
    const title = this.editTitle.value.trim();
    if (!title) {
      this.error.set('Le titre est obligatoire.');
      return;
    }

    const meta = {
      title,
      category: this.editCategory.value || undefined,
      confidentiality: this.editConfidentiality.value,
    };
    this.run(this.api.updateMeta(document.id, meta), 'Informations mises à jour.', () =>
      this.editing.set(false),
    );
  }

  pickVersion(document: LibraryDocument, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    const problem = checkFile(file);
    if (problem) {
      this.error.set(problem);
      return;
    }

    const upload$ =
      document.status === 'DRAFT'
        ? this.api.resume(document, file)
        : this.api.uploadVersion(document, file);

    this.error.set('');
    this.versionProgress.set(0);
    upload$.subscribe({
      next: (event) => this.onVersionEvent(event),
      error: (error: unknown) => {
        this.versionProgress.set(null);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  checkIntegrity(document: LibraryDocument): void {
    this.integrity.set(null);
    this.api.integrity(document.id).subscribe({
      next: () => this.integrity.set('ok'),
      error: () => this.integrity.set('ko'),
    });
  }

  startAction(action: Exclude<Action, null>): void {
    this.actionReason.reset();
    this.action.set(action);
  }

  confirmAction(document: LibraryDocument): void {
    const action = this.action();
    if (action === 'archive') {
      this.run(this.api.archive(document.id, this.actionReason.value), 'Document archivé.');
    }
    if (action === 'delete') {
      this.run(this.api.remove(document.id), 'Document supprimé.', () => this.selected.set(null));
    }
  }

  restore(document: LibraryDocument): void {
    this.run(this.api.restore(document.id), 'Document restauré.');
  }

  // Interne --------------------------------------------------------------------------------------

  private load(scope: string): void {
    this.loading.set(true);
    this.error.set('');

    this.api.list(scope || null).subscribe({
      next: (documents) => {
        this.documents.set(documents);
        this.loading.set(false);
        this.refreshSelected(documents);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private refreshSelected(documents: readonly LibraryDocument[]): void {
    const selected = this.selected();
    if (!selected) return;
    const fresh = documents.find((item) => item.id === selected.id);
    if (fresh) this.open(fresh);
  }

  private send(item: QueueItem): Promise<void> {
    const meta = {
      projectId: this.uploadProject() || null,
      title: item.title.trim() || titleFromFileName(item.file.name),
      category: this.uploadCategory(),
      confidentiality: this.uploadConfidentiality(),
    };

    this.patch(item, { state: 'sending', progress: 0, error: '' });

    return new Promise((resolve) => {
      this.api
        .upload(item.file, meta)
        .pipe(
          tap((event) => {
            if (event.kind === 'progress') this.patch(item, { progress: event.percent });
          }),
          last(),
        )
        .subscribe({
          next: () => {
            this.patch(item, { state: 'done', progress: 100 });
            resolve();
          },
          error: (error: unknown) => {
            this.patch(item, { state: 'failed', error: ApiError.from(error).message });
            resolve();
          },
        });
    });
  }

  /** Remplace l'élément de la file pour que le tableau se redessine (OnPush). */
  private patch(item: QueueItem, changes: Partial<QueueItem>): void {
    Object.assign(item, changes);
    this.queue.update((items) =>
      items.map((entry) => (entry.key === item.key ? { ...item } : entry)),
    );
  }

  private onVersionEvent(event: UploadEvent): void {
    if (event.kind === 'progress') {
      this.versionProgress.set(event.percent);
      return;
    }
    this.versionProgress.set(null);
    this.success.set('Nouvelle version enregistrée.');
    this.reload.update((value) => value + 1);
  }

  private run(call$: Observable<unknown>, message: string, done?: () => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    call$.subscribe({
      next: () => {
        this.busy.set(false);
        this.action.set(null);
        this.success.set(message);
        done?.();
        this.reload.update((value) => value + 1);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
}
