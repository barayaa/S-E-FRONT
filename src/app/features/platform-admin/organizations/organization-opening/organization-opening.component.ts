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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { CatalogStore } from '../../catalog/catalog.store';
import { LicenseFormComponent } from '../../licenses/license-form/license-form.component';
import { OrganizationStore } from '../organization.store';
import {
  ORGANIZATION_STATUS,
  PROVISIONING_STATUS,
  INVITATION_STATUS,
  LICENSE_STATUS,
} from '../organization.model';
import { CentralInvitationStore } from '../../invitations/invitation/invitation.store';
import {
  openingIssues,
  openingStep,
  type OpeningAction,
  type OpeningCommand,
} from './organization-opening.rules';

@Component({
  selector: 'binov-organization-opening',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    IconComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    LicenseFormComponent,
  ],
  templateUrl: './organization-opening.component.html',
  styleUrl: './organization-opening.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationOpeningComponent {
  readonly store = inject(OrganizationStore);
  readonly invitationStore = inject(CentralInvitationStore);
  readonly linkedInvitation = computed(() =>
    this.invitationStore.forOrganization(this.organization()?.id ?? ''),
  );
  readonly licenses = this.store.licenseStore;
  readonly catalog = inject(CatalogStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly organization = computed(() => this.store.find(this.params().get('id') ?? ''));
  readonly license = computed(() => this.licenses.forOrganization(this.organization()?.id ?? ''));
  readonly loading = computed(
    () =>
      this.store.loading() ||
      this.licenses.loading() ||
      this.catalog.loading() ||
      this.invitationStore.loading(),
  );
  readonly dataError = computed(
    () =>
      this.store.error() ||
      this.licenses.error() ||
      this.catalog.error() ||
      this.invitationStore.error(),
  );
  readonly steps = [
    'Informations générales',
    'Licence et modules',
    'Préparation',
    'Invitation et activation',
  ];
  readonly statuses = ORGANIZATION_STATUS;
  readonly provisions = PROVISIONING_STATUS;
  readonly invitations = INVITATION_STATUS;
  readonly licenseStatuses = LICENSE_STATUS;
  readonly step = computed(() => {
    const requested = Number(this.query().get('etape'));
    return [1, 2, 3].includes(requested)
      ? requested
      : this.organization()
        ? openingStep(this.organization()!, this.license())
        : 1;
  });
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly pendingAction = signal<OpeningAction | 'issue' | null>(null);
  readonly administrator = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(120),
        (control) => (control.value.trim() ? null : { required: true }),
      ],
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
  private hydrated = '';
  private preparedCommand: OpeningCommand | undefined;
  private preparedLicenseRevision = -1;
  private preparedOrganizationId = '';
  readonly selectedModules = computed(
    () =>
      this.license()?.moduleIds.flatMap((id) =>
        this.catalog.find(id) ? [this.catalog.find(id)!] : [],
      ) ?? [],
  );
  readonly activeLicense = computed(() => {
    const license = this.license();
    return !!license && ['active', 'expiring'].includes(this.licenses.status(license));
  });
  readonly actionTitles: Record<OpeningAction | 'issue', string> = {
    issue: 'Émettre la licence',
    request_provisioning: 'Demander la préparation',
    confirm_environment: 'Confirmer la préparation',
    invite: 'Inviter l’administrateur',
    accept_invitation: 'Enregistrer l’acceptation',
    activate: 'Activer l’organisation',
  };
  readonly blockers = computed(() => {
    const action = this.pendingAction();
    const org = this.organization();
    const license = this.license();
    if (!action || !org) return [];
    if (action === 'issue')
      return license
        ? this.licenses
            .actionIssues(
              license,
              { action: 'issue', reason: this.reason.value, expectedRevision: license.revision },
              this.catalog.modules(),
            )
            .filter((issue) => !issue.includes('motif'))
        : ['Configurez la licence.'];
    return this.issues(action);
  });
  constructor() {
    this.store.load();
    this.catalog.load();
    effect(() => {
      const org = this.organization();
      if (org && org.id !== this.hydrated) {
        this.hydrated = org.id;
        this.pendingAction.set(null);
        this.success.set('');
        this.error.set('');
        this.preparedCommand = undefined;
        this.administrator.reset(
          org.administrator ?? { name: org.contactName, email: org.contactEmail },
        );
      }
    });
  }
  selectStep(step: number): void {
    if (this.busy()) return;
    this.pendingAction.set(null);
    this.error.set('');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { etape: step },
      replaceUrl: true,
    });
  }
  refresh(): void {
    this.store.load(true);
    this.catalog.load(true);
  }
  private command(action: OpeningAction): OpeningCommand {
    return {
      action,
      expectedHistoryLength: this.organization()?.history.length ?? -1,
      expectedLicenseRevision: this.license()?.revision ?? -1,
      administrator: this.administrator.getRawValue(),
    };
  }
  issues(action: OpeningAction): readonly string[] {
    const org = this.organization();
    if (org && action === 'activate')
      return this.invitationStore.issues({
        action: 'activate',
        organizationId: org.id,
        expectedRevision: this.linkedInvitation()?.revision ?? 0,
        expectedOrganizationHistoryLength: org.history.length,
        expectedLicenseRevision: this.license()?.revision ?? 0,
        reason: 'Vérification de l’activation.',
      });
    return org
      ? openingIssues(
          org,
          this.license(),
          this.catalog.modules(),
          this.licenses.clock.today(),
          this.command(action),
          this.licenses.commercial.mode,
        )
      : ['Organisation introuvable.'];
  }
  prepareAction(action: OpeningAction | 'issue'): void {
    if (this.busy()) return;
    if (action === 'invite') {
      this.administrator.markAllAsTouched();
      if (this.administrator.invalid) return;
    }
    this.preparedOrganizationId = this.organization()?.id ?? '';
    this.preparedCommand = action === 'issue' ? undefined : this.command(action);
    this.preparedLicenseRevision = this.license()?.revision ?? -1;
    this.error.set('');
    this.success.set('');
    this.reason.reset('');
    this.pendingAction.set(action);
  }
  cancelAction(): void {
    if (!this.busy()) this.pendingAction.set(null);
  }
  confirm(): void {
    const action = this.pendingAction();
    const org = this.organization();
    const license = this.license();
    if (!action || !org || this.busy() || this.loading()) return;
    if (org.id !== this.preparedOrganizationId) {
      this.pendingAction.set(null);
      return;
    }
    this.reason.markAsTouched();
    if (action === 'issue' && (this.reason.invalid || !license)) return;
    this.error.set('');
    this.busy.set(true);
    const request: Observable<unknown> =
      action === 'issue'
        ? this.licenses.execute(license!.id, {
            action: 'issue',
            reason: this.reason.value.trim(),
            expectedRevision: this.preparedLicenseRevision,
          })
        : this.store.executeOpening(org.id, this.preparedCommand ?? this.command(action));
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.pendingAction.set(null);
          this.success.set('Opération enregistrée.');
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof Error ? error.message : 'L’opération a échoué. Réessayez.',
          ),
      });
  }
}
