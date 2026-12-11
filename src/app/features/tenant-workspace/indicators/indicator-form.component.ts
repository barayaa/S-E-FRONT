import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { TenantAdministrationStore } from '../administration/tenant-administration.store';
import {
  CALCULATION_METHODS,
  FREQUENCIES,
  INDICATOR_LEVELS,
  INDICATOR_STATUSES,
  INDICATOR_TYPES,
  type IndicatorInput,
  type IndicatorStatus,
} from './indicator-api.model';
import { IndicatorApiService } from './indicator-api.service';

/** Fiche descriptive d'un indicateur : création et modification. */
@Component({
  selector: 'binov-indicator-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, NzButtonModule, NzInputModule, PageHeaderComponent],
  templateUrl: './indicator-form.component.html',
  styleUrl: './indicators.scss',
})
export class IndicatorFormComponent {
  readonly context = inject(TenantWorkspaceContext);
  readonly admin = inject(TenantAdministrationStore);
  private readonly api = inject(IndicatorApiService);
  private readonly router = inject(Router);

  readonly types = INDICATOR_TYPES;
  readonly levels = INDICATOR_LEVELS;
  readonly frequencies = FREQUENCIES;
  readonly methods = CALCULATION_METHODS;
  readonly statuses = INDICATOR_STATUSES;

  /** Options dans l'ordre où elles sont déclarées (le pipe keyvalue les trierait par code). */
  options(record: Readonly<Record<string, string>>): { key: string; value: string }[] {
    return Object.entries(record).map(([key, value]) => ({ key, value }));
  }

  /** Identifiant présent en modification, absent en création. */
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  readonly saving = signal(false);
  readonly error = signal('');

  readonly people = computed(() =>
    this.admin.indicatorPeople().filter((person) => person.status === 'active'),
  );

  readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(30)],
    }),
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(300)],
    }),
    definition: new FormControl('', { nonNullable: true }),
    type: new FormControl('QUANTITATIVE', { nonNullable: true }),
    level: new FormControl('OUTPUT', { nonNullable: true }),
    unit: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(50)] }),
    baseline: new FormControl<number | null>(null),
    baselineDate: new FormControl('', { nonNullable: true }),
    frequency: new FormControl('QUARTERLY', { nonNullable: true }),
    direction: new FormControl<'INCREASE' | 'DECREASE'>('INCREASE', { nonNullable: true }),
    calculationMethod: new FormControl('SUM_VALIDATED', { nonNullable: true }),
    source: new FormControl('', { nonNullable: true }),
    meansOfVerification: new FormControl('', { nonNullable: true }),
    managerId: new FormControl('', { nonNullable: true }),
    status: new FormControl<IndicatorStatus>('ACTIVE', { nonNullable: true }),
  });

  constructor() {
    if (this.id) this.load(this.id);
  }

  private load(id: string): void {
    this.api.getById(id).subscribe({
      next: (indicator) => {
        this.form.reset({
          code: indicator.code,
          title: indicator.title,
          definition: indicator.definition ?? '',
          type: indicator.type ?? 'QUANTITATIVE',
          level: indicator.level ?? 'OUTPUT',
          unit: indicator.unit ?? '',
          baseline: indicator.baseline,
          baselineDate: indicator.baselineDate ?? '',
          frequency: indicator.frequency ?? 'QUARTERLY',
          direction: indicator.direction,
          calculationMethod: indicator.calculationMethod,
          source: indicator.source ?? '',
          meansOfVerification: indicator.meansOfVerification ?? '',
          managerId: indicator.managerId ?? '',
          status: indicator.status,
        });
      },
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  save(): void {
    this.form.markAllAsTouched();
    const projectId = this.context.activeProject()?.id;
    if (this.form.invalid || this.saving() || (!this.id && !projectId)) return;

    const input: IndicatorInput = this.form.getRawValue();
    const request$ = this.id ? this.api.update(this.id, input) : this.api.create(projectId!, input);

    this.saving.set(true);
    this.error.set('');
    request$.subscribe({
      next: (indicator) => {
        this.saving.set(false);
        this.form.markAsPristine();
        void this.router.navigate(['/tenant-workspace/modules/M03', indicator.id]);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }
}
