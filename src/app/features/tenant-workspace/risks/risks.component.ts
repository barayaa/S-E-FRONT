import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import {
  StatusBadgeComponent,
  type StatusTone,
} from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { downloadCsv } from '../indicators/indicator-csv';
import { RisksStore } from './risks.store';
import {
  CRITICALITY_LEVELS,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  RISK_CATEGORIES,
  RISK_STATUSES,
  criticality,
  criticalityLevel,
  type CriticalityLevel,
  type Incident,
  type IncidentSeverity,
  type IncidentStatus,
  type Risk,
  type RiskCategory,
  type RiskStatus,
} from './risks.model';
const text = (max: number, mandatory = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
const scale = () =>
  new FormControl(3, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(1), Validators.max(5)],
  });
const normalize = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
type View = 'risks' | 'matrix' | 'incidents';
type Mode = 'list' | 'risk' | 'risk-edit' | 'incident' | 'incident-edit';
@Component({
  selector: 'binov-risks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzPaginationModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
  ],
  templateUrl: './risks.component.html',
  styleUrls: ['./risks.scss', './risks-editor.scss', './risks-matrix.scss'],
})
export class RisksComponent {
  readonly store = inject(RisksStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly categories = RISK_CATEGORIES;
  readonly categoryOptions = Object.entries(RISK_CATEGORIES);
  readonly riskStatuses = RISK_STATUSES;
  readonly severities = INCIDENT_SEVERITIES;
  readonly incidentStatuses = INCIDENT_STATUSES;
  readonly levels = CRITICALITY_LEVELS;
  readonly levelOptions = Object.entries(CRITICALITY_LEVELS);
  readonly scale = [1, 2, 3, 4, 5];
  readonly impactRows = [5, 4, 3, 2, 1];
  readonly view = signal<View>('risks');
  readonly mode = signal<Mode>('list');
  readonly riskId = signal('');
  readonly incidentId = signal('');
  readonly cell = signal<{ probability: number; impact: number } | null>(null);
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly status = new FormControl('', { nonNullable: true });
  readonly category = new FormControl('', { nonNullable: true });
  readonly level = new FormControl('', { nonNullable: true });
  readonly severity = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly statusChoice = toSignal(this.status.valueChanges, { initialValue: '' });
  private readonly categoryChoice = toSignal(this.category.valueChanges, { initialValue: '' });
  private readonly levelChoice = toSignal(this.level.valueChanges, { initialValue: '' });
  private readonly severityChoice = toSignal(this.severity.valueChanges, { initialValue: '' });
  readonly riskForm = new FormGroup({
    title: text(180, true),
    category: new FormControl<RiskCategory>('operational', { nonNullable: true }),
    probability: scale(),
    impact: scale(),
    responsibleId: text(100, true),
    mitigation: text(3000),
    status: new FormControl<RiskStatus>('identified', { nonNullable: true }),
    reason: text(1000),
  });
  readonly incidentForm = new FormGroup({
    date: text(10, true),
    severity: new FormControl<IncidentSeverity>('medium', { nonNullable: true }),
    description: text(3000, true),
    riskId: text(100),
    correctiveActions: text(3000),
    escalated: new FormControl(false, { nonNullable: true }),
    escalationNote: text(1000),
    status: new FormControl<IncidentStatus>('open', { nonNullable: true }),
    reason: text(1000),
  });
  readonly selectedRisk = computed(
    () => this.store.risks().find((item) => item.id === this.riskId()) ?? null,
  );
  readonly selectedIncident = computed(
    () => this.store.incidents().find((item) => item.id === this.incidentId()) ?? null,
  );
  private readonly matches = (item: Risk) =>
    normalize(`${item.title} ${this.person(item.responsibleId)}`).includes(
      normalize(this.term()),
    ) &&
    (!this.statusChoice() || item.status === this.statusChoice()) &&
    (!this.categoryChoice() || item.category === this.categoryChoice()) &&
    (!this.levelChoice() || this.level_(item) === this.levelChoice());
  readonly risks = computed(() =>
    this.store
      .risks()
      .filter(this.matches)
      .sort((a, b) => b.criticality - a.criticality || a.title.localeCompare(b.title, 'fr')),
  );
  readonly cellRisks = computed(() => {
    const cell = this.cell();
    return cell
      ? this.store
          .risks()
          .filter((item) => item.probability === cell.probability && item.impact === cell.impact)
          .sort((a, b) => a.title.localeCompare(b.title, 'fr'))
      : [];
  });
  readonly incidents = computed(() =>
    this.store
      .incidents()
      .filter(
        (item) =>
          normalize(`${item.description} ${this.riskTitle(item.riskId)}`).includes(
            normalize(this.term()),
          ) &&
          (!this.statusChoice() || item.status === this.statusChoice()) &&
          (!this.severityChoice() || item.severity === this.severityChoice()),
      )
      .sort((a, b) => b.date.localeCompare(a.date)),
  );
  readonly total = computed(() =>
    this.view() === 'incidents' ? this.incidents().length : this.risks().length,
  );
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.total() / 12))),
  );
  private slice<T>(items: readonly T[]): readonly T[] {
    return items.slice((this.shownPage() - 1) * 12, this.shownPage() * 12);
  }
  readonly riskRows = computed(() => this.slice(this.risks()));
  readonly incidentRows = computed(() => this.slice(this.incidents()));
  readonly openRisks = computed(() =>
    this.store.risks().filter((item) => item.status !== 'closed'),
  );
  readonly criticalRisks = computed(
    () =>
      this.openRisks().filter((item) => criticalityLevel(item.criticality) === 'critical').length,
  );
  readonly openIncidents = computed(
    () => this.store.incidents().filter((item) => item.status !== 'closed').length,
  );
  readonly today = new Date().toISOString().slice(0, 10);
  private editorKey = '';
  private boundRisk: Risk | null = null;
  private boundIncident: Incident | null = null;
  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.resetFilters();
        this.view.set('risks');
        this.clearMessages();
      });
    });
  }
  level_(item: Risk): CriticalityLevel {
    return criticalityLevel(item.criticality);
  }
  levelOf(score: number): CriticalityLevel {
    return criticalityLevel(score);
  }
  tone(level: CriticalityLevel): StatusTone {
    return level === 'critical'
      ? 'danger'
      : level === 'high'
        ? 'warning'
        : level === 'moderate'
          ? 'info'
          : 'neutral';
  }
  riskTone(status: RiskStatus): StatusTone {
    return status === 'controlled'
      ? 'success'
      : status === 'treating'
        ? 'info'
        : status === 'closed'
          ? 'neutral'
          : 'warning';
  }
  incidentTone(status: IncidentStatus): StatusTone {
    return status === 'closed' ? 'success' : status === 'treating' ? 'info' : 'warning';
  }
  severityTone(severity: IncidentSeverity): StatusTone {
    return severity === 'critical' ? 'danger' : severity === 'high' ? 'warning' : 'neutral';
  }
  formScore(): number {
    return criticality(
      this.riskForm.controls.probability.value,
      this.riskForm.controls.impact.value,
    );
  }
  person(id: string): string {
    return this.store.people().find((person) => person.id === id)?.name ?? 'Non renseigné';
  }
  people() {
    const current = this.riskForm.controls.responsibleId.value;
    return this.store
      .people()
      .filter((person) => person.status === 'active' || person.id === current);
  }
  riskTitle(id: string): string {
    return this.store.risks().find((item) => item.id === id)?.title ?? '';
  }
  countAt(probability: number, impact: number): number {
    return this.openRisks().filter(
      (item) => item.probability === probability && item.impact === impact,
    ).length;
  }
  isCell(probability: number, impact: number): boolean {
    const cell = this.cell();
    return cell?.probability === probability && cell.impact === impact;
  }
  chooseCell(probability: number, impact: number): void {
    this.cell.set(this.isCell(probability, impact) ? null : { probability, impact });
  }
  statusChoices(): readonly (readonly [string, string])[] {
    return Object.entries(RISK_STATUSES).filter(
      ([key]) => key !== 'closed' || this.store.can('validate'),
    );
  }
  incidentStatusChoices(): readonly (readonly [string, string])[] {
    return Object.entries(INCIDENT_STATUSES).filter(
      ([key]) => key !== 'closed' || this.store.can('validate'),
    );
  }
  severityOptions(): readonly (readonly [string, string])[] {
    return Object.entries(INCIDENT_SEVERITIES);
  }
  riskStatusOptions(): readonly (readonly [string, string])[] {
    return Object.entries(RISK_STATUSES);
  }
  incidentStatusOptions(): readonly (readonly [string, string])[] {
    return Object.entries(INCIDENT_STATUSES);
  }
  hasUnsavedChanges(): boolean {
    return this.riskForm.dirty || this.incidentForm.dirty;
  }
  private confirmDiscard(): boolean {
    return (
      !this.hasUnsavedChanges() ||
      globalThis.confirm('Quitter cette saisie sans enregistrer les modifications ?')
    );
  }
  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }
  private fail(error: unknown, fallback: string): void {
    this.error.set(error instanceof Error ? error.message : fallback);
  }
  private resetFilters(): void {
    this.search.reset();
    this.status.reset();
    this.category.reset();
    this.level.reset();
    this.severity.reset();
    this.cell.set(null);
    this.page.set(1);
  }
  private reset(): void {
    this.mode.set('list');
    this.riskId.set('');
    this.incidentId.set('');
    this.boundRisk = null;
    this.boundIncident = null;
    this.riskForm.reset({
      category: 'operational',
      probability: 3,
      impact: 3,
      status: 'identified',
    });
    this.incidentForm.reset({ severity: 'medium', escalated: false, status: 'open' });
  }
  setView(view: View): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.resetFilters();
    this.view.set(view);
    this.clearMessages();
  }
  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.store.context.selectProject(select.value))
      select.value = this.store.context.activeProject()?.id ?? '';
  }
  back(): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
  }
  showRisk(item: Risk): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.riskId.set(item.id);
    this.mode.set('risk');
  }
  showIncident(item: Incident): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.incidentId.set(item.id);
    this.mode.set('incident');
  }
  editRisk(item?: Risk): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.boundRisk = item ?? null;
    this.riskId.set(item?.id ?? '');
    this.editorKey = this.store.key();
    if (item) this.riskForm.reset({ ...item, reason: '' });
    else
      this.riskForm.reset({
        category: 'operational',
        probability: 3,
        impact: 3,
        status: 'identified',
        responsibleId: this.store.context.user()?.id ?? '',
      });
    this.riskForm.markAsPristine();
    this.mode.set('risk-edit');
  }
  editIncident(item?: Incident, riskId = ''): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.boundIncident = item ?? null;
    this.incidentId.set(item?.id ?? '');
    this.editorKey = this.store.key();
    if (item) this.incidentForm.reset({ ...item, reason: '' });
    else
      this.incidentForm.reset({
        date: this.today,
        severity: 'medium',
        escalated: false,
        status: 'open',
        riskId,
      });
    this.incidentForm.markAsPristine();
    this.mode.set('incident-edit');
  }
  saveRisk(): void {
    this.error.set('');
    this.riskForm.markAllAsTouched();
    if (this.riskForm.invalid) {
      this.error.set('Vérifiez l’intitulé, le responsable, la probabilité et l’impact.');
      return;
    }
    if (this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez le formulaire.');
      return;
    }
    try {
      const { reason, ...input } = this.riskForm.getRawValue();
      const result = this.store.saveRisk(this.boundRisk, input, reason);
      this.reset();
      this.riskId.set(result.id);
      this.mode.set('risk');
      this.success.set('Le risque a été enregistré.');
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  saveIncident(): void {
    this.error.set('');
    this.incidentForm.markAllAsTouched();
    if (this.incidentForm.invalid) {
      this.error.set('Vérifiez la date et la description de l’incident.');
      return;
    }
    if (this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez le formulaire.');
      return;
    }
    try {
      const { reason, ...input } = this.incidentForm.getRawValue();
      const result = this.store.saveIncident(this.boundIncident, input, reason);
      this.reset();
      this.incidentId.set(result.id);
      this.mode.set('incident');
      this.success.set('L’incident a été enregistré.');
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  exportCsv(): void {
    this.clearMessages();
    if (!this.store.can('export')) {
      this.error.set('Vous ne disposez pas du droit d’exporter ces données.');
      return;
    }
    const project = this.store.context.activeProject()?.id ?? 'projet';
    if (this.view() === 'incidents')
      downloadCsv(`incidents-${project}.csv`, [
        [
          'Date',
          'Gravité',
          'Description',
          'Risque lié',
          'Actions correctives',
          'Escalade',
          'Escaladé à',
          'Statut',
        ],
        ...this.incidents().map((item) => [
          item.date,
          this.severities[item.severity],
          item.description,
          this.riskTitle(item.riskId),
          item.correctiveActions,
          item.escalated ? 'Oui' : 'Non',
          item.escalationNote,
          this.incidentStatuses[item.status],
        ]),
      ]);
    else
      downloadCsv(`risques-${project}.csv`, [
        [
          'Intitulé',
          'Catégorie',
          'Probabilité',
          'Impact',
          'Criticité',
          'Niveau',
          'Responsable',
          'Mesures d’atténuation',
          'Statut',
        ],
        ...this.risks().map((item) => [
          item.title,
          this.categories[item.category],
          String(item.probability),
          String(item.impact),
          String(item.criticality),
          this.levels[this.level_(item)],
          this.person(item.responsibleId),
          item.mitigation,
          this.riskStatuses[item.status],
        ]),
      ]);
  }
}
