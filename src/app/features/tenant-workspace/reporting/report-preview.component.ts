import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { ReportingScopeComponent } from './reporting-scope.component';
import { formatNumber } from './reporting.analysis';
import {
  REPORT_SECTIONS,
  REPORT_TEMPLATES,
  type GeneratedReport,
  type ReportDraft,
} from './reporting.model';
@Component({
  selector: 'binov-report-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [CurrencyPipe, DisplayDatePipe, ReportingScopeComponent],
  templateUrl: './report-preview.component.html',
  styleUrl: './report-preview.scss',
})
export class ReportPreviewComponent {
  readonly report = input.required<ReportDraft | GeneratedReport>();
  readonly dateFormat = input('dd/MM/yyyy');
  readonly author = input('');
  readonly createdAt = input('');
  readonly templates = REPORT_TEMPLATES;
  readonly titles = REPORT_SECTIONS;
  readonly content = computed(() => this.report().content);
  readonly attention = computed(() =>
    this.content().activities.filter((item) => item.late || item.blocked),
  );
  has(section: keyof typeof REPORT_SECTIONS): boolean {
    return this.report().sections.includes(section);
  }
  format(value: number | null, digits = 2): string {
    return formatNumber(value, digits);
  }
}
