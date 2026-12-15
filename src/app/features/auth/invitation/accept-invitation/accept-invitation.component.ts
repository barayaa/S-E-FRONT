import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, map, timer } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import {
  ADMINISTRATOR_INVITATION_ACCESS,
  type PublicAdministratorInvitation,
} from '../../../../core/models/administrator-invitation';
import { DemoSessionService } from '../../../../core/services/demo-session.service';
import { BrandComponent } from '../../../../shared/components/brand/brand.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';

@Component({
  selector: 'binov-accept-invitation',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    BrandComponent,
    IconComponent,
    LoadingStateComponent,
  ],
  templateUrl: './accept-invitation.component.html',
  styleUrl: './accept-invitation.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcceptInvitationComponent {
  private readonly access = inject(ADMINISTRATOR_INVITATION_ACCESS);
  private readonly session = inject(DemoSessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private generation = 0;
  readonly invitation = signal<PublicAdministratorInvitation | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly accepted = signal(false);
  readonly visible = signal(false);
  private readonly now = toSignal(timer(0, 60000).pipe(map(() => new Date().toISOString())), {
    initialValue: new Date().toISOString(),
  });
  readonly status = computed(() => {
    const invitation = this.invitation();
    return invitation?.status === 'pending' &&
      invitation.expiresAt &&
      invitation.expiresAt <= this.now()
      ? 'expired'
      : invitation?.status;
  });
  readonly form = new FormGroup(
    {
      name: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.maxLength(120),
          (control) => (control.value.trim() ? null : { required: true }),
        ],
      }),
      jobTitle: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(120)] }),
      phone: new FormControl('', {
        nonNullable: true,
        validators: [Validators.pattern(/^(?=(?:\D*\d){7,20}\D*$)[+\d\s().-]{7,30}$/)],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.minLength(12),
          Validators.maxLength(128),
          (control) => (control.value.trim() ? null : { required: true }),
        ],
      }),
      confirmation: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    },
    {
      validators: [
        (control: AbstractControl) =>
          control.get('password')?.value === control.get('confirmation')?.value
            ? null
            : { passwordMismatch: true },
      ],
    },
  );
  constructor() {
    effect((onCleanup) => {
      const id = this.params().get('id') ?? '';
      const revision = Number(this.params().get('revision'));
      const generation = ++this.generation;
      this.loading.set(true);
      this.error.set('');
      this.invitation.set(null);
      this.accepted.set(false);
      this.form.reset();
      if (!Number.isSafeInteger(revision) || revision < 1) {
        this.error.set('Ce lien d’invitation n’est pas valide.');
        this.loading.set(false);
        return;
      }
      const subscription = this.access.read(id, revision).subscribe({
        next: (invitation) => {
          if (generation !== this.generation) return;
          this.invitation.set(invitation);
          this.form.patchValue({ name: invitation.name });
          this.loading.set(false);
        },
        error: (error: unknown) => {
          if (generation !== this.generation) return;
          this.error.set(
            error instanceof Error ? error.message : 'Cette invitation est indisponible.',
          );
          this.loading.set(false);
        },
      });
      onCleanup(() => {
        ++this.generation;
        subscription.unsubscribe();
      });
    });
    this.destroyRef.onDestroy(() => {
      this.form.controls.password.reset();
      this.form.controls.confirmation.reset();
    });
  }
  submit(): void {
    const invitation = this.invitation();
    if (!invitation || this.saving() || this.status() !== 'pending' || !invitation.ready) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const profile = {
      name: this.form.controls.name.value,
      phone: this.form.controls.phone.value,
      jobTitle: this.form.controls.jobTitle.value,
    };
    const generation = this.generation;
    this.saving.set(true);
    this.error.set('');
    // Les secrets ne sont ni transmis à l'adaptateur mémoire, ni conservés dans le profil ou l'historique.
    this.form.controls.password.reset();
    this.form.controls.confirmation.reset();
    this.access
      .accept({ id: invitation.id, expectedRevision: invitation.revision, profile })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (result) => {
          if (generation !== this.generation) return;
          this.session.enterTenant(result.identity.email);
          this.accepted.set(true);
        },
        error: (error: unknown) => {
          if (generation === this.generation)
            this.error.set(
              error instanceof Error ? error.message : 'L’acceptation a échoué. Réessayez.',
            );
        },
      });
  }
}
