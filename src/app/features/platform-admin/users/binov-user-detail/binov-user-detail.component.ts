import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { BinovUserStore } from '../binov-user.store';
import {
  BINOV_PERMISSIONS,
  BINOV_ROLES,
  BINOV_ROLE_RULE,
  BINOV_USER_STATE,
  roleName,
  userPermissions,
  type BinovRoleId,
  type BinovUserCommand,
} from '../binov-user.model';

type Panel = 'none' | 'state' | 'roles';
@Component({
  selector: 'binov-user-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    DisplayDatePipe,
  ],
  templateUrl: './binov-user-detail.component.html',
  styleUrls: ['../users.shared.scss', './binov-user-detail.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BinovUserDetailComponent {
  readonly store = inject(BinovUserStore);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, {
    initialValue: inject(ActivatedRoute).snapshot.paramMap,
  });
  readonly user = computed(() => this.store.find(this.params().get('id') ?? ''));
  readonly states = BINOV_USER_STATE;
  readonly roles = BINOV_ROLES;
  readonly roleName = roleName;
  readonly rule = BINOV_ROLE_RULE;
  readonly permissions = computed(() => {
    const codes = new Set(this.user() ? userPermissions(this.user()!) : []);
    return BINOV_PERMISSIONS.filter((item) => codes.has(item.code));
  });
  readonly panel = signal<Panel>('none');
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.maxLength(500),
      (c) => (c.value.trim() ? null : { required: true }),
    ],
  });
  readonly selected = signal<readonly BinovRoleId[]>([]);
  readonly isSelf = computed(() => this.user()?.id === this.store.currentUserId);
  readonly canManage = computed(() => {
    const actor = this.store.currentUser();
    return !!actor && actor.state === 'active' && actor.roleIds.includes('super_admin');
  });
  readonly blockers = computed(() => {
    const user = this.user();
    if (!user) return [];
    const command: BinovUserCommand =
      this.panel() === 'roles'
        ? {
            action: 'roles',
            expectedRevision: user.revision,
            reason: 'x',
            roleIds: this.selected(),
          }
        : {
            action: user.state === 'active' ? 'deactivate' : 'activate',
            expectedRevision: user.revision,
            reason: 'x',
          };
    return this.store
      .issues(user, command)
      .filter((issue) => !issue.startsWith('Aucun changement'));
  });
  readonly keys = (value: Readonly<Record<string, string>> | undefined): string[] =>
    Object.keys(value ?? {});
  constructor() {
    this.store.load();
  }
  hasUnsavedChanges(): boolean {
    return this.panel() !== 'none' && (this.reason.dirty || this.panel() === 'roles');
  }
  open(panel: Panel): void {
    this.reason.reset('');
    this.error.set('');
    this.success.set('');
    this.panel.set(panel);
    this.selected.set([...(this.user()?.roleIds ?? [])]);
  }
  close(): void {
    if (this.hasUnsavedChanges() && !globalThis.confirm('Abandonner la saisie en cours ?')) return;
    this.panel.set('none');
    this.reason.reset('');
  }
  toggle(id: BinovRoleId): void {
    this.selected.update((value) =>
      value.includes(id) ? value.filter((item) => item !== id) : [...value, id],
    );
  }
  confirm(): void {
    const user = this.user();
    const panel = this.panel();
    this.reason.markAsTouched();
    if (!user || panel === 'none' || this.reason.invalid || this.blockers().length || this.saving())
      return;
    const command: BinovUserCommand =
      panel === 'roles'
        ? {
            action: 'roles',
            expectedRevision: user.revision,
            reason: this.reason.value,
            roleIds: this.selected(),
          }
        : {
            action: user.state === 'active' ? 'deactivate' : 'activate',
            expectedRevision: user.revision,
            reason: this.reason.value,
          };
    this.saving.set(true);
    this.error.set('');
    this.store
      .execute(user.id, command)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.panel.set('none');
          this.reason.reset('');
          this.success.set(panel === 'roles' ? 'Rôles mis à jour.' : 'Statut mis à jour.');
        },
        error: (cause: unknown) =>
          this.error.set(cause instanceof Error ? cause.message : 'Opération impossible.'),
      });
  }
}
