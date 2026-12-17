import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import {
  RESOURCE_LABELS,
  RoleAdminService,
  type Permission,
  type PermissionGroup,
  type RoleDetail,
} from './role-admin.service';
import { TenantAdministrationStore } from '../tenant-administration.store';
import type { RoleSummary } from '../tenant-users/user-admin.model';

type EditMode = 'create' | 'duplicate' | 'edit';

/** Comparaison sans casse ni accents (« creer » trouve « Créer »). */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/**
 * Rôles de l'organisation. Les rôles système du backend sont consultables et
 * duplicables ; seuls les rôles personnalisés sont modifiables.
 */
@Component({
  selector: 'binov-tenant-roles',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzButtonModule, NzInputModule, PageHeaderComponent],
  templateUrl: './tenant-roles.component.html',
  styleUrls: ['../tenant-administration.scss', './tenant-roles.component.scss'],
})
export class TenantRolesComponent {
  readonly store = inject(TenantAdministrationStore);
  private readonly service = inject(RoleAdminService);

  readonly roles = signal<readonly RoleSummary[]>([]);
  readonly catalog = signal<readonly PermissionGroup[]>([]);
  readonly role = signal<RoleDetail | null>(null);
  readonly editMode = signal<EditMode | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  /** Permissions cochées dans le formulaire. */
  readonly selected = signal<ReadonlySet<string>>(new Set());

  /** Vrai dès qu'une case est modifiée (le formulaire réactif ne voit pas les cases). */
  private readonly permissionsDirty = signal(false);

  /** Filtres : annuaire des rôles et liste des permissions. */
  readonly roleQuery = signal('');
  readonly permissionQuery = signal('');

  /** Domaine affiché dans le panneau de droite. */
  readonly activeResource = signal<string | null>(null);

  /** Annuaire filtré, séparé en rôles système et personnalisés. */
  readonly directory = computed(() => {
    const query = normalize(this.roleQuery());
    const matches = this.roles().filter(
      (role) => !query || normalize(`${role.name} ${role.code}`).includes(query),
    );
    return [
      { label: 'Rôles système', roles: matches.filter((role) => role.system) },
      { label: 'Rôles personnalisés', roles: matches.filter((role) => !role.system) },
    ].filter((section) => section.roles.length);
  });

  /** Catalogue réduit aux permissions qui correspondent à la recherche. */
  readonly visibleCatalog = computed(() => {
    const query = normalize(this.permissionQuery());
    if (!query) return this.catalog();
    return this.catalog()
      .map((group) => {
        // Un domaine qui correspond garde toutes ses permissions.
        if (normalize(this.resource(group)).includes(query)) return group;
        const permissions = group.permissions.filter((permission) =>
          normalize(`${this.label(permission)} ${permission.code}`).includes(query),
        );
        return { ...group, permissions };
      })
      .filter((group) => group.permissions.length);
  });

  /** Domaine courant ; repli sur le premier visible si le filtre l'a masqué. */
  readonly activeGroup = computed(() => {
    const groups = this.visibleCatalog();
    return groups.find((group) => group.resource === this.activeResource()) ?? groups[0] ?? null;
  });

  /** Permissions cochées : le formulaire en édition, le rôle en consultation. */
  readonly shown = computed<ReadonlySet<string>>(() =>
    this.editMode() ? this.selected() : new Set(this.role()?.permissions ?? []),
  );

  readonly permissionTotal = computed(() =>
    this.catalog().reduce((total, group) => total + group.permissions.length, 0),
  );

  readonly canManage = computed(() => this.store.can('roles.manage'));

  readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9_]{1,29}$/)],
    }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
  });

  constructor() {
    this.loadRoles();
    this.service.getPermissionCatalog().subscribe({
      next: (catalog) =>
        this.catalog.set(
          [...catalog].sort((a, b) => this.resource(a).localeCompare(this.resource(b))),
        ),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  // Navigation -------------------------------------------------------------------

  select(item: RoleSummary): void {
    this.editMode.set(null);
    this.success.set('');
    this.permissionQuery.set('');
    this.service.getById(item.id).subscribe({
      next: (role) => this.role.set(role),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  startCreate(): void {
    this.role.set(null);
    this.form.reset();
    this.form.controls.code.enable();
    this.resetEditor([]);
    this.editMode.set('create');
  }

  startDuplicate(role: RoleDetail): void {
    this.form.reset({
      code: `${role.code}_BIS`,
      name: `${role.name} (copie)`,
      description: role.description ?? '',
    });
    this.form.controls.code.enable();
    this.resetEditor(role.permissions);
    this.editMode.set('duplicate');
  }

  startEdit(role: RoleDetail): void {
    this.form.reset({ code: role.code, name: role.name, description: role.description ?? '' });
    // Le code d'un rôle n'est pas modifiable après création.
    this.form.controls.code.disable();
    this.resetEditor(role.permissions);
    this.editMode.set('edit');
  }

  /** Prépare le formulaire : cases du rôle, filtre vide, premier domaine. */
  private resetEditor(permissions: readonly string[]): void {
    this.selected.set(new Set(permissions));
    this.permissionsDirty.set(false);
    this.permissionQuery.set('');
    this.activeResource.set(null);
  }

  /** Lu par tenantUnsavedGuard avant de quitter la page. */
  hasUnsavedChanges(): boolean {
    return !!this.editMode() && (this.form.dirty || this.permissionsDirty());
  }

  cancel(): void {
    this.editMode.set(null);
  }

  // Permissions ------------------------------------------------------------------

  toggle(code: string): void {
    const next = new Set(this.selected());
    if (next.has(code)) next.delete(code);
    else next.add(code);
    this.selected.set(next);
    this.permissionsDirty.set(true);
  }

  toggleGroup(group: PermissionGroup): void {
    const codes = group.permissions.map((permission) => permission.code);
    const allSelected = codes.every((code) => this.selected().has(code));
    const next = new Set(this.selected());
    for (const code of codes) {
      if (allSelected) next.delete(code);
      else next.add(code);
    }
    this.selected.set(next);
    this.permissionsDirty.set(true);
  }

  /** Coche ou décoche tout le catalogue (ou seulement le résultat de la recherche). */
  setAll(granted: boolean): void {
    const next = new Set(this.selected());
    for (const group of this.visibleCatalog()) {
      for (const permission of group.permissions) {
        if (granted) next.add(permission.code);
        else next.delete(permission.code);
      }
    }
    this.selected.set(next);
    this.permissionsDirty.set(true);
  }

  label(permission: Permission): string {
    return permission.description || permission.action;
  }

  groupCount(group: PermissionGroup, granted: ReadonlySet<string> | readonly string[]): number {
    const set = granted instanceof Set ? granted : new Set(granted);
    return group.permissions.filter((permission) => set.has(permission.code)).length;
  }

  resource(group: PermissionGroup): string {
    // Ressource inconnue : « field_visit » devient « Field visit ».
    const raw = group.resource.replace(/_/g, ' ');
    return RESOURCE_LABELS[group.resource] ?? raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  // Enregistrement ---------------------------------------------------------------

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;

    const input = { ...this.form.getRawValue(), permissions: [...this.selected()] };
    const current = this.role();
    const request$ =
      this.editMode() === 'edit' && current
        ? this.service.update(current.id, input)
        : this.service.create(input);

    this.run(request$, (role) => {
      this.role.set(role);
      this.editMode.set(null);
      this.success.set(`Le rôle « ${role.name} » est enregistré.`);
      this.loadRoles();
    });
  }

  private loadRoles(): void {
    this.service.getAll().subscribe({
      next: (roles) =>
        this.roles.set(
          [...roles].sort(
            (a, b) => Number(b.system) - Number(a.system) || a.name.localeCompare(b.name),
          ),
        ),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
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
