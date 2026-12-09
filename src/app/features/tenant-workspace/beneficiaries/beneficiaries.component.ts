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
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { downloadCsv } from '../indicators/indicator-csv';
import { BeneficiariesStore } from './beneficiaries.store';
import {
  AGE_BANDS,
  BENEFICIARY_STATUSES,
  BENEFICIARY_TYPES,
  SEXES,
  ageBand,
  maskName,
  normalizeText,
  potentialDuplicates,
  type Beneficiary,
  type BeneficiaryType,
  type Sex,
} from './beneficiaries.model';
const text = (max: number, mandatory = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
const UNKNOWN = 'Non applicable ou non renseigné';
interface StatRow {
  readonly label: string;
  readonly unique: number;
  readonly participations: number;
  readonly quantity?: number;
}
@Component({
  selector: 'binov-beneficiaries',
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
  templateUrl: './beneficiaries.component.html',
  styleUrls: ['./beneficiaries.scss', './beneficiaries-detail.scss'],
})
export class BeneficiariesComponent {
  readonly store = inject(BeneficiariesStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly types = BENEFICIARY_TYPES;
  readonly sexes = SEXES;
  readonly statuses = BENEFICIARY_STATUSES;
  readonly typeOptions = Object.entries(BENEFICIARY_TYPES);
  readonly sexOptions = Object.entries(SEXES);
  readonly statusOptions = Object.entries(BENEFICIARY_STATUSES);
  readonly view = signal<'register' | 'stats'>('register');
  readonly mode = signal<'list' | 'detail' | 'form'>('list');
  readonly selectedId = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly type = new FormControl('', { nonNullable: true });
  readonly status = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly typeFilter = toSignal(this.type.valueChanges, { initialValue: '' });
  private readonly statusFilter = toSignal(this.status.valueChanges, { initialValue: '' });
  readonly form = new FormGroup({
    type: new FormControl<BeneficiaryType>('individual', { nonNullable: true }),
    name: text(120, true),
    sex: new FormControl<Sex | ''>('', { nonNullable: true }),
    age: new FormControl<number | null>(null, [Validators.min(0), Validators.max(120)]),
    size: new FormControl<number | null>(null, [Validators.min(1), Validators.max(100000)]),
    location: text(120),
    referenceId: text(100),
    registeredOn: text(10, true),
  });
  readonly serviceForm = new FormGroup({
    type: text(80, true),
    date: text(10, true),
    quantity: new FormControl<number | null>(1, [Validators.required, Validators.min(0.01)]),
  });
  readonly reason = text(500);
  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  readonly today = new Date().toISOString().slice(0, 10);
  private editorKey = '';
  private bound: Beneficiary | null = null;
  readonly selected = computed(
    () => this.store.beneficiaries().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly duplicates = computed(() => {
    const value = this.formValue();
    const reference = this.store.locations().find((item) => item.id === value.referenceId);
    return this.mode() === 'form'
      ? potentialDuplicates(
          this.store.beneficiaries(),
          value.name ?? '',
          reference?.name ?? value.location ?? '',
          this.selectedId(),
        )
      : [];
  });
  readonly filtered = computed(() => {
    const term = normalizeText(this.term());
    const nominative = this.store.can('update');
    return this.store
      .beneficiaries()
      .filter(
        (item) =>
          (!term ||
            normalizeText(`${item.code} ${item.location} ${nominative ? item.name : ''}`).includes(
              term,
            )) &&
          (!this.typeFilter() || item.type === this.typeFilter()) &&
          (!this.statusFilter() || item.status === this.statusFilter()),
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  });
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / 12))),
  );
  readonly rows = computed(() =>
    this.filtered().slice((this.shownPage() - 1) * 12, this.shownPage() * 12),
  );
  readonly serviceTypes = computed(() =>
    [
      ...new Set(
        this.store.beneficiaries().flatMap((item) => item.services.map((service) => service.type)),
      ),
    ].sort((a, b) => a.localeCompare(b, 'fr')),
  );
  readonly totals = computed(() => {
    const all = this.store.beneficiaries();
    return {
      unique: all.length,
      active: all.filter((item) => item.status === 'active').length,
      served: all.filter((item) => item.services.length).length,
      participations: all.reduce((sum, item) => sum + item.services.length, 0),
    };
  });
  readonly stats = computed(() => {
    const all = this.store.beneficiaries();
    const group = (
      entries: readonly (readonly [string, string])[],
      pick: (item: Beneficiary) => string,
    ): StatRow[] =>
      entries
        .map(([key, label]) => {
          const members = all.filter((item) => pick(item) === key);
          return {
            label,
            unique: members.length,
            participations: members.reduce((sum, item) => sum + item.services.length, 0),
          };
        })
        .filter((row) => row.unique > 0);
    const services = new Map<
      string,
      { label: string; people: Set<string>; participations: number; quantity: number }
    >();
    for (const item of all)
      for (const service of item.services) {
        const key = normalizeText(service.type);
        const entry = services.get(key) ?? {
          label: service.type,
          people: new Set<string>(),
          participations: 0,
          quantity: 0,
        };
        entry.people.add(item.id);
        entry.participations++;
        entry.quantity += service.quantity;
        services.set(key, entry);
      }
    return {
      byType: group(Object.entries(BENEFICIARY_TYPES), (item) => item.type),
      bySex: group([...Object.entries(SEXES), ['', UNKNOWN]], (item) => item.sex),
      byAge: group(
        [...AGE_BANDS.map((band) => [band.key, band.label] as const), ['', UNKNOWN]],
        (item) => ageBand(item),
      ),
      byService: [...services.values()]
        .map((entry) => ({
          label: entry.label,
          unique: entry.people.size,
          participations: entry.participations,
          quantity: entry.quantity,
        }))
        .sort((a, b) => b.participations - a.participations) as StatRow[],
      represented: all.reduce(
        (sum, item) => sum + (item.type === 'individual' ? 1 : (item.size ?? 0)),
        0,
      ),
    };
  });
  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.view.set('register');
        this.search.reset();
        this.type.reset();
        this.status.reset();
        this.page.set(1);
        this.clearMessages();
      });
    });
  }
  display(item: Beneficiary): string {
    return this.store.can('update') ? item.name : maskName(item.name);
  }
  isPerson(type: BeneficiaryType): boolean {
    return type !== 'group';
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty || this.serviceForm.dirty || this.reason.dirty;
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
  private reset(): void {
    this.mode.set('list');
    this.selectedId.set('');
    this.bound = null;
    this.form.reset({ type: 'individual', sex: '' });
    this.serviceForm.reset({ quantity: 1 });
    this.reason.reset('');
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
  detail(item: Beneficiary): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.selectedId.set(item.id);
    this.mode.set('detail');
    this.clearMessages();
  }
  edit(item?: Beneficiary): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.clearMessages();
    this.bound = item ?? null;
    this.selectedId.set(item?.id ?? '');
    this.editorKey = this.store.key();
    this.form.reset(item ? { ...item } : { type: 'individual', sex: '', registeredOn: this.today });
    this.form.markAsPristine();
    this.mode.set('form');
  }
  save(): void {
    this.error.set('');
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    if (this.form.invalid || (!value.referenceId && !value.location.trim())) {
      this.error.set('Vérifiez le nom, la localisation et la date d’enregistrement.');
      return;
    }
    if (this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez le formulaire.');
      return;
    }
    try {
      const result = this.store.save(this.bound?.id ?? null, this.bound?.revision ?? 0, value);
      this.reset();
      this.selectedId.set(result.id);
      this.mode.set('detail');
      this.success.set(`${result.code} a été enregistré.`);
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  changeStatus(): void {
    const item = this.selected();
    this.clearMessages();
    if (!item) return;
    try {
      const next = item.status === 'active' ? 'exited' : 'active';
      this.store.changeStatus(item, next, this.reason.value);
      this.reason.reset('');
      this.success.set(
        next === 'exited'
          ? 'Le bénéficiaire est sorti du registre.'
          : 'Le bénéficiaire est de nouveau actif.',
      );
    } catch (error: unknown) {
      this.fail(error, 'Changement de statut impossible.');
    }
  }
  addService(): void {
    const item = this.selected();
    this.clearMessages();
    this.serviceForm.markAllAsTouched();
    if (!item || this.serviceForm.invalid) {
      this.error.set('Renseignez le type, la date et la quantité du service.');
      return;
    }
    try {
      const { quantity, ...rest } = this.serviceForm.getRawValue();
      this.store.saveService(item, { ...rest, quantity: quantity ?? 0 });
      this.serviceForm.reset({ quantity: 1 });
      this.success.set('Le service a été ajouté.');
    } catch (error: unknown) {
      this.fail(error, 'Ajout impossible.');
    }
  }
  removeService(id: string): void {
    const item = this.selected();
    this.clearMessages();
    if (!item || !globalThis.confirm('Retirer ce service ?')) return;
    try {
      this.store.removeService(item, id);
    } catch (error: unknown) {
      this.fail(error, 'Suppression impossible.');
    }
  }
  exportCsv(): void {
    this.clearMessages();
    if (!this.store.can('export')) {
      this.error.set('Vous ne disposez pas du droit d’exporter ces statistiques.');
      return;
    }
    const stats = this.stats();
    const totals = this.totals();
    const section = (title: string, rows: readonly StatRow[]) =>
      rows.map((row) => [
        title,
        row.label,
        String(row.unique),
        String(row.participations),
        row.quantity === undefined ? '' : String(row.quantity),
      ]);
    downloadCsv(
      `beneficiaires-statistiques-${this.store.context.activeProject()?.id ?? 'projet'}.csv`,
      [
        ['Ventilation', 'Modalité', 'Bénéficiaires uniques', 'Participations', 'Quantité totale'],
        [
          'Ensemble',
          'Bénéficiaires enregistrés',
          String(totals.unique),
          String(totals.participations),
          '',
        ],
        ['Ensemble', 'Bénéficiaires actifs', String(totals.active), '', ''],
        ['Ensemble', 'Bénéficiaires ayant reçu au moins un service', String(totals.served), '', ''],
        ...section('Type', stats.byType),
        ...section('Sexe', stats.bySex),
        ...section('Tranche d’âge', stats.byAge),
        ...section('Service', stats.byService),
      ],
    );
  }
}
