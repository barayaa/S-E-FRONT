import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { finalize, startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { OrganizationStore } from '../../organizations/organization.store';
import { CatalogStore } from '../../catalog/catalog.store';
import { LicenseStore } from '../license.store';
import type { LicenseInformation } from '../license.model';
import {
  configurationIssues,
  organizationLicenseIssues,
  daysBetween,
  isCivilDate,
  LicenseValidationError,
} from '../license.rules';

@Component({
  selector: 'binov-license-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    LoadingStateComponent,
    EmptyStateComponent,
    IconComponent,
  ],
  templateUrl: './license-form.component.html',
  styleUrl: './license-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicenseFormComponent {
  readonly store = inject(LicenseStore);
  readonly organizations = inject(OrganizationStore);
  readonly catalog = inject(CatalogStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly forOrganization = input('');
  readonly saved = output<string>();
  readonly id = computed(() =>
    this.forOrganization()
      ? (this.store.forOrganization(this.forOrganization())?.id ?? null)
      : this.params().get('id'),
  );
  readonly license = computed(() => this.store.find(this.id() ?? ''));
  readonly editing = computed(() => this.id() !== null);
  readonly ready = computed(
    () => this.store.loaded() && this.organizations.loaded() && this.catalog.loaded(),
  );
  readonly loading = computed(
    () => this.store.loading() || this.organizations.loading() || this.catalog.loading(),
  );
  readonly dataError = computed(
    () => this.store.error() || this.organizations.error() || this.catalog.error(),
  );
  readonly candidates = computed(() =>
    this.organizations
      .organizations()
      .filter(
        (org) =>
          (!this.forOrganization() || org.id === this.forOrganization()) &&
          (org.status !== 'archived' || org.id === this.license()?.organizationId) &&
          (!this.store.forOrganization(org.id) || org.id === this.license()?.organizationId),
      ),
  );
  readonly baseModules = computed(() =>
    this.catalog.modules().filter((module) => module.systemDefined && module.category === 'base'),
  );
  readonly otherModules = computed(() =>
    this.catalog
      .modules()
      .filter((module) => !this.baseModules().some((base) => base.id === module.id)),
  );
  readonly saving = signal(false);
  readonly error = signal('');
  readonly savedId = signal('');
  readonly attempted = signal(false);
  readonly form = new FormGroup({
    organizationId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    moduleIds: new FormControl<readonly string[]>([], { nonNullable: true }),
    conditions: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(3000)],
    }),
    changeReason: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
  });
  private readonly values = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
  );
  readonly information = computed<LicenseInformation>(() => {
    this.values();
    const { changeReason, ...information } = this.form.getRawValue();
    return information;
  });
  readonly organizationIssues = computed(() =>
    organizationLicenseIssues(this.organizations.find(this.information().organizationId)),
  );
  readonly issues = computed(() => [
    ...(this.editing() && this.license()?.state !== 'draft'
      ? this.store.eligibility(this.information(), this.catalog.modules())
      : configurationIssues(this.information(), this.catalog.modules())),
    ...this.organizationIssues(),
  ]);
  readonly eligibility = computed(() =>
    this.store.eligibility(this.information(), this.catalog.modules()),
  );
  readonly duration = computed(() => {
    const value = this.information();
    return isCivilDate(value.startDate) &&
      isCivilDate(value.endDate) &&
      value.endDate >= value.startDate
      ? daysBetween(value.startDate, value.endDate) + 1
      : 0;
  });
  readonly selectedModules = computed(() =>
    this.catalog.modules().filter((module) => this.information().moduleIds.includes(module.id)),
  );
  private embeddedOrganizationId = '';
  private hydratedId = '';
  private initialized = false;
  private expectedRevision = 0;
  constructor() {
    this.organizations.load();
    this.catalog.load();
    this.store.load();
    effect(() => {
      const target = this.forOrganization();
      if (target && target !== this.embeddedOrganizationId) {
        this.embeddedOrganizationId = target;
        this.hydratedId = '';
        this.initialized = false;
        this.savedId.set('');
        this.error.set('');
        this.attempted.set(false);
        this.form.reset({
          organizationId: target,
          startDate: '',
          endDate: '',
          moduleIds: [],
          conditions: '',
          changeReason: '',
        });
        this.form.controls.changeReason.setValidators([Validators.maxLength(500)]);
        this.form.controls.changeReason.updateValueAndValidity();
      }
      if (!this.ready()) return;
      const license = this.license();
      if (license && this.hydratedId !== license.id) {
        this.hydratedId = license.id;
        this.expectedRevision = license.revision;
        this.form.reset({
          organizationId: license.organizationId,
          startDate: license.startDate,
          endDate: license.endDate,
          moduleIds: license.moduleIds,
          conditions: license.conditions,
          changeReason: '',
        });
        this.form.controls.changeReason.setValidators(
          license.state === 'draft'
            ? [Validators.maxLength(500)]
            : [
                Validators.required,
                Validators.maxLength(500),
                (control) => (control.value.trim() ? null : { required: true }),
              ],
        );
        this.form.controls.changeReason.updateValueAndValidity();
        this.form.controls.organizationId.disable();
      } else if (!this.editing() && !this.initialized) {
        this.initialized = true;
        const requested =
          this.forOrganization() || this.route.snapshot.queryParamMap.get('organisation');
        if (this.forOrganization()) this.form.controls.organizationId.disable();
        this.form.patchValue({
          moduleIds: this.baseModules().map((module) => module.id),
          organizationId: this.candidates().some((org) => org.id === requested)
            ? (requested ?? '')
            : '',
        });
      }
    });
  }
  toggle(id: string): void {
    if (this.baseModules().some((module) => module.id === id)) return;
    const current = this.form.controls.moduleIds.value;
    this.form.controls.moduleIds.setValue(
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    this.form.controls.moduleIds.markAsDirty();
  }
  addRequiredModules(): void {
    const selected = new Set(this.form.controls.moduleIds.value);
    const visit = (id: string): void => {
      for (const dependency of this.catalog.find(id)?.dependencies ?? []) {
        if (!selected.has(dependency.moduleId) && this.catalog.find(dependency.moduleId)) {
          selected.add(dependency.moduleId);
          visit(dependency.moduleId);
        }
      }
    };
    for (const id of [...selected]) visit(id);
    this.form.controls.moduleIds.setValue([...selected]);
    this.form.markAsDirty();
  }
  refresh(): void {
    this.catalog.load(true);
    this.organizations.load(true);
    this.store.load(true);
  }
  submit(): void {
    if (
      this.saving() ||
      this.savedId() ||
      !this.ready() ||
      this.loading() ||
      (this.editing() && !this.license())
    )
      return;
    if (this.forOrganization() && this.information().organizationId !== this.forOrganization())
      return;
    this.attempted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.issues().length) return;
    this.saving.set(true);
    this.error.set('');
    const request = this.editing()
      ? this.store.update(
          this.id() ?? '',
          this.information(),
          this.expectedRevision,
          this.form.controls.changeReason.value,
        )
      : this.store.create(this.information());
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (license) => {
          this.savedId.set(license.id);
          this.form.markAsPristine();
          if (this.forOrganization()) {
            this.saved.emit(license.id);
            return;
          }
          void this.router
            .navigate(['/platform-admin/licences', license.id], {
              queryParams: { notice: 'saved' },
            })
            .then((success) => {
              if (!success)
                this.error.set('Configuration enregistrée. Ouvrez sa fiche ci-dessous.');
            })
            .catch(() =>
              this.error.set(
                'Configuration enregistrée. La navigation a échoué ; ouvrez sa fiche ci-dessous.',
              ),
            );
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof LicenseValidationError
              ? error.message
              : 'L’enregistrement a échoué. Vos saisies sont conservées ; réessayez.',
          ),
      });
  }
}
