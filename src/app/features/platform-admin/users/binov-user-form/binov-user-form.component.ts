import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { BinovUserStore } from '../binov-user.store';
import { BINOV_ROLES, type BinovRoleId } from '../binov-user.model';
import { EMAIL_PATTERN } from '../binov-user.rules';

@Component({
  selector: 'binov-user-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    EmptyStateComponent,
    LoadingStateComponent,
  ],
  templateUrl: './binov-user-form.component.html',
  styleUrl: '../users.shared.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BinovUserFormComponent {
  readonly store = inject(BinovUserStore);
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, {
    initialValue: inject(ActivatedRoute).snapshot.paramMap,
  });
  readonly roles = BINOV_ROLES;
  readonly user = computed(() => {
    const id = this.params().get('id');
    return id ? this.store.find(id) : undefined;
  });
  readonly editing = computed(() => !!this.params().get('id'));
  readonly saving = signal(false);
  readonly error = signal('');
  private submitted = false;
  private patchedFor = '';
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(160),
        Validators.pattern(EMAIL_PATTERN),
      ],
    }),
    roleIds: new FormControl<readonly BinovRoleId[]>([], {
      nonNullable: true,
      validators: [(control) => (control.value.length ? null : { required: true })],
    }),
  });
  constructor() {
    this.store.load();
    effect(() => {
      const user = this.user();
      if (user && this.patchedFor !== user.id) {
        this.patchedFor = user.id;
        this.form.patchValue({ name: user.name, email: user.email, roleIds: user.roleIds });
        this.form.markAsPristine();
      }
    });
  }
  readonly ready = computed(() => !this.editing() || !!this.user());
  hasRole(id: BinovRoleId): boolean {
    return this.form.controls.roleIds.value.includes(id);
  }
  toggleRole(id: BinovRoleId): void {
    const control = this.form.controls.roleIds;
    const value = control.value;
    control.setValue(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
    control.markAsDirty();
  }
  invalid(name: 'name' | 'email' | 'roleIds'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.submitted;
  }
  submit(): void {
    this.form.markAllAsTouched();
    this.error.set('');
    if (this.form.invalid || this.saving()) return;
    const value = this.form.getRawValue();
    const user = this.user();
    this.saving.set(true);
    const request = user
      ? this.store.update(user.id, { name: value.name, email: value.email }, user.revision)
      : this.store.create({ name: value.name, email: value.email, roleIds: value.roleIds });
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.submitted = true;
        void this.router.navigate(['/platform-admin/utilisateurs', saved.id]);
      },
      error: (cause: unknown) =>
        this.error.set(cause instanceof Error ? cause.message : 'Enregistrement impossible.'),
    });
  }
}
