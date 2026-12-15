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
  type PermissionGroup,
  type RoleDetail,
} from './role-admin.service';
import { TenantAdministrationStore } from '../tenant-administration.store';
import type { RoleSummary } from '../tenant-users/user-admin.model';

type EditMode = 'create' | 'duplicate' | 'edit';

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
    this.service.getById(item.id).subscribe({
      next: (role) => this.role.set(role),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  startCreate(): void {
    this.role.set(null);
    this.form.reset();
    this.form.controls.code.enable();
    this.selected.set(new Set());
    this.editMode.set('create');
  }

  startDuplicate(role: RoleDetail): void {
    this.form.reset({
      code: `${role.code}_BIS`,
      name: `${role.name} (copie)`,
      description: role.description ?? '',
    });
    this.form.controls.code.enable();
    this.selected.set(new Set(role.permissions));
    this.editMode.set('duplicate');
  }

  startEdit(role: RoleDetail): void {
    this.form.reset({ code: role.code, name: role.name, description: role.description ?? '' });
    // Le code d'un rôle n'est pas modifiable après création.
    this.form.controls.code.disable();
    this.selected.set(new Set(role.permissions));
    this.editMode.set('edit');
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
  }

  groupCount(group: PermissionGroup, granted: ReadonlySet<string> | readonly string[]): number {
    const set = granted instanceof Set ? granted : new Set(granted);
    return group.permissions.filter((permission) => set.has(permission.code)).length;
  }

  resource(group: PermissionGroup): string {
    return RESOURCE_LABELS[group.resource] ?? group.resource;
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
