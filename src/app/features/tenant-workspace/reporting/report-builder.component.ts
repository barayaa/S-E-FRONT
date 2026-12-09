import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { downloadCsv } from '../indicators/indicator-csv';
import { ReportPreviewComponent } from './report-preview.component';
import { ReportingStore } from './reporting.store';
import { contentToCsv } from './reporting.analysis';
import {
  REPORT_SECTIONS,
  REPORT_SECTION_IDS,
  REPORT_TEMPLATES,
  SECTION_SOURCE,
  TEMPLATE_SECTIONS,
  validReportDate,
  type GeneratedReport,
  type ReportSectionId,
  type ReportTemplate,
} from './reporting.model';
const flag = (value = false) => new FormControl(value, { nonNullable: true });
@Component({
  selector: 'binov-report-builder',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzButtonModule, ReportPreviewComponent],
  templateUrl: './report-builder.component.html',
  styleUrls: ['./reporting-forms.scss'],
})
export class ReportBuilderComponent {
  readonly store = inject(ReportingStore);
  readonly templates = Object.entries(REPORT_TEMPLATES);
  readonly sectionList = Object.entries(REPORT_SECTIONS) as readonly [ReportSectionId, string][];
  readonly error = signal('');
  readonly success = signal('');
  readonly generated = signal<GeneratedReport | null>(null);
  readonly form = new FormGroup({
    template: new FormControl<ReportTemplate>('progress', { nonNullable: true }),
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S{3}/), Validators.maxLength(160)],
    }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
    scope: new FormControl('', { nonNullable: true }),
    sections: new FormGroup({
      summary: flag(true),
      structure: flag(true),
      indicators: flag(true),
      activities: flag(true),
      finances: flag(),
      milestones: flag(),
      attention: flag(true),
    }),
  });
  private readonly values = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );
  readonly preview = computed(() => {
    const { from, to, template, title, sections, scope } = this.values();
    const period = { from: from ?? '', to: to ?? '' };
    if (
      (period.from && !validReportDate(period.from)) ||
      (period.to && !validReportDate(period.to)) ||
      (period.from && period.to && period.from > period.to)
    )
      return null;
    const content = this.store.content(period, scope ?? '');
    const chosen = REPORT_SECTION_IDS.filter((id) => sections?.[id] && this.available(id));
    return content
      ? { title: title ?? '', template: template ?? 'progress', sections: chosen, period, content }
      : null;
  });
  constructor() {
    effect(() => {
      this.store.key();
      untracked(() => this.reset());
    });
  }
  available(id: ReportSectionId): boolean {
    if (id === 'structure') return this.store.scopeOptions().length > 0;
    const source = SECTION_SOURCE[id];
    return !source || this.store.access()[source];
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.generated();
  }
  private reset(): void {
    this.form.reset({
      template: 'progress',
      title: '',
      from: '',
      to: '',
      scope: '',
      sections: {
        summary: true,
        structure: true,
        indicators: true,
        activities: true,
        finances: false,
        milestones: false,
        attention: true,
      },
    });
    for (const id of REPORT_SECTION_IDS) {
      const control = this.form.controls.sections.controls[id];
      if (this.available(id)) control.enable({ emitEvent: false });
      else {
        control.setValue(false);
        control.disable({ emitEvent: false });
      }
    }
    this.form.markAsPristine();
    this.generated.set(null);
    this.error.set('');
    this.success.set('');
  }
  chooseTemplate(): void {
    const chosen = TEMPLATE_SECTIONS[this.form.controls.template.value];
    for (const id of REPORT_SECTION_IDS) {
      const control = this.form.controls.sections.controls[id];
      if (control.enabled) control.setValue(chosen.includes(id));
    }
  }
  generate(): void {
    this.error.set('');
    this.success.set('');
    this.form.markAllAsTouched();
    const draft = this.preview();
    if (!this.store.can('create')) {
      this.error.set('Vous ne disposez pas du droit de générer un rapport.');
      return;
    }
    if (this.form.controls.title.invalid) {
      this.error.set('Renseignez un titre de 3 à 160 caractères.');
      return;
    }
    if (!draft) {
      this.error.set('Vérifiez la période : les dates doivent être valides et ordonnées.');
      return;
    }
    if (!draft.sections.length) {
      this.error.set('Cochez au moins une section disponible.');
      return;
    }
    try {
      const report = this.store.save(draft);
      this.generated.set(report);
      this.form.markAsPristine();
      this.success.set('Le rapport a été généré et ajouté à l’historique.');
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'Génération impossible.');
    }
  }
  exportCsv(): void {
    const report = this.generated();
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
