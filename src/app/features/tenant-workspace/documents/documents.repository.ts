import { InjectionToken } from '@angular/core';
import { type DocumentInput, type LibraryDocument, type VersionInput } from './documents.model';
export interface DocumentsRepository {
  read(): readonly LibraryDocument[];
  create(input: DocumentInput, version: VersionInput): LibraryDocument;
  update(id: string, revision: number, input: DocumentInput): LibraryDocument;
  addVersion(id: string, revision: number, version: VersionInput): LibraryDocument;
  setArchived(id: string, revision: number, archived: boolean, reason: string): LibraryDocument;
}
export const DOCUMENTS_REPOSITORY = new InjectionToken<DocumentsRepository>('DocumentsRepository');
