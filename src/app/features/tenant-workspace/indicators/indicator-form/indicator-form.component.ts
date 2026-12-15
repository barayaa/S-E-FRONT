import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, switchMap } from 'rxjs';
import { INTERVENTION_TYPES } from '../../beneficiaries/beneficiary-api.model';
import type { Activity } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { TenantAdministrationStore } from '../../administration/tenant-administration.store';
import {
  CALCULATION_METHODS,
  DATA_SOURCES,
  type DataSource,
  FREQUENCIES,
  INDICATOR_LEVELS,
  INDICATOR_STATUSES,
  INDICATOR_TYPES,
  type IndicatorInput,
  type IndicatorStatus,
} from '../indicator-api.model';
import { IndicatorApiService } from '../indicator-api.service';

/** Fiche descriptive d'un indicateur : création et modification. */
@Component({
  selector: 'binov-indicator-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, NzButtonModule, NzInputModule, PageHeaderComponent],
  templateUrl: './indicator-form.component.html',
  styleUrls: ['../indicators.scss', './indicator-form.scss'],
})
export class IndicatorFormComponent {
  readonly context = inject(TenantWorkspaceContext);
  readonly admin = inject(TenantAdministrationStore);
  private readonly api = inject(IndicatorApiService);
  private readonly router = inject(Router);
  private readonly details = inject(ProjectDetailsService);

  readonly types = INDICATOR_TYPES;
  readonly levels = INDICATOR_LEVELS;
  readonly frequencies = FREQUENCIES;
  readonly methods = CALCULATION_METHODS;
  readonly statuses = INDICATOR_STATUSES;
  readonly dataSources = DATA_SOURCES;
  readonly interventionTypes = INTERVENTION_TYPES;

  /** Activités du projet actif : source possible d'un calcul automatique. */
  readonly activities = signal<readonly Activity[]>([]);

  /** Options dans l'ordre où elles sont déclarées (le pipe keyvalue les trierait par code). */
  options(record: Readonly<Record<string, string>>): { key: string; value: string }[] {
    return Object.entries(record).map(([key, value]) => ({ key, value }));
  }

  /** Identifiant présent en modification, absent en création. */
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  /** Cible finale saisie à la création ; hors du formulaire pour ne pas l'envoyer avec la fiche. */
  readonly finalTarget = new FormControl<number | null>(null);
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
    dataSource: new FormControl<DataSource>('MANUAL', { nonNullable: true }),
    sourceActivityId: new FormControl('', { nonNullable: true }),
    sourceInterventionType: new FormControl('', { nonNullable: true }),
  });

  readonly dataSource = toSignal(this.form.controls.dataSource.valueChanges, {
    initialValue: this.form.controls.dataSource.value,
  });
  readonly automatic = computed(() => this.dataSource() !== 'MANUAL');

  private readonly sourceActivityId = toSignal(this.form.controls.sourceActivityId.valueChanges, {
    initialValue: '',
  });

  /** Activité choisie : son unité devient celle de l'indicateur, pour un cumul cohérent. */
  readonly sourceActivity = computed(
    () => this.activities().find((item) => item.id === this.sourceActivityId()) ?? null,
  );

  constructor() {
    if (this.id) this.load(this.id);

    effect(() => {
      const projectId = this.context.activeProject()?.id;
      if (!projectId) return;
      this.details.getActivities(projectId).subscribe({
        next: (items) => this.activities.set(items.filter((item) => item.status !== 'ANNULEE')),
        error: () => this.activities.set([]),
      });
    });

    // Un avancement se compte dans l'unité de l'activité : on la reprend.
    effect(() => {
      const activity = this.sourceActivity();
      if (this.dataSource() === 'ACTIVITY_PROGRESS' && activity?.unit) {
        this.form.controls.unit.setValue(activity.unit);
      }
    });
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
          dataSource: indicator.dataSource ?? 'MANUAL',
          sourceActivityId: indicator.sourceActivityId ?? '',
          sourceInterventionType: indicator.sourceInterventionType ?? '',
        });
      },
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  /**
   * À la création seulement : le type choisit la méthode de calcul la plus courante
   * (un nombre s'additionne, un taux se lit à la dernière mesure) et l'unité d'un pourcentage.
   */
  private readonly typeDefaults = this.form.controls.type.valueChanges.subscribe((type) => {
    if (this.id) return;
    const method = this.form.controls.calculationMethod;
    if (method.pristine) {
      method.setValue(type === 'QUANTITATIVE' ? 'SUM_VALIDATED' : 'LAST_VALIDATED');
    }
    const unit = this.form.controls.unit;
    if (type === 'PERCENTAGE' && !unit.value.trim()) unit.setValue('%');
  });

  /** Phrase de contrôle : « On part de 0 enfant pour atteindre 4 000 enfants d'ici … ». */
  readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  readonly targetValue = toSignal(this.finalTarget.valueChanges, { initialValue: null });

  readonly objectiveSentence = computed(() => {
    const value = this.formValue();
    const target = this.targetValue();
    const period = this.projectPeriod();
    if (target == null || !period) return null;
    const unit = value.unit ? ` ${value.unit}` : '';
    const start = value.baseline ?? 0;
    return `On part de ${start}${unit} pour atteindre ${target}${unit} d’ici le ${period.end}.`;
  });

  readonly projectPeriod = computed(() => {
    const project = this.context.activeProject();
    return project?.startDate && project.endDate
      ? { start: project.startDate, end: project.endDate }
      : null;
  });

  save(): void {
    this.form.markAllAsTouched();
    const projectId = this.context.activeProject()?.id;
    if (this.form.invalid || this.saving() || (!this.id && !projectId)) return;

    // Date de la valeur de départ : par défaut, le démarrage du projet.
    const period = this.projectPeriod();
    if (!this.id && !this.form.controls.baselineDate.value && period) {
      this.form.controls.baselineDate.setValue(period.start);
    }
    const input: IndicatorInput = this.form.getRawValue();
    const target = this.finalTarget.value;
    const request$ = this.id
      ? this.api.update(this.id, input)
      : this.api.create(projectId!, input).pipe(
          // La fiche est créée d'abord ; un échec de la cible ne l'annule pas.
          switchMap((indicator) =>
            target == null || !period
              ? of(indicator)
              : this.api
                  .createTarget(indicator.id, {
                    periodType: 'PROJECT',
                    periodStart: period.start,
                    periodEnd: period.end,
                    targetValue: target,
                  })
                  .pipe(
                    map(() => indicator),
                    catchError(() => of(indicator)),
                  ),
          ),
        );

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
