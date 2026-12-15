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
import { finalize } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ProvisioningStore } from '../provisioning.store';
import {
  PROVISIONING_OPERATION_STATUS,
  PROVISIONING_STEPS,
  type ProvisioningCommand,
  type ProvisioningOperation,
  type ProvisioningOperationStatus,
} from '../provisioning.model';

@Component({
  selector: 'binov-provisioning-list',
  standalone: true,
  imports: [
    TablePagerComponent,
    ListToolsComponent,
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
  templateUrl: './provisioning-list.component.html',
  styleUrls: ['../provisioning.component.scss', './provisioning-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProvisioningListComponent {
  readonly store = inject(ProvisioningStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly statuses = PROVISIONING_OPERATION_STATUS;
  readonly statusKeys: readonly ProvisioningOperationStatus[] = ['running', 'failed', 'succeeded'];
  readonly search = new FormControl('', { nonNullable: true });
  readonly status = new FormControl<ProvisioningOperationStatus | ''>('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly state = toSignal(this.status.valueChanges, { initialValue: '' });
  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly page = signal(1);
  readonly editor = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly filtered = computed(() => {
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('fr')
        .trim();
    const organizationId = this.params().get('organisation');
    return this.store
      .operations()
      .filter(
        (item) =>
          (!organizationId || item.organizationId === organizationId) &&
          (!this.state() || item.status === this.state()) &&
          normalize(
            `${item.id} ${item.organizationId} ${this.store.organizations.find(item.organizationId)?.name ?? ''}`,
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
          org.provisioning === 'not_started' &&
          !this.store.forOrganization(org.id),
      ),
  );
  readonly requestForm = new FormGroup({
    organizationId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    reason: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });
  private prepared: ProvisioningCommand | null = null;
  readonly confirming = signal(false);
  constructor() {
    effect(() => {
      this.query();
      this.state();
      this.page.set(1);
    });
  }
  currentStep(operation: ProvisioningOperation): string | undefined {
    return operation.steps.find((step) => step.status === 'running' || step.status === 'failed')
      ?.key;
  }
  stepName(key: string | undefined): string {
    return PROVISIONING_STEPS.find((step) => step.key === key)?.name ?? 'Environnement prêt';
  }
  reset(): void {
    this.search.reset('');
    this.status.reset('');
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }
  prepare(): void {
    this.requestForm.markAllAsTouched();
    if (this.requestForm.invalid || this.store.busy() || this.saving()) return;
    const value = this.requestForm.getRawValue();
    const org = this.store.organizations.find(value.organizationId);
    if (!org) return;
    const command: ProvisioningCommand = {
      action: 'request',
      ...value,
      expectedRevision: 0,
      expectedOrganizationHistoryLength: org.history.length,
      expectedLicenseRevision:
        this.store.organizations.licenseStore.forOrganization(org.id)?.revision ?? 0,
    };
    const issues = this.store.issues(command);
    if (issues.length) {
      this.error.set(issues.join(' '));
      return;
    }
    this.prepared = command;
    this.confirming.set(true);
    this.error.set('');
  }
  confirm(): void {
    if (!this.prepared || this.saving() || this.store.busy()) return;
    this.saving.set(true);
    this.error.set('');
    this.store
      .execute(this.prepared)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.confirming.set(false);
          this.editor.set(false);
          this.requestForm.markAsPristine();
          void this.router.navigate(['/platform-admin/provisionnement', result.operation.id]);
        },
        error: (error: unknown) => {
          this.error.set(error instanceof Error ? error.message : 'Demande non enregistrée.');
          this.confirming.set(false);
        },
      });
  }
}
