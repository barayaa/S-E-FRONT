import { Injectable, inject, signal } from '@angular/core';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import type { StructureNode } from './project-structure';

/** Saisie en cours d'un nouveau projet, conservée dans ce navigateur. */
export interface ProjectDraft {
  readonly values: Record<string, unknown>;
  readonly structure: readonly StructureNode[];
  readonly step: number;
  readonly savedAt: string;
}

const PREFIX = 'binov.project-draft';

/**
 * Brouillon local de création de projet : un rechargement de page ou une interruption
 * ne fait pas perdre la saisie. Le brouillon est propre à l'organisation et à
 * l'utilisateur, et il est effacé dès que le projet est créé ou abandonné.
 */
@Injectable()
export class ProjectDraftService {
  private readonly context = inject(TenantWorkspaceContext);

  /** Date du brouillon de l'utilisateur courant, pour l'afficher dans la liste. */
  readonly savedAt = signal<string | null>(null);

  read(): ProjectDraft | null {
    const key = this.key();
    if (!key) return null;

    try {
      const raw = localStorage.getItem(key);
      const draft = raw ? (JSON.parse(raw) as ProjectDraft) : null;
      this.savedAt.set(draft?.savedAt ?? null);
      return draft;
    } catch {
      return null;
    }
  }

  write(draft: Omit<ProjectDraft, 'savedAt'>): void {
    const key = this.key();
    if (!key) return;

    const savedAt = new Date().toISOString();
    localStorage.setItem(key, JSON.stringify({ ...draft, savedAt }));
    this.savedAt.set(savedAt);
  }

  clear(): void {
    const key = this.key();
    if (key) localStorage.removeItem(key);
    this.savedAt.set(null);
  }

  private key(): string | null {
    const tenant = this.context.organization()?.id;
    const user = this.context.user()?.id;
    return tenant && user ? `${PREFIX}.${tenant}.${user}` : null;
  }
}
