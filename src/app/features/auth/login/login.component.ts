import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { DemoSessionService } from '../../../core/services/demo-session.service';
import { BrandComponent } from '../../../shared/components/brand/brand.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

type Workspace = 'tenant' | 'admin';

/**
 * Connexion.
 * - « Mon organisation » : session réelle auprès du backend S&E.
 * - « Administration BINOV » : espace de démonstration local, sans serveur.
 */
@Component({
  selector: 'binov-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    BrandComponent,
    IconComponent,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthSessionService);
  private readonly demoSession = inject(DemoSessionService);

  readonly recovery = this.route.snapshot.data['recovery'] === true;

  readonly visible = signal(false);
  readonly loading = signal(false);
  readonly sent = signal(false);
  readonly navigationError = signal(false);
  readonly errorMessage = signal(
    this.route.snapshot.queryParamMap.get('session') === 'expiree'
      ? 'Votre session a expiré. Reconnectez-vous.'
      : '',
  );

  readonly workspace = new FormControl<Workspace>(
    this.route.snapshot.queryParamMap.get('espace') === 'admin' ? 'admin' : 'tenant',
    { nonNullable: true },
  );

  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    mfaCode: new FormControl('', { nonNullable: true }),
  });

  /** Le serveur ne signale pas qu'un code est attendu (B50) : l'utilisateur l'indique lui-même. */
  readonly useMfa = signal(false);

  /** Étape imposée par le backend (`mustChangePassword`) avant d'ouvrir l'espace. */
  readonly mustChange = signal(false);
  private currentPassword = '';
  readonly passwordForm = new FormGroup({
    next: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12), Validators.maxLength(200)],
    }),
    confirm: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  get emailInvalid(): boolean {
    return this.form.controls.email.touched && this.form.controls.email.invalid;
  }

  get passwordInvalid(): boolean {
    return this.form.controls.password.touched && this.form.controls.password.invalid;
  }

  submit(): void {
    if (this.loading()) return;

    if (this.recovery) {
      this.form.controls.email.markAsTouched();
      if (this.form.controls.email.invalid) return;
    } else {
      this.form.markAllAsTouched();
      if (this.form.invalid) return;
    }

    this.loading.set(true);
    this.navigationError.set(false);
    this.errorMessage.set('');

    if (this.recovery) this.requestPasswordReset();
    else if (this.workspace.value === 'tenant') this.signInToOrganization();
    else this.enterAdministrationDemo();
  }

  submitNewPassword(): void {
    if (this.loading()) return;

    this.passwordForm.markAllAsTouched();
    this.errorMessage.set('');
    const { next, confirm } = this.passwordForm.getRawValue();

    if (this.passwordForm.invalid) return;
    if (next !== confirm) {
      this.errorMessage.set('Les deux mots de passe ne correspondent pas.');
      return;
    }
    if (next === this.currentPassword) {
      this.errorMessage.set('Choisissez un mot de passe différent de l’actuel.');
      return;
    }

    this.loading.set(true);
    this.auth
      .changePassword(this.currentPassword, next)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.currentPassword = '';
          this.passwordForm.reset();
          this.mustChange.set(false);
          this.open('/tenant-workspace');
        },
        error: (error: unknown) => {
          this.loading.set(false);
          const failure = ApiError.from(error);
          this.errorMessage.set(failure.fieldErrors['newPassword'] ?? failure.message);
        },
      });
  }

  // -------------------------------------------------------------------------
  // Parcours
  // -------------------------------------------------------------------------

  /** Connexion réelle : jetons du backend, profil `/auth/me`, puis espace organisation. */
  private signInToOrganization(): void {
    const { email, password, mfaCode } = this.form.getRawValue();
    const code = this.useMfa() ? mfaCode.replace(/\s/g, '') : undefined;

    this.auth
      .login(email, password, code || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => {
          this.form.reset();
          if (me.mustChangePassword) {
            this.currentPassword = password;
            this.loading.set(false);
            this.mustChange.set(true);
            return;
          }
          this.open('/tenant-workspace');
        },
        error: (error: unknown) => {
          const failure = ApiError.from(error);
          this.form.controls.mfaCode.reset();
          this.loading.set(false);

          // B50 : mot de passe correct, code attendu. On garde le mot de passe saisi.
          if (failure.code === 'MFA_REQUIRED') {
            const wasAsked = this.useMfa();
            this.useMfa.set(true);
            this.errorMessage.set(
              wasAsked
                ? 'Code de vérification incorrect ou expiré. Réessayez.'
                : 'Saisissez le code de votre application d’authentification (ou un code de secours).',
            );
            return;
          }

          this.form.controls.password.reset();
          this.errorMessage.set(this.loginError(failure));
        },
      });
  }

  /** Réponse volontairement neutre : elle ne révèle pas si le compte existe. */
  private requestPasswordReset(): void {
    this.api
      .post<void>('/auth/forgot-password', { email: this.form.controls.email.value.trim() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.showResetSent(),
        error: (error: unknown) => {
          const failure = ApiError.from(error);
          if (failure.code === 'TOO_MANY_REQUESTS' || failure.code === 'NETWORK_ERROR') {
            this.loading.set(false);
            this.errorMessage.set(failure.message);
            return;
          }
          // Sans serveur d'envoi configuré, annoncer un e-mail serait mentir.
          if (failure.code === 'SERVICE_UNAVAILABLE') {
            this.loading.set(false);
            this.errorMessage.set(
              'L’envoi d’e-mails n’est pas configuré. Demandez à votre administrateur de ' +
                'réinitialiser votre mot de passe.',
            );
            return;
          }
          this.showResetSent();
        },
      });
  }

  /** Avec un code de vérification, un refus peut aussi venir d'un code faux ou expiré. */
  private loginError(failure: ApiError): string {
    if (this.useMfa() && failure.code === 'INVALID_CREDENTIALS') {
      return 'Adresse e-mail, mot de passe ou code de vérification incorrect.';
    }
    return failure.message;
  }

  /** Espace d'administration BINOV : démonstration locale, aucun mot de passe transmis. */
  private enterAdministrationDemo(): void {
    try {
      this.demoSession.enter();
    } catch {
      this.form.controls.password.reset();
      this.loading.set(false);
      this.navigationError.set(true);
      return;
    }
    this.form.reset();
    this.open('/platform-admin', () => this.demoSession.leave());
  }

  private showResetSent(): void {
    this.sent.set(true);
    this.form.reset();
    this.loading.set(false);
  }

  private open(url: string, onFailure?: () => void): void {
    void this.router
      .navigateByUrl(url)
      .then((success) => {
        this.loading.set(false);
        if (!success) {
          onFailure?.();
          this.navigationError.set(true);
        }
      })
      .catch(() => {
        onFailure?.();
        this.loading.set(false);
        this.navigationError.set(true);
      });
  }
}
