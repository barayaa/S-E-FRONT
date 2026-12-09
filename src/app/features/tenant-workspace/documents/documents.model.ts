export const DOCUMENT_TYPES = {
  report: 'Rapport',
  agreement: 'Convention',
  minutes: 'Compte rendu',
  evidence: 'Preuve',
  other: 'Autre',
} as const;
export type DocumentType = keyof typeof DOCUMENT_TYPES;
export const DOCUMENT_STATUSES = { active: 'Actif', archived: 'Archivé' } as const;
export type DocumentStatus = keyof typeof DOCUMENT_STATUSES;
export const DOCUMENT_MIMES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/csv',
  'text/plain',
] as const;
export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 2 * 1024 * 1024;
export interface DocumentFile {
  readonly name: string;
  readonly mime: string;
  readonly size: number;
  readonly dataUrl: string;
}
export interface DocumentInput {
  readonly title: string;
  readonly type: DocumentType;
  readonly description: string;
  readonly tags: readonly string[];
}
export interface VersionInput {
  readonly comment: string;
  readonly files: readonly DocumentFile[];
}
export interface DocumentVersion extends VersionInput {
  readonly id: string;
  readonly number: number;
  readonly author: string;
  readonly createdAt: string;
}
export interface DocumentEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}
export interface LibraryDocument extends DocumentInput {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly status: DocumentStatus;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly versions: readonly DocumentVersion[];
  readonly history: readonly DocumentEvent[];
}
export const normalizeText = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
export function parseTags(value: string): readonly string[] {
  return [
    ...new Set(
      value
        .split(/[,;\n]/)
        .map((item) => item.trim().replace(/\s+/g, ' '))
        .filter(Boolean),
    ),
  ];
}
export function currentVersion(document: LibraryDocument): DocumentVersion | null {
  return document.versions.reduce<DocumentVersion | null>(
    (best, item) => (!best || item.number > best.number ? item : best),
    null,
  );
}
export function fileSizeLabel(size: number): string {
  return size < 1024 * 1024
    ? `${Math.max(1, Math.round(size / 1024))} Ko`
    : `${(size / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
}
