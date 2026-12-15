import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  DestroyRef,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ProvisioningStore } from '../provisioning.store';
import {
  PROVISIONING_FAILURES,
  PROVISIONING_FAILURE_STEP,
  PROVISIONING_OPERATION_STATUS,
  PROVISIONING_STEPS,
  PROVISIONING_STEP_STATUS,
  type ProvisioningAction,
  type ProvisioningCommand,
  type ProvisioningFailureCode,
  type ProvisioningStepKey,
} from '../provisioning.model';

@Component({
  selector: 'binov-provisioning-detail',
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
    LoadingStateComponent,
    EmptyStateComponent,
  ],
  templateUrl: './provisioning-detail.component.html',
  styleUrls: ['../provisioning.component.scss', './provisioning-detail.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProvisioningDetailComponent {
  readonly store = inject(ProvisioningStore);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly operation = computed(() =>
    this.params().get('organizationId')
      ? this.store.forOrganization(this.params().get('organizationId')!)
      : this.store.find(this.params().get('id') ?? ''),
  );
  readonly organization = computed(() =>
    this.store.organizations.find(
      this.params().get('organizationId') ?? this.operation()?.organizationId ?? '',
    ),
  );
  readonly license = computed(() =>
    this.store.organizations.licenseStore.forOrganization(this.organization()?.id ?? ''),
  );
  readonly statuses = PROVISIONING_OPERATION_STATUS;
  readonly stepStatuses = PROVISIONING_STEP_STATUS;
  readonly definitions = PROVISIONING_STEPS;
  readonly pendingAction = signal<ProvisioningAction | null>(null);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly titles: Record<ProvisioningAction, string> = {
    request: 'Demander la préparation',
    retry: 'Relancer la préparation',
    advance: 'Confirmer l’étape en cours',
    fail: 'Signaler un échec',
    complete: 'Confirmer la préparation',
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
    failureCode: new FormControl<ProvisioningFailureCode>('PRECHECK_FAILED', { nonNullable: true }),
  });
  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
  );
  private prepared: ProvisioningCommand | null = null;
  private hydrated = '';
  readonly currentStep = computed(() =>
    this.operation()?.steps.find((step) => step.status === 'running' || step.status === 'failed'),
  );
  readonly failures = computed(() =>
    (Object.keys(PROVISIONING_FAILURES) as ProvisioningFailureCode[])
      .filter((key) => PROVISIONING_FAILURE_STEP[key] === this.currentStep()?.key)
      .map((key) => ({ key, ...PROVISIONING_FAILURES[key] })),
  );
  readonly pendingIssues = computed(() => {
    this.formValue();
    return this.pendingAction() && this.prepared
      ? this.store.issues({ ...this.prepared, ...this.form.getRawValue() })
      : [];
  });
  constructor() {
    effect(() => {
      const key = `${this.params().get('organizationId') ?? this.params().get('id')}|${this.operation()?.id ?? ''}`;
      if (key !== this.hydrated) {
        this.hydrated = key;
        this.pendingAction.set(null);
        this.error.set('');
        this.success.set('');
        this.form.reset({ reason: '', failureCode: 'PRECHECK_FAILED' });
      }
    });
  }
  stepName(key: ProvisioningStepKey | null | undefined): string {
    return (
      PROVISIONING_STEPS.find((step) => step.key === key)?.name ?? 'Préparation de l’environnement'
    );
  }
  stepDescription(key: ProvisioningStepKey): string {
    return PROVISIONING_STEPS.find((step) => step.key === key)?.description ?? '';
  }
  private command(action: ProvisioningAction): ProvisioningCommand {
    return {
      action,
      organizationId: this.organization()?.id ?? '',
      expectedRevision: this.operation()?.revision ?? 0,
      expectedOrganizationHistoryLength: this.organization()?.history.length ?? -1,
      expectedLicenseRevision: this.license()?.revision ?? 0,
      reason: 'Vérification de la configuration.',
    };
  }
  issues(action: ProvisioningAction): readonly string[] {
    return this.store.issues(this.command(action));
  }
  prepare(action: ProvisioningAction): void {
    if (this.saving() || this.store.busy()) return;
    this.prepared = this.command(action);
    this.form.reset({ reason: '', failureCode: this.failures()[0]?.key ?? 'PRECHECK_FAILED' });
    this.pendingAction.set(action);
    this.error.set('');
    this.success.set('');
  }
  cancel(): void {
    if (!this.saving()) this.pendingAction.set(null);
  }
  confirm(): void {
    if (!this.prepared || !this.pendingAction() || this.saving() || this.store.busy()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid || this.pendingIssues().length) return;
    if (this.prepared.organizationId !== this.organization()?.id) {
      this.cancel();
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.store
      .execute({ ...this.prepared, ...this.form.getRawValue() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.pendingAction.set(null);
          this.form.markAsPristine();
          this.success.set('Opération enregistrée.');
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof Error ? error.message : 'L’opération a échoué. Réessayez.',
          ),
      });
  }
}
