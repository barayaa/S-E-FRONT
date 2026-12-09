import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { downloadCsv } from '../indicators/indicator-csv';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { ReportingBarsComponent } from './reporting-bars.component';
import { ReportingScopeComponent } from './reporting-scope.component';
import { ReportingLineComponent } from './reporting-line.component';
import { ReportingStore } from './reporting.store';
import { contentToCsv, formatNumber, periodMeasurements } from './reporting.analysis';
import { REPORT_SECTION_IDS, validReportDate } from './reporting.model';
@Component({
  selector: 'binov-reporting-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    NzButtonModule,
    DisplayDatePipe,
    ReportingBarsComponent,
    ReportingLineComponent,
    ReportingScopeComponent,
  ],
  templateUrl: './reporting-dashboard.component.html',
  styleUrls: ['./reporting-dashboard.scss'],
})
export class ReportingDashboardComponent {
  readonly store = inject(ReportingStore);
  readonly message = signal('');
  readonly filters = new FormGroup({
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
    indicatorId: new FormControl('', { nonNullable: true }),
    scope: new FormControl('', { nonNullable: true }),
  });
  private readonly values = toSignal(this.filters.valueChanges, {
    initialValue: this.filters.getRawValue(),
  });
  readonly period = computed(() => {
    const { from, to } = this.values();
    return { from: from ?? '', to: to ?? '' };
  });
  readonly periodError = computed(() => {
    const { from, to } = this.period();
    return (from && !validReportDate(from)) || (to && !validReportDate(to))
      ? 'Une des dates saisies est invalide.'
      : from && to && from > to
        ? 'La date de début doit précéder la date de fin.'
        : '';
  });
  readonly scopeId = computed(() => this.values().scope ?? '');
  readonly content = computed(() =>
    this.periodError() ? null : this.store.content(this.period(), this.scopeId()),
  );
  readonly barRows = computed(
    () =>
      this.content()?.indicators.filter(
        (row) => !row.qualitative && row.target !== null && row.actual !== null,
      ) ?? [],
  );
  readonly chosen = computed(() => {
    const id = this.values().indicatorId;
    const numeric = this.store
      .indicatorsIn(this.scopeId())
      .filter((item) => item.kind !== 'qualitative');
    return numeric.find((item) => item.id === id) ?? numeric[0] ?? null;
  });
  readonly numericIndicators = computed(() =>
    this.store.indicatorsIn(this.scopeId()).filter((item) => item.kind !== 'qualitative'),
  );
  readonly chosenMeasurements = computed(() =>
    periodMeasurements(this.store.measurements(), this.period()),
  );
  constructor() {
    effect(() => {
      this.store.key();
      untracked(() => {
        this.filters.reset();
        this.message.set('');
      });
    });
  }
  format(value: number | null, digits = 1): string {
    return formatNumber(value, digits);
  }
  resetPeriod(): void {
    this.filters.patchValue({ from: '', to: '' });
  }
  exportCsv(): void {
    const content = this.content();
    if (!content || !this.store.can('export')) {
      this.message.set('Export impossible : vérifiez la période et vos droits.');
      return;
    }
    downloadCsv(
      `synthese-${this.store.context.activeProject()?.id ?? 'projet'}${this.scopeId() ? '-' + this.scopeId().slice(0, 8) : ''}.csv`,
      contentToCsv(content, REPORT_SECTION_IDS),
    );
  }
}
