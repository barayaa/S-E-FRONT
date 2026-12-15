import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { ListToolsComponent } from '../../../../shared/table/list-tools/list-tools.component';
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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { CentralInvitationStore } from './invitation.store';
import {
  CENTRAL_INVITATION_STATUS,
  INVITATION_VALIDITY_DAYS,
  type CentralInvitationCommand,
  type CentralInvitationStatus,
} from './invitation.model';

@Component({
  selector: 'binov-central-invitations',
  standalone: true,
  imports: [
    TablePagerComponent,
    ListToolsComponent,
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    IconComponent,
    StatusBadgeComponent,
    LoadingStateComponent,
    EmptyStateComponent,
  ],
  templateUrl: './invitation.component.html',
  styleUrl: './invitation.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CentralInvitationComponent {
  readonly store = inject(CentralInvitationStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly data = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly invitation = computed(() =>
    this.params().get('organizationId')
      ? this.store.forOrganization(this.params().get('organizationId')!)
      : this.store.find(this.params().get('id') ?? ''),
  );
  readonly organization = computed(() => {
    this.values();
    return this.store.organizations.find(
      this.params().get('organizationId') ??
        this.invitation()?.organizationId ??
        this.form.controls.organizationId.value,
    );
  });
  readonly list = computed(
    () =>
      !this.params().get('id') && !this.params().get('organizationId') && !this.data()['create'],
  );
  readonly creating = computed(
    () => !!this.data()['create'] || (!!this.params().get('organizationId') && !this.invitation()),
  );
  readonly statuses = CENTRAL_INVITATION_STATUS;
  readonly statusKeys: readonly CentralInvitationStatus[] = [
    'pending',
    'accepted',
    'expired',
    'revoked',
  ];
  readonly validity = INVITATION_VALIDITY_DAYS;
  readonly search = new FormControl('', { nonNullable: true });
  readonly status = new FormControl<CentralInvitationStatus | ''>('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly state = toSignal(this.status.valueChanges, { initialValue: '' });
  readonly page = signal(1);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly filtered = computed(() => {
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('fr')
        .trim();
    return this.store
      .invitations()
      .filter(
        (invitation) =>
          (!this.state() || this.store.status(invitation) === this.state()) &&
          normalize(
            `${invitation.id} ${invitation.recipientEmail} ${invitation.recipientName} ${this.store.organizations.find(invitation.organizationId)?.name ?? ''}`,
          ).includes(normalize(this.query())),
      );
  });
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / 12))),
  );
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly pager = paginate(() =>
    this.reversed() ? [...this.filtered()].reverse() : this.filtered(),
  );
  readonly rows = this.pager.items;
  readonly candidates = computed(() =>
    this.store.organizations
      .organizations()
      .filter(
        (org) =>
          org.status === 'preparing' &&
          org.invitation === 'not_sent' &&
          org.provisioning === 'ready' &&
          !this.store.forOrganization(org.id),
      ),
  );
  readonly pendingAction = signal<CentralInvitationCommand['action'] | null>(null);
  readonly actionTitles = {
    create: 'Inviter l’administrateur',
    resend: 'Renvoyer l’invitation',
    revoke: 'Révoquer l’invitation',
    activate: 'Activer l’organisation',
  };
  readonly form = new FormGroup({
    organizationId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
  });
  readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.maxLength(500),
      (control) => (control.value.trim() ? null : { required: true }),
    ],
  });
  private readonly values = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
  );
  private readonly reasonValue = toSignal(this.reason.valueChanges.pipe(startWith('')));
  private prepared: CentralInvitationCommand | null = null;
  private hydrated = '';
  readonly pendingIssues = computed(() => {
    this.reasonValue();
    return this.pendingAction() && this.prepared
      ? this.store.issues({ ...this.prepared, reason: this.reason.value })
      : [];
  });
  constructor() {
    effect(() => {
      this.query();
      this.state();
      this.page.set(1);
    });
    effect(() => {
      const key = `${this.params().get('id')}|${this.params().get('organizationId')}|${this.data()['create']}`;
      if (key !== this.hydrated) {
        this.hydrated = key;
        this.pendingAction.set(null);
        this.error.set('');
        this.success.set('');
        this.form.reset({
          organizationId: this.params().get('organizationId') ?? '',
          name: '',
          email: '',
        });
        this.reason.reset('');
      }
    });
    effect(() => {
      this.values();
      const org = this.store.organizations.find(this.form.controls.organizationId.value);
      if (
        org &&
        this.creating() &&
        !this.form.controls.name.dirty &&
        !this.form.controls.email.dirty &&
        (this.form.controls.name.value !== org.contactName ||
          this.form.controls.email.value !== org.contactEmail)
      )
        this.form.patchValue({ name: org.contactName, email: org.contactEmail });
    });
  }
  changeOrganization(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    const org = this.store.organizations.find(id);
    this.form.patchValue({
      organizationId: id,
      name: org?.contactName ?? '',
      email: org?.contactEmail ?? '',
    });
    this.form.controls.name.markAsPristine();
    this.form.controls.email.markAsPristine();
  }
  hasUnsavedChanges(): boolean {
    return (this.creating() && this.form.dirty) || (!!this.pendingAction() && this.reason.dirty);
  }
  private command(action: CentralInvitationCommand['action']): CentralInvitationCommand {
    const org = this.creating()
      ? this.store.organizations.find(this.form.controls.organizationId.value)
      : this.organization();
    return {
      action,
      organizationId: org?.id ?? '',
      expectedRevision: this.store.forOrganization(org?.id ?? '')?.revision ?? 0,
      expectedOrganizationHistoryLength: org?.history.length ?? -1,
      expectedLicenseRevision:
        this.store.organizations.licenseStore.forOrganization(org?.id ?? '')?.revision ?? 0,
      reason: 'Vérification de la configuration.',
      recipient: { name: this.form.controls.name.value, email: this.form.controls.email.value },
    };
  }
  issues(action: CentralInvitationCommand['action']): readonly string[] {
    return this.store.issues(this.command(action));
  }
  prepare(action: CentralInvitationCommand['action']): void {
    if (this.saving() || this.store.busy()) return;
    if (action === 'create') {
      this.form.markAllAsTouched();
      if (this.form.invalid) return;
    }
    const command = this.command(action);
    const issues = this.store.issues(command);
    if (issues.length) {
      this.error.set(issues.join(' '));
      return;
    }
    this.prepared = command;
    this.reason.reset('');
    this.pendingAction.set(action);
    this.error.set('');
    this.success.set('');
  }
  cancel(): void {
    if (!this.saving()) {
      this.pendingAction.set(null);
      this.reason.markAsPristine();
    }
  }
  confirm(): void {
    if (!this.prepared || this.saving() || this.store.busy() || !this.pendingAction()) return;
    this.reason.markAsTouched();
    if (this.reason.invalid || this.pendingIssues().length) return;
    const action = this.prepared.action;
    this.saving.set(true);
    this.error.set('');
    this.store
      .execute({ ...this.prepared, reason: this.reason.value })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.pendingAction.set(null);
          this.reason.markAsPristine();
          this.form.markAsPristine();
          this.success.set('Opération enregistrée.');
          if (action === 'create')
            void this.router.navigate(['/platform-admin/invitations', result.invitation.id]);
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof Error ? error.message : 'Opération impossible. Réessayez.',
          ),
      });
  }
}
