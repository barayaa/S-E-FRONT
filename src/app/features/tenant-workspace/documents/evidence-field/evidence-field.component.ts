import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import { last, tap } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import {
  ACCEPT_ATTRIBUTE,
  checkFile,
  familyOf,
  formatSize,
  titleFromFileName,
  type LibraryDocument,
} from '../document-api.model';
import { DocumentApiService } from '../document-api.service';

interface Uploading {
  readonly key: number;
  readonly name: string;
  readonly percent: number;
}

/**
 * Champ « pièces justificatives » réutilisable : joint de nouveaux fichiers (déposés
 * dans la bibliothèque du projet) ou des documents déjà présents. La valeur est la
 * liste des identifiants de documents, telle que l'attendent les API métier.
 */
@Component({
  selector: 'binov-evidence-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field">
      <span class="label">{{ label() }}</span>

      @if (attached().length || uploading().length) {
        <ul class="chips">
          @for (document of attached(); track document.id) {
            <li>
              <span class="ext" [attr.data-family]="familyOf(document.fileName)">
                {{ document.fileName.split('.').pop() }}
              </span>
              <span class="name" [title]="document.fileName">{{ document.title }}</span>
              <button
                type="button"
                aria-label="Retirer cette pièce"
                [disabled]="disabled()"
                (click)="detach(document.id)"
              >
                ×
              </button>
            </li>
          }
          @for (item of uploading(); track item.key) {
            <li class="sending">
              <span class="name">{{ item.name }}</span>
              <span class="bar"><i [style.width.%]="item.percent"></i></span>
            </li>
          }
        </ul>
      }

      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }

      @if (!disabled()) {
        <div class="actions">
          @if (canUpload()) {
            <button type="button" (click)="picker.click()">+ Joindre un fichier</button>
            <input
              #picker
              type="file"
              multiple
              hidden
              [accept]="accept"
              (change)="onPick($event)"
            />
          }
          <button type="button" (click)="toggleLibrary()">
            {{ browsing() ? 'Fermer la bibliothèque' : 'Choisir dans la bibliothèque' }}
          </button>
        </div>
      }

      @if (browsing()) {
        <div class="library">
          @if (library() === null) {
            <small>Chargement…</small>
          } @else if (available().length) {
            @for (document of available(); track document.id) {
              <button type="button" (click)="attach(document)">
                <span class="ext" [attr.data-family]="familyOf(document.fileName)">
                  {{ document.fileName.split('.').pop() }}
                </span>
                <span class="name">{{ document.title }}</span>
                <small>{{ formatSize(document.sizeBytes) }}</small>
              </button>
            }
          } @else {
            <small>Aucun autre document disponible dans ce projet.</small>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .field {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .label {
      font-size: 12px;
      font-weight: 650;
      color: #475569;
    }

    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;

      li {
        display: flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
        padding: 3px 4px 3px 4px;
        border: 1px solid #dbe4f0;
        border-radius: 8px;
        background: #fff;
      }

      .sending {
        flex-direction: column;
        align-items: stretch;
        min-width: 160px;
        padding: 5px 8px;
      }

      button {
        width: 22px;
        height: 22px;
        border: 0;
        border-radius: 6px;
        background: #f1f5f9;
        line-height: 1;
        color: #64748b;
        cursor: pointer;

        &:hover {
          background: #fee2e2;
          color: #b91c1c;
        }
      }
    }

    .name {
      overflow: hidden;
      max-width: 220px;
      font-size: 12px;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #0f1f38;
    }

    .ext {
      --fam: #64748b;
      --fam-bg: #f1f5f9;
      padding: 2px 5px;
      border-radius: 5px;
      background: var(--fam-bg);
      font-size: 9.5px;
      font-weight: 800;
      text-transform: uppercase;
      color: var(--fam);

      &[data-family='pdf'] {
        --fam: #dc2626;
        --fam-bg: #fef2f2;
      }

      &[data-family='image'] {
        --fam: #7c3aed;
        --fam-bg: #f5f3ff;
      }

      &[data-family='word'] {
        --fam: #1d4ed8;
        --fam-bg: #eff6ff;
      }

      &[data-family='sheet'] {
        --fam: #15803d;
        --fam-bg: #f0fdf4;
      }
    }

    .bar {
      height: 4px;
      margin-top: 4px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;

      i {
        display: block;
        height: 100%;
        background: #1f5fd6;
        transition: width 0.2s ease;
      }
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;

      button {
        padding: 4px 10px;
        border: 1px dashed #a9bcd8;
        border-radius: 8px;
        background: #f8fbff;
        font-size: 12px;
        font-weight: 600;
        color: #1f5fd6;
        cursor: pointer;

        &:hover {
          border-style: solid;
        }
      }
    }

    .library {
      display: flex;
      flex-direction: column;
      gap: 2px;
      max-height: 200px;
      padding: 6px;
      overflow-y: auto;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      background: #fff;

      button {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        text-align: left;
        cursor: pointer;

        &:hover {
          background: #f1f5ff;
        }

        .name {
          flex: 1;
          max-width: none;
        }

        small {
          font-size: 11px;
          color: #94a3b8;
        }
      }

      > small {
        padding: 6px;
        color: #64748b;
      }
    }

    .error {
      margin: 0;
      font-size: 12px;
      color: #b91c1c;
    }
  `,
})
export class EvidenceFieldComponent {
  /** Projet où ranger les nouveaux fichiers et où chercher les documents existants. */
  readonly projectId = input.required<string>();
  /** Rattachement des fichiers déposés, pour les retrouver depuis la bibliothèque. */
  readonly relatedType = input<string | null>(null);
  readonly label = input('Pièces justificatives');
  readonly disabled = input(false);

  /** Identifiants des documents joints. */
  readonly ids = model<string[]>([]);

  private readonly api = inject(DocumentApiService);
  private readonly session = inject(AuthSessionService);

  readonly accept = ACCEPT_ATTRIBUTE;
  readonly familyOf = familyOf;
  readonly formatSize = formatSize;

  readonly known = signal<ReadonlyMap<string, LibraryDocument>>(new Map());
  readonly uploading = signal<readonly Uploading[]>([]);
  readonly library = signal<readonly LibraryDocument[] | null>(null);
  readonly browsing = signal(false);
  readonly error = signal('');
  private nextKey = 0;

  readonly canUpload = computed(() => this.session.has('document:create'));

  readonly attached = computed(() =>
    this.ids()
      .map((id) => this.known().get(id))
      .filter((document): document is LibraryDocument => !!document),
  );

  readonly available = computed(() =>
    (this.library() ?? []).filter(
      (document) => document.status === 'ACTIVE' && !this.ids().includes(document.id),
    ),
  );

  constructor() {
    // Les pièces déjà jointes (édition d'un brouillon) sont chargées pour afficher leur nom.
    effect(() => {
      const ids = this.ids();
      untracked(() => this.resolveUnknown(ids));
    });
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.error.set('');

    for (const file of files) {
      const problem = checkFile(file);
      if (problem) {
        this.error.set(problem);
        continue;
      }
      this.upload(file);
    }
  }

  attach(document: LibraryDocument): void {
    this.remember(document);
    this.ids.update((ids) => [...ids, document.id]);
  }

  detach(id: string): void {
    this.ids.update((ids) => ids.filter((item) => item !== id));
  }

  toggleLibrary(): void {
    this.browsing.update((value) => !value);
    if (this.browsing() && this.library() === null) {
      this.api.list(this.projectId()).subscribe({
        next: (documents) => this.library.set(documents),
        error: () => this.library.set([]),
      });
    }
  }

  private upload(file: File): void {
    const key = this.nextKey++;
    this.uploading.update((items) => [...items, { key, name: file.name, percent: 0 }]);

    const meta = {
      projectId: this.projectId(),
      title: titleFromFileName(file.name),
      category: 'Pièce justificative',
      confidentiality: 'PROJECT' as const,
      relatedEntityType: this.relatedType(),
    };

    this.api
      .upload(file, meta)
      .pipe(
        tap((event) => {
          if (event.kind !== 'progress') return;
          this.uploading.update((items) =>
            items.map((item) => (item.key === key ? { ...item, percent: event.percent } : item)),
          );
        }),
        last(),
      )
      .subscribe({
        next: (event) => {
          this.forget(key);
          if (event.kind === 'done') this.attach(event.document);
        },
        error: (error: unknown) => {
          this.forget(key);
          this.error.set(`« ${file.name} » : ${ApiError.from(error).message}`);
        },
      });
  }

  private resolveUnknown(ids: readonly string[]): void {
    for (const id of ids) {
      if (this.known().has(id)) continue;
      this.api.get(id).subscribe({ next: (document) => this.remember(document), error: () => {} });
    }
  }

  private remember(document: LibraryDocument): void {
    this.known.update((map) => new Map(map).set(document.id, document));
  }

  private forget(key: number): void {
    this.uploading.update((items) => items.filter((item) => item.key !== key));
  }
}
