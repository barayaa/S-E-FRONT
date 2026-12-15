import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { canPreview, familyOf, formatSize, type LibraryDocument } from '../document-api.model';
import { DocumentApiService } from '../document-api.service';

/** Liste compacte des pièces jointes d'un objet métier, avec ouverture au clic. */
@Component({
  selector: 'binov-evidence-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (documents().length || missing()) {
      <ul class="evidence" aria-label="Pièces justificatives">
        @for (document of documents(); track document.id) {
          <li>
            <button
              type="button"
              [title]="'Ouvrir ' + document.fileName + ' (' + formatSize(document.sizeBytes) + ')'"
              (click)="open(document)"
            >
              <span class="ext" [attr.data-family]="familyOf(document.fileName)">
                {{ document.fileName.split('.').pop() }}
              </span>
              <span class="name">{{ document.title }}</span>
            </button>
          </li>
        }
        @if (missing()) {
          <li class="missing">{{ missing() }} pièce(s) non accessible(s)</li>
        }
      </ul>
    }
    @if (error()) {
      <small class="error">{{ error() }}</small>
    }
  `,
  styles: `
    .evidence {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 6px 0 0;
      padding: 0;
      list-style: none;
    }

    button {
      display: flex;
      align-items: center;
      gap: 6px;
      max-width: 260px;
      padding: 3px 9px 3px 4px;
      border: 1px solid #dbe4f0;
      border-radius: 8px;
      background: #fff;
      cursor: pointer;

      &:hover {
        border-color: #1f5fd6;

        .name {
          color: #1f5fd6;
        }
      }
    }

    .name {
      overflow: hidden;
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

    .missing {
      align-self: center;
      font-size: 11.5px;
      font-style: italic;
      color: #94a3b8;
    }

    .error {
      font-size: 11.5px;
      color: #b91c1c;
    }
  `,
})
export class EvidenceListComponent {
  readonly ids = input<readonly string[] | null>([]);

  private readonly api = inject(DocumentApiService);

  readonly familyOf = familyOf;
  readonly formatSize = formatSize;

  readonly documents = signal<readonly LibraryDocument[]>([]);
  /** Pièces supprimées ou confidentielles pour l'utilisateur : comptées, pas montrées. */
  readonly missing = signal(0);
  readonly error = signal('');

  constructor() {
    effect(() => {
      const ids = this.ids() ?? [];
      untracked(() => this.load(ids));
    });
  }

  /** Aperçu si le navigateur sait l'afficher, téléchargement sinon. */
  open(document: LibraryDocument): void {
    const preview = canPreview(document);
    const tab = preview ? window.open('', '_blank') : null;

    this.api.link(document.id, preview ? 'preview' : 'download').subscribe({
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

  private load(ids: readonly string[]): void {
    this.documents.set([]);
    this.missing.set(0);
    if (!ids.length) return;

    forkJoin(ids.map((id) => this.api.get(id).pipe(catchError(() => of(null))))).subscribe(
      (documents) => {
        const found = documents.filter((item): item is LibraryDocument => item !== null);
        this.documents.set(found);
        this.missing.set(ids.length - found.length);
      },
    );
  }
}
