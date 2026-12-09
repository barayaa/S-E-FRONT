import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { downloadCsv } from '../indicators/indicator-csv';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { ReportPreviewComponent } from './report-preview.component';
import { ReportingStore } from './reporting.store';
import { contentToCsv } from './reporting.analysis';
import { REPORT_TEMPLATES } from './reporting.model';
@Component({
  selector: 'binov-report-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzButtonModule, NzPaginationModule, DisplayDatePipe, ReportPreviewComponent],
  templateUrl: './report-history.component.html',
  styleUrls: ['./reporting-history.scss'],
})
export class ReportHistoryComponent {
  readonly store = inject(ReportingStore);
  readonly templates = REPORT_TEMPLATES;
  readonly selectedId = signal('');
  readonly page = signal(1);
  readonly selected = computed(
    () => this.store.reports().find((item) => item.id === this.selectedId()) ?? null,
  );
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.store.reports().length / 10))),
  );
  readonly rows = computed(() =>
    this.store.reports().slice((this.shownPage() - 1) * 10, this.shownPage() * 10),
  );
  constructor() {
    effect(() => {
      this.store.key();
      untracked(() => {
        this.selectedId.set('');
        this.page.set(1);
      });
    });
  }
  exportCsv(): void {
    const report = this.selected();
    if (!report || !this.store.can('export')) return;
    downloadCsv(
      `rapport-${report.id.slice(0, 8)}.csv`,
      contentToCsv(report.content, report.sections),
    );
  }
  print(): void {
    globalThis.print();
  }
}
