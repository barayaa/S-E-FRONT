import { HttpClient, HttpEventType, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  catchError,
  concat,
  filter,
  from,
  map,
  of,
  switchMap,
  throwError,
  type Observable,
} from 'rxjs';
import { ApiError } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import {
  contentTypeOf,
  type DocumentMeta,
  type DocumentVersion,
  type LibraryDocument,
  type UploadEvent,
} from './document-api.model';

interface DownloadUrl {
  readonly url: string;
  readonly expiresAt: string;
}

/**
 * Bibliothèque documentaire (M10). Un envoi se fait en trois temps côté serveur :
 * déclaration du fichier, dépôt du contenu brut, puis finalisation avec l'empreinte
 * SHA-256 calculée ici, que le serveur compare à la sienne.
 */
@Injectable({ providedIn: 'root' })
export class DocumentApiService {
  private readonly api = inject(ApiClient);
  private readonly http = inject(HttpClient);

  // Lecture ------------------------------------------------------------------------------

  list(projectId: string | null): Observable<LibraryDocument[]> {
    return this.api.all<LibraryDocument>('/documents', { projectId });
  }

  get(id: string): Observable<LibraryDocument> {
    return this.api.get<LibraryDocument>(`/documents/${id}`);
  }

  versions(id: string): Observable<DocumentVersion[]> {
    return this.api
      .get<DocumentVersion[]>(`/documents/${id}/versions`)
      .pipe(map((items) => [...items].sort((a, b) => b.versionNumber - a.versionNumber)));
  }

  /** Vérifie que le fichier stocké correspond toujours à son empreinte d'origine. */
  integrity(id: string): Observable<DocumentVersion> {
    return this.api.get<DocumentVersion>(`/documents/${id}/integrity`);
  }

  // Envoi ------------------------------------------------------------------------------------

  upload(file: File, meta: DocumentMeta): Observable<UploadEvent> {
    const body = {
      ...meta,
      title: meta.title.trim(),
      category: meta.category || null,
      fileName: file.name,
      contentType: contentTypeOf(file),
      sizeBytes: file.size,
    };

    return this.api
      .post<LibraryDocument>('/documents', body)
      .pipe(switchMap((document) => this.sendContent(document.id, file)));
  }

  /** Nouvelle version d'un document existant : mêmes métadonnées, nouveau fichier. */
  uploadVersion(document: LibraryDocument, file: File): Observable<UploadEvent> {
    const body = {
      projectId: document.projectId,
      title: document.title,
      category: document.category,
      confidentiality: document.confidentiality,
      fileName: file.name,
      contentType: contentTypeOf(file),
      sizeBytes: file.size,
    };

    return this.api
      .post<LibraryDocument>(`/documents/${document.id}/versions`, body)
      .pipe(switchMap(() => this.sendContent(document.id, file)));
  }

  /** Reprend un envoi resté incomplet (document en brouillon). */
  resume(document: LibraryDocument, file: File): Observable<UploadEvent> {
    return this.sendContent(document.id, file);
  }

  // Gestion -----------------------------------------------------------------------------------

  updateMeta(id: string, meta: Partial<DocumentMeta>): Observable<LibraryDocument> {
    return this.api.patch<LibraryDocument>(`/documents/${id}/metadata`, meta);
  }

  archive(id: string, reason: string): Observable<LibraryDocument> {
    return this.api.post<LibraryDocument>(`/documents/${id}/archive`, {
      reason: reason.trim() || null,
    });
  }

  restore(id: string): Observable<LibraryDocument> {
    return this.api.post<LibraryDocument>(`/documents/${id}/restore`, {});
  }

  remove(id: string): Observable<void> {
    return this.api.delete(`/documents/${id}`);
  }

  // Ouverture ----------------------------------------------------------------------------------

  /** Lien temporaire (10 min) vers le fichier ; `preview` l'affiche au lieu de le télécharger. */
  link(id: string, mode: 'preview' | 'download', versionId?: string): Observable<string> {
    const path = versionId
      ? `/documents/${id}/versions/${versionId}/download-url`
      : `/documents/${id}/${mode === 'preview' ? 'preview' : 'download-url'}`;

    return this.api.get<DownloadUrl>(path).pipe(map((link) => this.absolute(link.url)));
  }

  // Interne -------------------------------------------------------------------------------------

  private sendContent(id: string, file: File): Observable<UploadEvent> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/octet-stream' });

    const upload$ = this.http
      .put(this.api.url(`/documents/${id}/content`), file, {
        headers,
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        filter((event) => event.type === HttpEventType.UploadProgress),
        map((event): UploadEvent => {
          const total = event.total ?? file.size;
          // On garde 5 % pour la finalisation, pour ne pas afficher 100 % trop tôt.
          return { kind: 'progress', percent: Math.round((event.loaded / total) * 95) };
        }),
        catchError((error: unknown) => throwError(() => ApiError.from(error))),
      );

    const finalize$ = from(sha256(file)).pipe(
      switchMap((hash) =>
        this.api.post<LibraryDocument>(`/documents/${id}/finalize`, { sha256: hash }),
      ),
      map((document): UploadEvent => ({ kind: 'done', document })),
    );

    return concat(of<UploadEvent>({ kind: 'progress', percent: 0 }), upload$, finalize$);
  }

  /** Le serveur renvoie `/api/v1/...` : on le rattache à l'adresse configurée de l'API. */
  private absolute(url: string): string {
    if (/^https?:\/\//.test(url)) return url;
    return this.api.url(url.replace(/^\/api\/v1/, ''));
  }
}

async function sha256(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
