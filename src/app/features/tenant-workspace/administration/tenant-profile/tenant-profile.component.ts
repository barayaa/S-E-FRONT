import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import type { SessionView } from '../../../../core/models/auth';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { AccountService, type MfaEnrollment, type MfaStatus } from './account.service';
import type { UnsavedTenantEditor } from '../tenant-access.guard';
import { TenantAdministrationStore } from '../tenant-administration.store';

/**
 * Mon profil : coordonnées personnelles (nom et téléphone ; l'adresse et les rôles restent
 * gérés par l'administrateur), mot de passe, sessions ouvertes et double authentification.
 */
@Component({
  selector: 'binov-tenant-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    DisplayDatePipe,
  ],
  templateUrl: './tenant-profile.component.html',
  styleUrls: ['../tenant-administration.scss', './tenant-profile.scss'],
})
export class TenantProfileComponent implements UnsavedTenantEditor {
  readonly store = inject(TenantAdministrationStore);
  private readonly auth = inject(AuthSessionService);
  private readonly account = inject(AccountService);

  readonly me = this.auth.me;
  readonly roleNames = computed(() =>
    [...new Set(this.me()?.roles.map((role) => role.name))].join(', '),
  );

  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly sessions = signal<readonly SessionView[]>([]);
  readonly mfa = signal<MfaStatus | null>(null);
  /** Secret et codes de secours, affichés une seule fois pendant l'activation. */
  readonly enrollment = signal<MfaEnrollment | null>(null);

  readonly editingIdentity = signal(false);

  readonly identityForm = new FormGroup({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(30)] }),
  });

  readonly passwordForm = new FormGroup({
    current: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    next: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12), Validators.maxLength(200)],
    }),
    confirm: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly mfaCode = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
  });

  constructor() {
    this.loadSessions();
    this.account.getMfaStatus().subscribe({
      next: (status) => this.mfa.set(status),
      error: () => this.mfa.set(null),
    });
  }

  hasUnsavedChanges(): boolean {
    return this.passwordForm.dirty || this.identityForm.dirty;
  }

  // Coordonnées -------------------------------------------------------------------

  editIdentity(): void {
    const me = this.me();
    if (!me) return;

    this.identityForm.reset({
      firstName: me.firstName,
      lastName: me.lastName,
      phone: me.phone ?? '',
    });
    this.editingIdentity.set(true);
  }

  cancelIdentity(): void {
    this.identityForm.reset();
    this.editingIdentity.set(false);
  }

  saveIdentity(): void {
    this.identityForm.markAllAsTouched();
    if (this.identityForm.invalid) return;

    this.run(this.auth.updateProfile(this.identityForm.getRawValue()), () => {
      this.identityForm.reset();
      this.editingIdentity.set(false);
      this.success.set('Vos coordonnées sont enregistrées.');
    });
  }

  // Mot de passe -----------------------------------------------------------------

  changePassword(): void {
    this.passwordForm.markAllAsTouched();
    const { current, next, confirm } = this.passwordForm.getRawValue();
    if (this.passwordForm.invalid) return;
    if (next !== confirm) {
      this.error.set('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    this.run(this.auth.changePassword(current, next), () => {
      this.passwordForm.reset();
      this.success.set('Mot de passe changé. Vos autres sessions ont été fermées.');
      this.loadSessions();
    });
  }

  // Sessions ----------------------------------------------------------------------

  revokeSession(session: SessionView): void {
    this.run(this.account.revokeSession(session.id), () => {
      this.success.set('La session a été fermée.');
      this.loadSessions();
    });
  }

  revokeOthers(): void {
    if (!globalThis.confirm('Fermer toutes vos autres sessions ouvertes ?')) return;
    this.run(this.account.revokeOtherSessions(), () => {
      this.success.set('Vos autres sessions ont été fermées.');
      this.loadSessions();
    });
  }

  device(session: SessionView): string {
    const agent = session.userAgent ?? '';
    const browser = /Firefox/.test(agent)
      ? 'Firefox'
      : /Edg\//.test(agent)
        ? 'Edge'
        : /Chrome/.test(agent)
          ? 'Chrome'
          : /Safari/.test(agent)
            ? 'Safari'
            : 'Navigateur';
    const system = /Mac OS/.test(agent)
      ? 'macOS'
      : /Windows/.test(agent)
        ? 'Windows'
        : /Android/.test(agent)
          ? 'Android'
          : /iPhone|iPad/.test(agent)
            ? 'iOS'
            : /Linux/.test(agent)
              ? 'Linux'
              : '';
    return [browser, system].filter(Boolean).join(' · ');
  }

  private loadSessions(): void {
    this.account.getSessions().subscribe({
      next: (sessions) => this.sessions.set(sessions),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  // Double authentification -----------------------------------------------------

  startMfa(): void {
    this.run(this.account.startMfaEnrollment(), (enrollment) => this.enrollment.set(enrollment));
  }

  confirmMfa(): void {
    this.mfaCode.markAsTouched();
    if (this.mfaCode.invalid) return;
    this.run(this.account.confirmMfa(this.mfaCode.value), (status) => {
      this.mfa.set(status);
      this.enrollment.set(null);
      this.mfaCode.reset();
      this.success.set('Double authentification activée.');
    });
  }

  disableMfa(): void {
    this.mfaCode.markAsTouched();
    if (this.mfaCode.invalid) return;
    this.run(this.account.disableMfa(this.mfaCode.value), () => {
      this.mfa.set({ enabled: false, verifiedAt: null });
      this.mfaCode.reset();
      this.success.set('Double authentification désactivée.');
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
        const failure = ApiError.from(error);
        this.error.set(failure.fieldErrors['newPassword'] ?? failure.message);
      },
    });
  }
}
