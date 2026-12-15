import { toSignal } from '@angular/core/rxjs-interop';
import { PendingValidationsStore } from '../../../../core/services/pending-validations.store';
import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { DateBoundsDirective } from '../../../../shared/directives/date-bounds.directive';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { concat, forkJoin, toArray, type Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { TenantAdministrationStore } from '../../administration/tenant-administration.store';
import { TrendChartComponent } from '../../home/charts/trend-chart/trend-chart.component';
import type { TrendView } from '../../home/dashboard/project-dashboard.model';
import {
  CALCULATION_METHODS,
  FREQUENCIES,
  HISTORY_LABELS,
  INDICATOR_LEVELS,
  INDICATOR_TYPES,
  indicatorType,
  PERIOD_TYPES,
  REALISATION_STATUSES,
  disaggregationValues,
  label,
  type Disaggregation,
  type IndicatorDetail,
  type IndicatorEvent,
  type Performance,
  type Realisation,
  type RealisationInput,
  type Target,
} from '../indicator-api.model';
import { IndicatorApiService } from '../indicator-api.service';

type Tab = 'measures' | 'targets' | 'disaggregations' | 'history';

/** Fiche d'un indicateur : performance, mesures, cibles, désagrégations et historique. */
@Component({
  selector: 'binov-indicator-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    DateBoundsDirective,
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    DisplayDatePipe,
    TrendChartComponent,
  ],
  templateUrl: './indicator-view.component.html',
  styleUrls: ['../indicators.scss', './indicator-view.scss', './measure-form.scss'],
})
export class IndicatorViewComponent {
  readonly targetPager = paginate(() => this.activeTargets());
  readonly measurePager = paginate(() => this.realisations());
  readonly context = inject(TenantWorkspaceContext);
  private readonly pendingStore = inject(PendingValidationsStore);
  readonly admin = inject(TenantAdministrationStore);
  private readonly api = inject(IndicatorApiService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly labels = {
    types: INDICATOR_TYPES,
    levels: INDICATOR_LEVELS,
    frequencies: FREQUENCIES,
    methods: CALCULATION_METHODS,
    periods: PERIOD_TYPES,
  };
  readonly realisationStatuses = REALISATION_STATUSES;
  readonly historyLabels = HISTORY_LABELS;
  readonly periodTypes = Object.entries(PERIOD_TYPES);
  readonly label = label;
  readonly values = disaggregationValues;

  readonly indicator = signal<IndicatorDetail | null>(null);
  readonly performance = signal<Performance | null>(null);
  readonly realisations = signal<readonly Realisation[]>([]);
  readonly targets = signal<readonly Target[]>([]);
  readonly disaggregations = signal<readonly Disaggregation[]>([]);
  readonly history = signal<readonly IndicatorEvent[]>([]);
  readonly tab = signal<Tab>('measures');
  /** Mesure rejetée en cours de correction. */
  readonly correcting = signal<Realisation | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  // Droits -------------------------------------------------------------------------

  readonly canEdit = computed(() => this.admin.can('module.M03.update'));
  /** Pas de saisie pour un indicateur calculé : sa valeur vient des données du projet. */
  readonly automatic = computed(() => this.indicator()?.automatic ?? false);
  readonly canMeasure = computed(() => this.admin.can('indicator.measure') && !this.automatic());
  readonly canValidate = computed(() => this.admin.can('module.M03.validate'));
  readonly canTarget = computed(() => this.admin.can('indicator.targets'));
  readonly canDisaggregate = computed(() => this.admin.can('indicator.disaggregations'));

  // Lecture ------------------------------------------------------------------------

  readonly pending = computed(() =>
    this.realisations().filter((item) => item.status === 'SUBMITTED'),
  );
  readonly activeTargets = computed(() => this.targets().filter((item) => item.active));
  /** Nature de la mesure attendue : elle décide des champs de saisie. */
  readonly measureType = computed(() => indicatorType(this.indicator()?.type ?? null));

  readonly selectedDisaggregation = computed(() =>
    this.disaggregations().find(
      (item) => item.id === this.measureForm.controls.disaggregationId.value,
    ),
  );

  /** Cumul mensuel des mesures validées, comparé à la cible principale. */
  readonly trend = computed<TrendView | null>(() => {
    // Une mesure qualitative n'a pas de valeur : elle n'entre pas dans la courbe.
    const validated = this.realisations()
      .filter((item) => item.status === 'VALIDATED' && item.periodEnd && item.value !== null)
      .sort((a, b) => a.periodEnd!.localeCompare(b.periodEnd!));
    if (validated.length < 2) return null;

    let total = 0;
    const points = validated.map((item) => ({
      period: item.periodEnd!.slice(0, 7),
      value: (total += item.value ?? 0),
    }));
    const target = this.performance()?.target;

    return {
      title: 'Progression des mesures validées',
      subtitle: 'Cumul par période de mesure',
      unit: 'count',
      todayPeriod: new Date().toISOString().slice(0, 7),
      lines: [
        { key: 'realised', label: 'Mesures validées (cumul)', tone: 'primary', points },
        ...(target != null
          ? [
              {
                key: 'target',
                label: 'Cible',
                tone: 'muted' as const,
                dashed: true,
                points: points.map((point) => ({ period: point.period, value: target })),
              },
            ]
          : []),
      ],
    };
  });

  // Formulaires ----------------------------------------------------------------------

  readonly measureForm = new FormGroup({
    value: new FormControl<number | null>(null),
    numerator: new FormControl<number | null>(null),
    denominator: new FormControl<number | null>(null),
    textValue: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(5000)] }),
    periodStart: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    periodEnd: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    source: new FormControl('', { nonNullable: true }),
    zoneLabel: new FormControl('', { nonNullable: true }),
    justification: new FormControl('', { nonNullable: true }),
    disaggregationId: new FormControl('', { nonNullable: true }),
    disaggregationValue: new FormControl('', { nonNullable: true }),
  });

  private readonly measureValue = toSignal(this.measureForm.controls.value.valueChanges, {
    initialValue: null,
  });

  /** Raccourcis de période : trimestre écoulé, année en cours, depuis le début du projet. */
  readonly periodPresets = computed(() => {
    const project = this.context
      .projects()
      .find((entry) => entry.id === this.indicator()?.projectId);
    if (!project?.startDate) return [];
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = new Date();
    const clamp = (start: string, end: string) => ({
      start: start < project.startDate! ? project.startDate! : start,
      end: project.endDate && end > project.endDate ? project.endDate : end,
    });
    const q = Math.floor(today.getMonth() / 3);
    const prevStart = new Date(today.getFullYear(), (q - 1) * 3, 1);
    const prevEnd = new Date(today.getFullYear(), q * 3, 0);
    const list = [
      { label: 'Trimestre écoulé', ...clamp(iso(prevStart), iso(prevEnd)) },
      { label: 'Cette année', ...clamp(`${today.getFullYear()}-01-01`, iso(today)) },
      { label: 'Depuis le début', ...clamp(project.startDate, iso(today)) },
    ];
    return list.filter((entry) => entry.start <= entry.end);
  });

  applyPeriod(preset: { start: string; end: string }): void {
    this.measureForm.patchValue({ periodStart: preset.start, periodEnd: preset.end });
  }

  /** Effet de la mesure sur la cible, pour un indicateur qui s'additionne. */
  readonly measureImpact = computed(() => {
    const perf = this.performance();
    const value = this.measureValue();
    if (
      this.measureType() !== 'QUANTITATIVE' ||
      !perf?.target ||
      value == null ||
      value === ('' as never)
    ) {
      return null;
    }
    const method = this.indicator()?.calculationMethod;
    if (method !== 'SUM_VALIDATED' && method !== 'LAST_VALIDATED') return null;
    const after =
      method === 'SUM_VALIDATED' ? (perf.validatedRealisation ?? 0) + Number(value) : Number(value);
    return {
      after: this.format(after),
      target: this.format(perf.target),
      rate: Math.max(0, Math.min(100, Math.round((after / perf.target) * 100))),
    };
  });

  fillProjectDates(type = this.targetForm.controls.periodType.value): void {
    if (type !== 'PROJECT') return;
    const item = this.indicator();
    const project = this.context.projects().find((entry) => entry.id === item?.projectId);
    if (project?.startDate && project.endDate) {
      this.targetForm.patchValue({ periodStart: project.startDate, periodEnd: project.endDate });
    }
  }

  // Saisie d'une mesure en pourcentage ou en taux ----------------------------------
  readonly ratioMode = signal<'count' | 'direct'>('count');

  setRatioMode(mode: 'count' | 'direct'): void {
    this.ratioMode.set(mode);
    // Un seul mode à la fois : on vide l'autre pour ne pas envoyer de valeurs contradictoires.
    if (mode === 'count') this.measureForm.patchValue({ value: null });
    else this.measureForm.patchValue({ numerator: null, denominator: null });
  }

  ratioPreview(): string | null {
    const { numerator, denominator } = this.measureForm.getRawValue();
    if (numerator == null || !denominator) return null;
    const ratio = Number(numerator) / Number(denominator);
    if (!Number.isFinite(ratio)) return null;
    return this.measureType() === 'PERCENTAGE'
      ? `${this.format(ratio * 100)} %`
      : this.format(ratio);
  }

  // Plan annuel --------------------------------------------------------------------
  // Une ligne par année du projet. On ne fait que lire et créer des cibles ANNUAL avec
  // l'API existante ; la cible du projet (période la plus large) reste la référence.

  /** Valeurs saisies pour les années sans cible, par année. */
  readonly planDraft = signal<Readonly<Record<number, number | null>>>({});

  readonly annualPlan = computed(() => {
    const item = this.indicator();
    const project = this.context.projects().find((entry) => entry.id === item?.projectId);
    if (!item || !project?.startDate || !project.endDate) return null;

    const start = project.startDate;
    const end = project.endDate;
    const active = this.activeTargets();
    const validated = this.realisations().filter(
      (entry) => entry.status === 'VALIDATED' && entry.value !== null && !entry.disaggregationId,
    );
    const final =
      active
        .filter((target) => !target.disaggregationId)
        .sort(
          (a, b) =>
            b.periodEnd.localeCompare(a.periodEnd) || a.periodStart.localeCompare(b.periodStart),
        )[0] ?? null;

    const rows = [];
    for (let year = Number(start.slice(0, 4)); year <= Number(end.slice(0, 4)); year++) {
      const from = `${year}-01-01` < start ? start : `${year}-01-01`;
      const to = `${year}-12-31` > end ? end : `${year}-12-31`;
      const target =
        active.find(
          (entry) =>
            entry.periodType === 'ANNUAL' &&
            !entry.disaggregationId &&
            entry.periodStart === from &&
            entry.periodEnd === to,
        ) ?? null;
      const values = validated
        .filter((entry) => {
          const day = entry.periodEnd ?? entry.periodStart ?? '';
          return day >= from && day <= to;
        })
        .map((entry) => entry.value as number);
      rows.push({
        year,
        from,
        to,
        target,
        realised: values.length ? aggregate(item.calculationMethod, values) : null,
      });
    }

    const planned = rows.reduce(
      (sum, row) => sum + (row.target?.targetValue ?? this.planDraft()[row.year] ?? 0),
      0,
    );
    const additive = item.calculationMethod === 'SUM_VALIDATED';
    return {
      rows,
      final: final && final.periodType !== 'ANNUAL' ? final : null,
      planned,
      additive,
      missing: rows.filter((row) => !row.target).length,
    };
  });

  setDraft(year: number, raw: string): void {
    const value = raw === '' ? null : Number(raw);
    this.planDraft.update((draft) => ({ ...draft, [year]: Number.isFinite(value) ? value : null }));
  }

  /** Répartit la cible finale à parts égales sur les années sans cible (somme exacte). */
  spreadFinal(): void {
    const plan = this.annualPlan();
    if (!plan?.final) return;
    const open = plan.rows.filter((row) => !row.target);
    const fixed = plan.rows.reduce((sum, row) => sum + (row.target?.targetValue ?? 0), 0);
    const rest = Math.max(0, plan.final.targetValue - fixed);
    const share = Math.floor(rest / open.length);
    const draft: Record<number, number> = {};
    open.forEach((row, index) => {
      draft[row.year] = index === open.length - 1 ? rest - share * (open.length - 1) : share;
    });
    this.planDraft.set(draft);
  }

  savePlan(): void {
    const plan = this.annualPlan();
    if (!plan) return;
    const draft = this.planDraft();
    const toCreate = plan.rows.filter((row) => !row.target && draft[row.year] != null);
    if (!toCreate.length) {
      this.error.set('Saisissez au moins une cible annuelle.');
      return;
    }
    if (toCreate.some((row) => (draft[row.year] as number) < 0)) {
      this.error.set('Une cible annuelle ne peut pas être négative.');
      return;
    }
    // Une à une : si une création échoue, les suivantes ne partent pas.
    const requests = toCreate.map((row) =>
      this.api.createTarget(this.id, {
        periodType: 'ANNUAL',
        periodStart: row.from,
        periodEnd: row.to,
        targetValue: draft[row.year] as number,
      }),
    );
    this.run(
      concat(...requests).pipe(toArray()),
      `${toCreate.length} cible(s) annuelle(s) enregistrée(s).`,
      () => this.planDraft.set({}),
    );
  }

  readonly targetForm = new FormGroup({
    periodType: new FormControl('PROJECT', { nonNullable: true }),
    periodStart: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    periodEnd: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    targetValue: new FormControl<number | null>(null, [Validators.required]),
  });

  /** « Fin de projet » : les dates du projet se remplissent seules (modifiables). */
  private readonly projectDates = this.targetForm.controls.periodType.valueChanges.subscribe(
    (type) => this.fillProjectDates(type),
  );

  readonly disaggregationForm = new FormGroup({
    dimension: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    values: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    this.load();
  }

  load(): void {
    forkJoin({
      indicator: this.api.getById(this.id),
      realisations: this.api.getRealisations(this.id),
      targets: this.api.getTargets(this.id),
      disaggregations: this.api.getDisaggregations(this.id),
      history: this.api.getHistory(this.id),
    }).subscribe({
      next: (data) => {
        this.indicator.set(data.indicator);
        if (!this.targetForm.controls.periodStart.value) this.fillProjectDates();
        this.realisations.set(data.realisations);
        this.targets.set(data.targets);
        this.disaggregations.set(data.disaggregations);
        this.history.set(data.history);
      },
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
    // Pas de performance sans cible : on n'en fait pas une erreur de chargement.
    this.api.getPerformance(this.id).subscribe({
      next: (performance) => this.performance.set(performance),
      error: () => this.performance.set(null),
    });
  }

  // Mesures --------------------------------------------------------------------------

  saveMeasure(): void {
    this.measureForm.markAllAsTouched();
    const value = this.measureForm.getRawValue();
    const period = periodProblem(value.periodStart, value.periodEnd);
    if (period) {
      this.error.set(period);
      return;
    }
    if (this.measureForm.invalid) {
      this.error.set('Complétez les champs marqués d’un astérisque (*).');
      return;
    }

    const problem = this.measureProblem(value);
    if (problem) {
      this.error.set(problem);
      return;
    }
    if (value.periodEnd < value.periodStart) {
      this.error.set('La fin de période doit suivre son début.');
      return;
    }

    const input = this.measureInput(value);
    const correcting = this.correcting();
    const request$ = correcting
      ? this.api.updateRealisation(correcting.id, input)
      : this.api.createRealisation(this.id, input);

    this.run(
      request$,
      correcting
        ? 'La mesure corrigée est de nouveau à valider.'
        : 'La mesure est enregistrée et attend sa validation.',
      () => {
        this.measureForm.reset();
        this.correcting.set(null);
      },
    );
  }

  /** Règles du serveur selon le type, annoncées avant l'envoi. */
  private measureProblem(value: RealisationInput): string {
    const type = this.measureType();

    if (type === 'QUALITATIVE') {
      return value.textValue.trim() ? '' : 'Décrivez la situation observée.';
    }

    const fraction = value.numerator !== null || value.denominator !== null;
    if ((type === 'RATIO' || type === 'PERCENTAGE') && fraction) {
      if (value.numerator === null) return 'Indiquez le nombre atteint.';
      if (value.denominator === null || value.denominator <= 0) {
        return 'Le total doit être supérieur à zéro.';
      }
      return '';
    }

    if (value.value === null) {
      return (type === 'RATIO' || type === 'PERCENTAGE') && this.ratioMode() === 'count'
        ? 'Indiquez le nombre atteint et le total.'
        : 'Indiquez la valeur mesurée.';
    }
    if (type === 'PERCENTAGE' && (value.value < 0 || value.value > 100)) {
      return 'Un pourcentage est compris entre 0 et 100.';
    }
    return '';
  }

  /** N'envoie que les champs du type : le serveur calcule la valeur d'une fraction. */
  private measureInput(value: RealisationInput): RealisationInput {
    const type = this.measureType();
    const fraction =
      (type === 'RATIO' || type === 'PERCENTAGE') &&
      (value.numerator !== null || value.denominator !== null);

    return {
      ...value,
      value: type === 'QUALITATIVE' || fraction ? null : value.value,
      numerator: fraction ? value.numerator : null,
      denominator: fraction ? value.denominator : null,
      textValue: type === 'QUALITATIVE' ? value.textValue : '',
    };
  }

  /** Valeur affichée dans le tableau des mesures. */
  measureLabel(measure: Realisation): string {
    if (measure.textValue) return measure.textValue;

    const value = this.format(measure.value);
    if (measure.numerator === null || measure.denominator === null) return value;

    return `${value} (${this.format(measure.numerator)} / ${this.format(measure.denominator)})`;
  }

  correct(realisation: Realisation): void {
    this.correcting.set(realisation);
    this.measureForm.reset({
      value: realisation.numerator === null ? realisation.value : null,
      numerator: realisation.numerator,
      denominator: realisation.denominator,
      textValue: realisation.textValue ?? '',
      periodStart: realisation.periodStart ?? '',
      periodEnd: realisation.periodEnd ?? '',
      source: realisation.source ?? '',
      zoneLabel: realisation.zoneLabel ?? '',
      justification: realisation.justification ?? '',
      disaggregationId: realisation.disaggregationId ?? '',
      disaggregationValue: realisation.disaggregationValue ?? '',
    });
  }

  validate(realisation: Realisation): void {
    this.run(this.api.validateRealisation(realisation.id), 'La mesure est validée.');
  }

  reject(realisation: Realisation): void {
    const reason = globalThis.prompt('Motif du rejet (il sera transmis à l’auteur de la mesure) :');
    if (!reason?.trim()) return;
    this.run(this.api.rejectRealisation(realisation.id, reason), 'La mesure est rejetée.');
  }

  /** Séparation des tâches : on ne valide pas sa propre mesure. */
  isOwn(realisation: Realisation): boolean {
    return realisation.submittedBy === this.context.user()?.id;
  }

  // Cibles -----------------------------------------------------------------------------

  addTarget(): void {
    this.targetForm.markAllAsTouched();
    const value = this.targetForm.getRawValue();
    const problem =
      periodProblem(value.periodStart, value.periodEnd) ??
      (value.targetValue === null ? 'Indiquez la valeur cible.' : null);
    if (problem || value.targetValue === null) {
      this.error.set(problem ?? 'Indiquez la valeur cible.');
      return;
    }

    this.run(
      this.api.createTarget(this.id, { ...value, targetValue: value.targetValue }),
      'La cible est enregistrée.',
      () => {
        this.targetForm.reset({ periodType: 'PROJECT' });
        this.fillProjectDates();
      },
    );
  }

  deactivateTarget(target: Target): void {
    if (!globalThis.confirm('Désactiver cette cible ? Elle restera visible dans l’historique.'))
      return;
    this.run(this.api.deactivateTarget(target.id), 'La cible est désactivée.');
  }

  // Désagrégations --------------------------------------------------------------------

  addDisaggregation(): void {
    this.disaggregationForm.markAllAsTouched();
    if (this.disaggregationForm.invalid) {
      this.error.set('Indiquez la dimension et ses valeurs.');
      return;
    }

    const { dimension, values } = this.disaggregationForm.getRawValue();
    const list = values
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    this.run(
      this.api.addDisaggregation(this.id, dimension, list),
      'La désagrégation est ajoutée.',
      () => this.disaggregationForm.reset(),
    );
  }

  removeDisaggregation(item: Disaggregation): void {
    if (!globalThis.confirm(`Supprimer la désagrégation « ${item.dimension} » ?`)) return;
    this.run(this.api.deleteDisaggregation(this.id, item.id), 'La désagrégation est supprimée.');
  }

  // Outils -----------------------------------------------------------------------------

  format(value: number | null | undefined): string {
    return value == null
      ? '—'
      : new Intl.NumberFormat('fr', { maximumFractionDigits: 2 }).format(value);
  }

  width(rate: number | null | undefined): number {
    return rate == null ? 0 : Math.min(100, Math.max(0, rate));
  }

  private run(request$: Observable<unknown>, message: string, done?: () => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
        done?.();
        this.load();
        this.pendingStore.refresh();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

/**
 * Une date impossible (ex. 31/11) laisse le champ vide : on le dit, au lieu de refuser en
 * silence. La fin ne peut pas précéder le début.
 */
function periodProblem(start: string, end: string): string | null {
  if (!start || !end) {
    return 'Indiquez les dates de début et de fin. Vérifiez qu’elles existent (ex. novembre n’a que 30 jours).';
  }
  if (end < start) return 'La date de fin doit suivre la date de début.';
  return null;
}

/** Agrège les mesures validées d'une année selon la méthode de l'indicateur. */
function aggregate(method: string, values: readonly number[]): number {
  switch (method) {
    case 'SUM_VALIDATED':
      return values.reduce((sum, value) => sum + value, 0);
    case 'AVERAGE_VALIDATED':
      return values.reduce((sum, value) => sum + value, 0) / values.length;
    case 'COUNT_VALIDATED':
      return values.length;
    case 'MIN_VALIDATED':
      return Math.min(...values);
    case 'MAX_VALIDATED':
      return Math.max(...values);
    default:
      return values[values.length - 1]!;
  }
}
