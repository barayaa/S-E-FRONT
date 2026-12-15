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
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { finalize, startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { OrganizationStore } from '../../organizations/organization.store';
import { CatalogStore } from '../../catalog/catalog.store';
import { LicenseStore } from '../license.store';
import {
  LICENSE_ACTION_LABELS,
  LICENSE_STATUSES,
  LicenseAction,
  LicenseCommand,
} from '../license.model';
import {
  addDays,
  configurationIssues,
  organizationLicenseIssues,
  daysBetween,
  LicenseValidationError,
} from '../license.rules';

@Component({
  selector: 'binov-license-detail',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    NzModalModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    IconComponent,
  ],
  templateUrl: './license-detail.component.html',
  styleUrl: './license-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicenseDetailComponent {
  readonly store = inject(LicenseStore);
  readonly organizations = inject(OrganizationStore);
  readonly catalog = inject(CatalogStore);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly license = computed(() => this.store.find(this.params().get('id') ?? ''));
  readonly organization = computed(() =>
    this.organizations.find(this.license()?.organizationId ?? ''),
  );
  readonly loading = computed(
    () => this.store.loading() || this.organizations.loading() || this.catalog.loading(),
  );
  readonly dataError = computed(
    () => this.store.error() || this.organizations.error() || this.catalog.error(),
  );
  readonly statuses = LICENSE_STATUSES;
  readonly actionLabels = LICENSE_ACTION_LABELS;
  readonly section = signal<'overview' | 'modules' | 'history'>('overview');
  readonly action = signal<LicenseAction | null>(null);
  readonly expectedRevision = signal(0);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly actionForm = new FormGroup({
    reason: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
    endDate: new FormControl('', { nonNullable: true }),
  });
  private readonly values = toSignal(
    this.actionForm.valueChanges.pipe(startWith(this.actionForm.getRawValue())),
  );
  readonly actionCommand = computed<LicenseCommand>(() => {
    this.values();
    const value = this.actionForm.getRawValue();
    return {
      action: this.action() ?? 'issue',
      reason: value.reason,
      endDate: value.endDate,
      expectedRevision: this.expectedRevision(),
    };
  });
  readonly organizationIssues = computed(() => organizationLicenseIssues(this.organization()));
  private handledRequest = '';
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly actionBlockers = computed(() => {
    const license = this.license();
    return license && this.action()
      ? [
          ...this.store.actionIssues(license, this.actionCommand(), this.catalog.modules()),
          ...this.organizationIssues(),
        ]
      : [];
  });
  readonly configuration = computed(() => {
    const license = this.license();
    return license ? configurationIssues(license, this.catalog.modules()) : [];
  });
  readonly eligibility = computed(() => {
    const license = this.license();
    return license ? this.store.eligibility(license, this.catalog.modules()) : [];
  });
  readonly duration = computed(() => {
    const license = this.license();
    return license ? daysBetween(license.startDate, license.endDate) + 1 : 0;
  });
  readonly selectedModules = computed(() =>
    (this.license()?.moduleIds ?? []).map((id) => ({ id, module: this.catalog.find(id) })),
  );
  readonly minimumRenewal = computed(() => {
    const license = this.license();
    return license ? addDays(license.endDate, 1) : '';
  });
  constructor() {
    this.organizations.load();
    this.catalog.load();
    this.store.load();
    effect(() => {
      const section = this.query().get('section');
      if (section === 'overview' || section === 'modules' || section === 'history')
        this.section.set(section);
    });
    effect(() => {
      const action = this.query().get('operation');
      const license = this.license();
      const key = `${license?.id}|${action}`;
      if (!license || this.loading() || !action || key === this.handledRequest) return;
      this.handledRequest = key;
      if (action === 'renew' && license.state !== 'draft' && !this.organizationIssues().length)
        this.openAction('renew');
    });
  }
  openAction(action: LicenseAction): void {
    const license = this.license();
    if (!license || this.saving() || this.organizationIssues().length) return;
    this.expectedRevision.set(license.revision);
    this.actionForm.reset({ reason: '', endDate: '' });
    this.error.set('');
    this.success.set('');
    this.action.set(action);
  }
  closeAction(): void {
    if (!this.saving()) {
      this.action.set(null);
      this.error.set('');
    }
  }
  refresh(): void {
    this.organizations.load(true);
    this.catalog.load(true);
    this.store.load(true);
  }
  confirmAction(): void {
    const license = this.license();
    if (!license || !this.action() || this.saving() || this.loading()) return;
    this.actionForm.markAllAsTouched();
    if (this.actionForm.invalid || this.actionBlockers().length) return;
    const label = this.actionLabels[this.action() ?? 'issue'];
    this.saving.set(true);
    this.error.set('');
    this.store
      .execute(license.id, this.actionCommand())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.action.set(null);
          this.success.set(`${label} : opération enregistrée.`);
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof LicenseValidationError
              ? error.message
              : 'L’opération a échoué. Aucun succès n’est annoncé ; vous pouvez réessayer.',
          ),
      });
  }
}
