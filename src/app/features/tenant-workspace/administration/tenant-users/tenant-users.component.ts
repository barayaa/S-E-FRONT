import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { ListToolsComponent } from '../../../../shared/table/list-tools/list-tools.component';
import { pageSize, serverPager } from '../../../../shared/table/paginate';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, type Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { TenantAdministrationStore } from '../tenant-administration.store';
import type {
  CreatedUser,
  ProjectChoice,
  RoleAssignment,
  RoleSummary,
  ScopeLevel,
  UserDetail,
  UserListItem,
  UserStatusFilter,
} from './user-admin.model';
import { UserAdminService } from './user-admin.service';

/**
 * Utilisateurs de l'organisation : liste, fiche, création et modification.
 * Le mode (liste, création, modification, fiche) vient des données de la route.
 */
@Component({
  selector: 'binov-tenant-users',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    DisplayDatePipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    TablePagerComponent,
    ListToolsComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  templateUrl: './tenant-users.component.html',
  styleUrls: ['../tenant-administration.scss', './tenant-users.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TenantUsersComponent {
  readonly store = inject(TenantAdministrationStore);
  private readonly users = inject(UserAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly data = toSignal(this.route.data, { initialValue: this.route.snapshot.data });

  readonly mode = computed(() => String(this.data()['mode'] ?? 'list'));
  readonly id = computed(() => this.params().get('id'));

  readonly error = signal('');
  readonly success = signal('');
  readonly busy = signal(false);

  /** Lu par tenantUnsavedGuard sur les routes « nouveau » et « modifier ». */
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  // Liste ----------------------------------------------------------------------

  readonly search = new FormControl('', { nonNullable: true });
  readonly statusFilter = new FormControl<UserStatusFilter>('', { nonNullable: true });
  readonly rows = signal<readonly UserListItem[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly pager = serverPager(this.page, this.total, () => this.loadPage());

  // Fiche ----------------------------------------------------------------------

  readonly user = signal<UserDetail | null>(null);
  readonly loadingUser = signal(false);
  /**
   * Affiché une seule fois, juste après la création du compte. Transmis par l'état de
   * navigation : il n'est ni stocké ni présent dans l'adresse.
   */
  readonly created = signal<CreatedUser | null>(
    (this.router.getCurrentNavigation()?.extras.state?.['created'] as CreatedUser | undefined) ??
      null,
  );

  readonly roles = signal<readonly RoleSummary[]>([]);
  readonly projectChoices = signal<readonly ProjectChoice[]>([]);
  readonly regions = computed(() =>
    this.store.references().filter((item) => item.type === 'region' && item.active),
  );

  readonly form = new FormGroup({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(320)],
    }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(30)] }),
  });

  readonly assignmentForm = new FormGroup({
    roleId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    level: new FormControl<ScopeLevel>('organization', { nonNullable: true }),
    targetId: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => this.goToPage(1));
    this.statusFilter.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.goToPage(1));

    effect(() => {
      const mode = this.mode();
      const id = this.id();
      untracked(() => this.enter(mode, id));
    });
  }

  private enter(mode: string, id: string | null): void {
    this.error.set('');
    this.success.set('');

    if (mode === 'list') this.loadPage();
    if (mode === 'create') this.form.reset();
    if ((mode === 'detail' || mode === 'edit') && id) this.loadUser(id, mode === 'edit');
    if (mode === 'detail') this.loadAssignmentChoices();
  }

  // Liste ----------------------------------------------------------------------

  goToPage(page: number): void {
    this.page.set(page);
    this.loadPage();
  }

  private loadPage(): void {
    this.users
      .getPage({
        q: this.search.value,
        status: this.statusFilter.value,
        page: this.page() - 1,
        size: pageSize(),
      })
      .subscribe({
        next: (page) => {
          this.rows.set(page.content);
          this.total.set(page.page.totalElements);
        },
        error: (error: unknown) => this.error.set(ApiError.from(error).message),
      });
  }

  // Fiche ----------------------------------------------------------------------

  private loadUser(id: string, fillForm: boolean): void {
    this.loadingUser.set(true);
    this.users.getById(id).subscribe({
      next: (user) => {
        this.user.set(user);
        this.loadingUser.set(false);
        if (fillForm) {
          this.form.reset({
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone ?? '',
          });
        }
      },
      error: (error: unknown) => {
        this.user.set(null);
        this.loadingUser.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private loadAssignmentChoices(): void {
    if (!this.roles().length) {
      this.users.getRoles().subscribe({ next: (roles) => this.roles.set(roles) });
    }
    if (!this.projectChoices().length) {
      this.users.getProjectChoices().subscribe({
        next: (projects) => this.projectChoices.set(projects.filter((project) => project.active)),
        error: () => this.projectChoices.set([]),
      });
    }
  }

  // Création et modification ---------------------------------------------------

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;

    const organizationId = this.store.context.organization()?.id;
    const id = this.id();
    if (this.mode() === 'create' && organizationId) {
      this.run(this.users.create(organizationId, this.form.getRawValue()), (created) => {
        this.form.reset();
        void this.router.navigate(['/tenant-workspace/utilisateurs', created.id], {
          state: { created },
        });
      });
    } else if (this.mode() === 'edit' && id) {
      this.run(this.users.update(id, this.form.getRawValue()), () => {
        this.form.markAsPristine();
        void this.router.navigate(['/tenant-workspace/utilisateurs', id]);
      });
    }
  }

  // Actions sur le compte --------------------------------------------------------

  activate(user: { id: string }): void {
    this.run(this.users.activate(user.id), () => this.afterAction('Le compte est réactivé.'));
  }

  deactivate(user: { id: string; firstName: string; lastName: string }): void {
    if (!globalThis.confirm(`Désactiver le compte de ${user.firstName} ${user.lastName} ?`)) return;
    this.run(this.users.deactivate(user.id), () => this.afterAction('Le compte est désactivé.'));
  }

  unlock(user: UserDetail): void {
    this.run(this.users.unlock(user.id), () => this.afterAction('Le compte est déverrouillé.'));
  }

  // Rôles --------------------------------------------------------------------------

  assignRole(): void {
    this.assignmentForm.markAllAsTouched();
    const user = this.user();
    const organizationId = this.store.context.organization()?.id;
    const value = this.assignmentForm.getRawValue();
    if (!user || !organizationId || this.assignmentForm.invalid) return;
    if (value.level !== 'organization' && !value.targetId) {
      this.error.set('Choisissez le projet ou la région de cette affectation.');
      return;
    }

    this.busy.set(true);
    this.error.set('');
    this.users.assignRole(user.id, { ...value, organizationId }).subscribe({
      next: () => {
        this.busy.set(false);
        this.assignmentForm.reset({ level: 'organization' });
        this.afterAction('Le rôle est attribué.');
      },
      error: (error: unknown) => {
        this.busy.set(false);
        const failure = ApiError.from(error);
        // Anomalie backend B14 : un périmètre « organisation » ne couvre pas les régions.
        this.error.set(
          failure.code === 'NOT_FOUND' && value.level === 'region'
            ? 'Le serveur refuse pour l’instant les affectations par région depuis un compte sans périmètre géographique. Anomalie signalée à l’équipe backend.'
            : failure.message,
        );
      },
    });
  }

  revokeRole(assignment: RoleAssignment): void {
    const user = this.user();
    if (!user || !globalThis.confirm(`Retirer le rôle « ${assignment.roleName} » ?`)) return;
    this.run(this.users.revokeRole(user.id, assignment.assignmentId), () =>
      this.afterAction('Le rôle est retiré.'),
    );
  }

  /** Libellé du périmètre d'une affectation. */
  scope(assignment: RoleAssignment): string {
    if (assignment.projectId) {
      const project = this.projectChoices().find((item) => item.id === assignment.projectId);
      return `Projet ${project ? `${project.code} · ${project.name}` : ''}`.trim();
    }
    if (assignment.regionId) {
      const region = this.regions().find((item) => item.id === assignment.regionId);
      return `Région ${region?.name ?? ''}`.trim();
    }
    if (assignment.departmentId || assignment.communeId || assignment.villageId) {
      return 'Zone géographique';
    }
    return 'Toute l’organisation';
  }

  // Outils -------------------------------------------------------------------------

  fullName(user: { firstName: string; lastName: string }): string {
    return `${user.firstName} ${user.lastName}`.trim();
  }

  status(user: { active: boolean; mustChangePassword: boolean }): string {
    if (!user.active) return 'Désactivé';
    return user.mustChangePassword ? 'Première connexion attendue' : 'Actif';
  }

  isLocked(user: UserDetail): boolean {
    return !!user.lockedUntil && user.lockedUntil > new Date().toISOString();
  }

  isSelf(userId: string): boolean {
    return userId === this.store.context.user()?.id;
  }

  private afterAction(message: string): void {
    this.success.set(message);
    const id = this.id();
    if (this.mode() === 'list') this.loadPage();
    else if (id) this.loadUser(id, false);
  }

  private run<T>(request$: Observable<T>, done: (result: T) => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    request$.subscribe({
      next: (result) => {
        this.busy.set(false);
        done(result);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
