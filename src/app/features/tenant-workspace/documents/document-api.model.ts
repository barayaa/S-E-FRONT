/** Bibliothèque documentaire (module M10), telle que l'expose `/api/v1/documents`. */

export type DocumentStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED' | 'DELETED';
export type Confidentiality = 'PUBLIC_PROJECT' | 'PROJECT' | 'CONFIDENTIAL' | 'RESTRICTED';
export type AntivirusStatus = 'PENDING' | 'CLEAN' | 'SKIPPED' | 'INFECTED' | 'FAILED';

export const CONFIDENTIALITIES: Record<
  Confidentiality,
  { readonly label: string; readonly hint: string }
> = {
  PUBLIC_PROJECT: { label: 'Public', hint: 'Partageable avec les partenaires et bailleurs' },
  PROJECT: { label: 'Interne', hint: 'Toute l’équipe du projet' },
  CONFIDENTIAL: { label: 'Confidentiel', hint: 'Personnes habilitées seulement' },
  RESTRICTED: { label: 'Restreint', hint: 'Données sensibles (personnelles, sécurité)' },
};

export const DOCUMENT_STATUSES: Record<DocumentStatus, string> = {
  DRAFT: 'Envoi incomplet',
  ACTIVE: 'Disponible',
  ARCHIVED: 'Archivé',
  DELETED: 'Supprimé',
};

/** Catégories proposées ; le serveur accepte un texte libre. */
export const DOCUMENT_CATEGORIES: readonly string[] = [
  'Rapport',
  'Convention et contrat',
  'Compte rendu',
  'Pièce justificative',
  'Photo',
  'Données',
  'Termes de référence',
  'Autre',
];

/** Règles du serveur, vérifiées avant l'envoi pour un message immédiat. */
export const MAX_FILE_SIZE = 20 * 1024 * 1024;
export const ALLOWED_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'docx', 'xlsx', 'csv', 'txt'];
export const ACCEPT_ATTRIBUTE = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(',');

/** Types que le serveur accepte d'afficher en aperçu dans le navigateur. */
const PREVIEW_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'text/plain', 'text/csv'];

export interface LibraryDocument {
  readonly id: string;
  readonly projectId: string | null;
  readonly ownerId: string | null;
  readonly title: string;
  readonly category: string | null;
  readonly confidentiality: Confidentiality;
  readonly relatedEntityType: string | null;
  readonly relatedEntityId: string | null;
  readonly status: DocumentStatus;
  readonly currentVersionId: string | null;
  readonly currentVersionNumber: number | null;
  readonly fileName: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly sha256: string | null;
  readonly antivirusStatus: AntivirusStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface DocumentVersion {
  readonly id: string;
  readonly versionNumber: number;
  readonly fileName: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly sha256: string | null;
  readonly finalized: boolean;
  readonly antivirusStatus: AntivirusStatus;
  readonly createdAt: string;
}

export interface DocumentMeta {
  readonly projectId: string | null;
  readonly title: string;
  readonly category: string;
  readonly confidentiality: Confidentiality;
  /** Rattachement facultatif à un objet métier (action corrective, mission…). */
  readonly relatedEntityType?: string | null;
  readonly relatedEntityId?: string | null;
}

/** Étape d'un envoi, pour afficher une barre de progression honnête. */
export type UploadEvent =
  | { readonly kind: 'progress'; readonly percent: number }
  | { readonly kind: 'done'; readonly document: LibraryDocument };

export function extensionOf(fileName: string): string {
  const index = fileName.lastIndexOf('.');
  return index < 0 ? '' : fileName.slice(index + 1).toLowerCase();
}

/** Contrôle local d'un fichier ; renvoie un message d'erreur ou null. */
export function checkFile(file: File): string | null {
  if (!ALLOWED_EXTENSIONS.includes(extensionOf(file.name))) {
    return `« ${file.name} » : format non accepté (PDF, images, Word, Excel, CSV, texte).`;
  }
  if (file.size <= 0) return `« ${file.name} » est vide.`;
  if (file.size > MAX_FILE_SIZE) return `« ${file.name} » dépasse 20 Mo.`;
  return null;
}

/** Le navigateur ne connaît pas toujours le type des fichiers Office : on le déduit. */
export function contentTypeOf(file: File): string {
  const byExtension: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    csv: 'text/csv',
    txt: 'text/plain',
  };
  return byExtension[extensionOf(file.name)] ?? (file.type || 'application/octet-stream');
}

/** Titre proposé à partir du nom de fichier : sans extension ni tirets. */
export function titleFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, '');
  return base.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || fileName;
}

export function canPreview(document: LibraryDocument): boolean {
  return document.status === 'ACTIVE' && PREVIEW_TYPES.includes(document.contentType);
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toLocaleString('fr', { maximumFractionDigits: 1 })} Mo`;
}

/** Famille de fichier, pour l'icône et la couleur. */
export function familyOf(fileName: string): 'pdf' | 'image' | 'word' | 'sheet' | 'text' {
  const ext = extensionOf(fileName);
  if (ext === 'pdf') return 'pdf';
  if (['png', 'jpg', 'jpeg'].includes(ext)) return 'image';
  if (ext === 'docx') return 'word';
  if (['xlsx', 'csv'].includes(ext)) return 'sheet';
  return 'text';
}
