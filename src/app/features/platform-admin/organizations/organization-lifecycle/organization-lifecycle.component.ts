import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { CentralInvitationStore } from '../../invitations/invitation/invitation.store';
import { CatalogStore } from '../../catalog/catalog.store';
import { OrganizationStore } from '../organization.store';
import {
  ORGANIZATION_STATUS,
  LICENSE_STATUS,
  PROVISIONING_STATUS,
  INVITATION_STATUS,
  type Organization,
} from '../organization.model';
import {
  organizationLifecycleIssues,
  type OrganizationLifecycleAction,
  type OrganizationLifecycleCommand,
} from './organization-lifecycle.rules';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';

@Component({
  selector: 'binov-organization-lifecycle',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    IconComponent,
    StatusBadgeComponent,
    LoadingStateComponent,
  ],
  templateUrl: './organization-lifecycle.component.html',
  styleUrl: './organization-lifecycle.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationLifecycleComponent {
  readonly organization = input.required<Organization>();
  readonly requestedAction = input<string | null>(null);
  readonly store = inject(OrganizationStore);
  readonly invitations = inject(CentralInvitationStore);
  readonly catalog = inject(CatalogStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly statuses = ORGANIZATION_STATUS;
  readonly licenses = LICENSE_STATUS;
  readonly provisions = PROVISIONING_STATUS;
  readonly invitationStatuses = INVITATION_STATUS;
  readonly linkedLicense = computed(() =>
    this.store.licenseStore.forOrganization(this.organization().id),
  );
  readonly linkedInvitation = computed(() =>
    this.invitations.forOrganization(this.organization().id),
  );
  readonly loading = computed(
    () =>
      this.store.loading() ||
      this.store.licenseStore.loading() ||
      this.invitations.loading() ||
      this.catalog.loading(),
  );
  readonly dataError = computed(
    () =>
      this.store.error() ||
      this.store.licenseStore.error() ||
      this.invitations.error() ||
      this.catalog.error(),
  );
  readonly saving = signal(false);
  readonly pending = signal<OrganizationLifecycleAction | null>(null);
  readonly error = signal('');
  readonly success = signal('');
  readonly titles: Record<OrganizationLifecycleAction, string> = {
    suspend: 'Suspendre l’organisation',
    reactivate: 'Réactiver l’organisation',
    archive: 'Archiver l’organisation',
    restore: 'Restaurer le dossier',
  };
  readonly explanations: Record<OrganizationLifecycleAction, string> = {
    suspend:
      'L’accès de l’organisation sera interrompu. La licence, les comptes et les données seront conservés.',
    reactivate:
      'L’accès sera rétabli si la licence, l’environnement et le compte administrateur sont prêts.',
    archive:
      'Le dossier sera placé en archive. Aucun compte, document ou historique ne sera supprimé.',
    restore:
      'Le dossier reprendra son état non actif précédent. Cette restauration ne réactive pas l’accès client.',
  };
  readonly form = new FormGroup({
    reason: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(500),
        (control) => (control.value.trim() ? null : { required: true }),
      ],
    }),
    confirmationId: new FormControl('', { nonNullable: true }),
  });
  private readonly values = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
  );
  private prepared: OrganizationLifecycleCommand | null = null;
  private hydrated = '';
  private handledRequest = '';
  readonly blockers = computed(() => {
    this.values();
    return this.pending() && this.prepared
      ? this.check({ ...this.prepared, ...this.form.getRawValue() })
      : [];
  });
  readonly transitions = computed(() =>
    this.organization().history.filter((event) => !!event.transition),
  );
  constructor() {
    effect(() => {
      const id = this.organization().id;
      if (id !== this.hydrated) {
        this.hydrated = id;
        this.pending.set(null);
        this.error.set('');
        this.success.set('');
        this.form.reset({ reason: '', confirmationId: '' });
      }
    });
    effect(() => {
      const action = this.requestedAction();
      const key = `${this.organization().id}|${action}`;
      if (this.loading() || !action || key === this.handledRequest) return;
      this.handledRequest = key;
      if (['suspend', 'reactivate', 'archive', 'restore'].includes(action))
        this.prepare(action as OrganizationLifecycleAction);
    });
  }
  private command(action: OrganizationLifecycleAction): OrganizationLifecycleCommand {
    const org = this.organization();
    return {
      action,
      organizationId: org.id,
      expectedStatus: org.status,
      expectedHistoryLength: org.history.length,
      expectedLicenseRevision: this.linkedLicense()?.revision ?? 0,
      expectedInvitationRevision: this.linkedInvitation()?.revision ?? 0,
      reason: 'Vérification de la configuration.',
      confirmationId: org.id,
    };
  }
  private check(command: OrganizationLifecycleCommand): readonly string[] {
    return organizationLifecycleIssues(
      this.organization(),
      this.linkedLicense(),
      this.linkedInvitation(),
      this.catalog.modules(),
      command,
      this.invitations.clock.now(),
      this.store.licenseStore.commercial.mode,
    );
  }
  issues(action: OrganizationLifecycleAction): readonly string[] {
    return this.check(this.command(action));
  }
  prepare(action: OrganizationLifecycleAction): void {
    if (this.loading() || this.saving() || this.dataError()) return;
    const issues = this.issues(action);
    if (issues.length) {
      this.error.set(issues.join(' '));
      return;
    }
    this.prepared = this.command(action);
    this.form.reset({ reason: '', confirmationId: '' });
    this.pending.set(action);
    this.error.set('');
    this.success.set('');
  }
  cancel(): void {
    if (!this.saving()) this.pending.set(null);
  }
  confirm(): void {
    if (!this.prepared || !this.pending() || this.saving() || this.loading()) return;
    this.form.markAllAsTouched();
    if (
      this.form.invalid ||
      this.blockers().length ||
      this.prepared.organizationId !== this.organization().id
    )
      return;
    this.saving.set(true);
    this.error.set('');
    this.store
      .executeLifecycle({ ...this.prepared, ...this.form.getRawValue() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.pending.set(null);
          this.form.markAsPristine();
          this.success.set('Opération administrative enregistrée.');
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof Error ? error.message : 'L’opération a échoué. Réessayez.',
          ),
      });
  }
  hasUnsavedChanges(): boolean {
    return !!this.pending() && this.form.dirty;
  }
  refresh(): void {
    this.store.load(true);
    this.catalog.load(true);
    this.invitations.load(true);
  }
}
