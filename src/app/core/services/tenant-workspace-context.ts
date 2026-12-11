import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, finalize, takeUntil } from 'rxjs';
import {
  TENANT_WORKSPACE_SOURCE,
  type WorkspaceProject,
  type WorkspaceSnapshot,
} from '../models/tenant-workspace';
import { AuthSessionService } from './auth-session.service';

interface AdministrationState {
  readonly tenantId: string;
  readonly permissions: readonly string[];
  readonly name: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly unread: number;
  readonly primaryColor: string;
  readonly dateFormat: string;
  readonly timezone: string;
  readonly compactTables: boolean;
  readonly logoDataUrl: string;
}

interface ProjectDirectoryState {
  readonly tenantId: string;
  readonly projects: readonly WorkspaceProject[];
  readonly referenceIds: readonly string[];
}

const EMPTY_ADMINISTRATION: AdministrationState = {
  tenantId: '',
  permissions: [],
  name: '',
  displayName: '',
  roleLabel: '',
  unread: 0,
  primaryColor: '#1f5fd6',
  dateFormat: 'dd/MM/yyyy',
  timezone: 'Africa/Niamey',
  compactTables: false,
  logoDataUrl: '',
};

const EMPTY_DIRECTORY: ProjectDirectoryState = { tenantId: '', projects: [], referenceIds: [] };

/**
 * Contexte de l'espace organisation : utilisateur connecté, organisation, modules,
 * droits d'affichage et projet actif. Tout est vidé lorsque l'utilisateur change,
 * et les réponses arrivées après ce changement sont ignorées.
 */
/** Projet choisi, gardé pour la session de l'onglet (une clé par organisation). */
const SELECTED_PROJECT_KEY = 'binov.selectedProject.';

@Injectable()
export class TenantWorkspaceContext {
  private readonly auth = inject(AuthSessionService);
  private readonly source = inject(TENANT_WORKSPACE_SOURCE);
  private readonly destroyRef = inject(DestroyRef);

  private readonly snapshot = signal<WorkspaceSnapshot | null>(null);
  private readonly selectedId = signal('');
  private readonly selectedProjectId = signal('');
  private readonly projectDirectory = signal<ProjectDirectoryState>(EMPTY_DIRECTORY);
  private readonly administration = signal<AdministrationState>(EMPTY_ADMINISTRATION);
  private readonly cancelRequests = new Subject<void>();
  private generation = 0;
  private boundUserId: string | null = null;
  private projectChangeGuard: (() => boolean) | null = null;

  readonly loading = signal(false);
  readonly error = signal('');

  // -------------------------------------------------------------------------
  // Organisation et utilisateur
  // -------------------------------------------------------------------------

  readonly organizations = computed(() => this.snapshot()?.organizations ?? []);
  readonly organization = computed(
    () => this.organizations().find((item) => item.id === this.selectedId()) ?? null,
  );

  readonly user = computed(() => {
    const user = this.snapshot()?.user;
    if (!user) return null;

    const admin = this.currentAdministration();
    return {
      ...user,
      name: admin?.name || user.name,
      roleLabel: admin?.roleLabel || user.roleLabel,
    };
  });

  /** Organisation active et environnement prêt : condition pour travailler. */
  readonly canWork = computed(() => {
    const organization = this.organization();
    return !!organization?.active && organization.environmentReady;
  });

  readonly modules = computed(() => (this.canWork() ? (this.organization()?.modules ?? []) : []));
  readonly accessibleModules = computed(() =>
    this.modules().filter((module) => this.can(`module.${module.code}.read`)),
  );

  // -------------------------------------------------------------------------
  // Préférences d'affichage de l'organisation
  // -------------------------------------------------------------------------

  readonly displayName = computed(
    () => this.currentAdministration()?.displayName || (this.organization()?.name ?? ''),
  );
  readonly primaryColor = computed(() => this.currentAdministration()?.primaryColor ?? '#1f5fd6');
  readonly dateFormat = computed(() => this.currentAdministration()?.dateFormat ?? 'dd/MM/yyyy');
  readonly timezone = computed(() => this.currentAdministration()?.timezone ?? 'Africa/Niamey');
  readonly compactTables = computed(() => this.currentAdministration()?.compactTables ?? false);
  readonly logoDataUrl = computed(() => this.currentAdministration()?.logoDataUrl ?? '');
  readonly unreadNotifications = computed(() => this.currentAdministration()?.unread ?? 0);

  // -------------------------------------------------------------------------
  // Projets
  // -------------------------------------------------------------------------

  readonly assignmentProjects = computed(() => {
    const directory = this.projectDirectory();
    const allowed =
      this.canWork() && (this.accessibleModules().length > 0 || this.can('users.manage'));
    return allowed && directory.tenantId === this.selectedId() ? directory.projects : [];
  });

  readonly projects = computed(() =>
    this.assignmentProjects().filter((project) => !project.archived),
  );

  readonly activeProject = computed(
    () => this.projects().find((project) => project.id === this.selectedProjectId()) ?? null,
  );

  constructor() {
    this.load();

    // Un autre utilisateur se connecte dans le même onglet : on repart de zéro.
    effect(() => {
      this.auth.me();
      untracked(() => this.synchronizeIdentity());
    });
  }

  synchronizeIdentity(): void {
    const userId = this.auth.me()?.id ?? null;
    if (userId === this.boundUserId) return;

    this.boundUserId = userId;
    this.clear();
    if (userId) this.load();
  }

  load(): void {
    if (this.loading()) return;

    const generation = ++this.generation;
    this.boundUserId = this.auth.me()?.id ?? null;
    this.projectDirectory.set(EMPTY_DIRECTORY);
    this.selectedProjectId.set('');
    this.snapshot.set(null);
    this.error.set('');
    this.loading.set(true);

    this.source
      .load()
      .pipe(
        takeUntil(this.cancelRequests),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (snapshot) => {
          if (generation !== this.generation) return;
          this.snapshot.set(snapshot);
          if (!snapshot.organizations.some((org) => org.id === this.selectedId())) {
            this.selectedId.set(snapshot.organizations[0]?.id ?? '');
          }
        },
        error: () => {
          this.selectedId.set('');
          this.error.set('Impossible de charger votre espace. Réessayez.');
        },
      });
  }

  select(id: string): boolean {
    if (!this.organizations().some((org) => org.id === id)) return false;

    this.administration.set(EMPTY_ADMINISTRATION);
    this.projectDirectory.set(EMPTY_DIRECTORY);
    this.selectedProjectId.set('');
    this.selectedId.set(id);
    return true;
  }

  clear(): void {
    ++this.generation;
    this.cancelRequests.next();
    this.loading.set(false);
    this.snapshot.set(null);
    this.selectedId.set('');
    this.selectedProjectId.set('');
    this.projectDirectory.set(EMPTY_DIRECTORY);
    this.administration.set(EMPTY_ADMINISTRATION);
  }

  /** Droit d'affichage, alimenté par le store d'administration (permissions du serveur). */
  can(permission: string): boolean {
    const admin = this.currentAdministration();
    return this.canWork() && !!admin?.permissions.includes(permission);
  }

  setAdministration(
    tenantId: string,
    permissions: readonly string[],
    name: string,
    displayName: string,
    roleLabel: string,
    unread: number,
    primaryColor = '#1f5fd6',
    dateFormat = 'dd/MM/yyyy',
    timezone = 'Africa/Niamey',
    compactTables = false,
    logoDataUrl = '',
  ): void {
    this.administration.set({
      tenantId,
      permissions,
      name,
      displayName,
      roleLabel,
      unread,
      primaryColor,
      dateFormat,
      timezone,
      compactTables,
      logoDataUrl,
    });
  }

  setProjects(
    tenantId: string,
    projects: readonly WorkspaceProject[],
    referenceIds: readonly string[] = [],
  ): void {
    if (tenantId !== this.selectedId()) return;

    this.projectDirectory.set({ tenantId, projects, referenceIds });
    const visible = (id: string) =>
      !!id && projects.some((project) => project.id === id && !project.archived);
    if (visible(this.selectedProjectId())) return;

    // Après un rechargement : le projet choisi avant, sinon le premier projet disponible.
    const remembered = sessionStorage.getItem(SELECTED_PROJECT_KEY + tenantId) ?? '';
    const fallback = projects.find((project) => !project.archived)?.id ?? '';
    this.selectedProjectId.set(visible(remembered) ? remembered : fallback);
  }

  projectReferenceInUse(id: string): boolean {
    const directory = this.projectDirectory();
    return directory.tenantId === this.selectedId() && directory.referenceIds.includes(id);
  }

  selectProject(id: string): boolean {
    if (id && !this.projects().some((project) => project.id === id)) return false;

    const changing = id !== this.selectedProjectId();
    if (changing && this.projectChangeGuard && !this.projectChangeGuard()) return false;

    this.selectedProjectId.set(id);
    const tenantId = this.selectedId();
    if (tenantId) {
      if (id) sessionStorage.setItem(SELECTED_PROJECT_KEY + tenantId, id);
      else sessionStorage.removeItem(SELECTED_PROJECT_KEY + tenantId);
    }
    return true;
  }

  /** Permet à un formulaire en cours d'empêcher un changement de projet. */
  registerProjectChangeGuard(check: () => boolean): () => void {
    this.projectChangeGuard = check;
    return () => {
      if (this.projectChangeGuard === check) this.projectChangeGuard = null;
    };
  }

  private currentAdministration(): AdministrationState | null {
    const admin = this.administration();
    return admin.tenantId === this.selectedId() ? admin : null;
  }
}
