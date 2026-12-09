import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import { BrandComponent } from '../../../shared/components/brand/brand.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

type Step = 'form' | 'done' | 'invalid';

/**
 * Page ouverte depuis le lien reçu par e-mail (`?token=…`) : choix du nouveau mot de passe.
 * Le jeton est à usage unique et de durée limitée ; il n'est ni stocké ni journalisé.
 */
@Component({
  selector: 'binov-reset-password',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    BrandComponent,
    IconComponent,
  ],
  templateUrl: './reset-password.component.html',
  styleUrl: '../login/login.component.scss',
})
export class ResetPasswordComponent {
  private readonly api = inject(ApiClient);
  private readonly destroyRef = inject(DestroyRef);

  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';

  readonly step = signal<Step>(this.token ? 'form' : 'invalid');
  readonly loading = signal(false);
  readonly visible = signal(false);
  readonly errorMessage = signal('');

  readonly form = new FormGroup({
    next: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12), Validators.maxLength(200)],
    }),
    confirm: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  submit(): void {
    if (this.loading()) return;

    this.form.markAllAsTouched();
    this.errorMessage.set('');
    const { next, confirm } = this.form.getRawValue();

    if (this.form.invalid) return;
    if (next !== confirm) {
      this.errorMessage.set('Les deux mots de passe ne correspondent pas.');
      return;
    }

    this.loading.set(true);
    this.api
      .post<void>('/auth/reset-password', { token: this.token, newPassword: next })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.form.reset();
          this.loading.set(false);
          this.step.set('done');
        },
        error: (error: unknown) => this.fail(ApiError.from(error)),
      });
  }

  private fail(failure: ApiError): void {
    this.loading.set(false);

    // Lien expiré, déjà utilisé ou inconnu : il faut refaire une demande.
    if (failure.code === 'INVALID_RESET_TOKEN') {
      this.form.reset();
      this.step.set('invalid');
      return;
    }

    this.errorMessage.set(failure.fieldErrors['newPassword'] ?? failure.message);
  }
}
