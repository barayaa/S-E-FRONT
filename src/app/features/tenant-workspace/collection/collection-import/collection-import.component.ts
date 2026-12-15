import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { ApiError } from '../../../../core/models/api-response';
import type { FormItem, ImportJob, PublishedForm } from '../collection-api.model';
import { CollectionApiService } from '../collection-api.service';
import {
  META_FIELDS,
  META_LABELS,
  autoMap,
  convert,
  expectedFormat,
  importableQuestions,
  isServerFormat,
  readSource,
  templateFor,
  type Conversion,
  type Mapping,
  type SourceFile,
} from './collection-import';

type Step = 'form' | 'file' | 'mapping' | 'report';

/**
 * Intégration de données collectées avec un autre outil (KoboToolbox, ODK, SurveyCTO,
 * tableur). On fait correspondre les colonnes du fichier aux questions du formulaire :
 * la plupart sont reconnues seules, l'utilisateur corrige le reste.
 */
@Component({
  selector: 'binov-collection-import',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzButtonModule],
  templateUrl: './collection-import.component.html',
  styleUrl: './collection-import.scss',
})
export class CollectionImportComponent {
  readonly forms = input.required<readonly FormItem[]>();
  readonly projectId = input.required<string>();
  /** Des collectes ont été créées : la page appelante recharge sa liste. */
  readonly imported = output<void>();

  private readonly api = inject(CollectionApiService);

  readonly metaFields = META_FIELDS;
  readonly metaLabels = META_LABELS;
  readonly expectedFormat = expectedFormat;

  readonly step = signal<Step>('form');
  readonly form = signal<PublishedForm | null>(null);
  readonly source = signal<SourceFile | null>(null);
  readonly mapping = signal<Mapping>({});
  readonly conversion = signal<Conversion | null>(null);
  readonly report = signal<ImportJob | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly dragging = signal(false);

  readonly activeForms = computed(() => this.forms().filter((form) => form.status === 'ACTIVE'));
  readonly questions = computed(() => importableQuestions(this.form()?.questions ?? []));

  readonly matchedCount = computed(
    () => this.questions().filter((question) => this.mapping()[question.questionId]).length,
  );

  /** Questions obligatoires sans colonne : toutes les lignes seraient refusées. */
  readonly missingRequired = computed(() =>
    this.questions().filter(
      (question) => question.required && !this.mapping()[question.questionId],
    ),
  );

  readonly missingLabels = computed(() =>
    this.missingRequired()
      .map((question) => question.label)
      .join(', '),
  );

  /** Colonnes du fichier qui ne serviront pas (métadonnées techniques de Kobo, etc.). */
  readonly unusedColumns = computed(() => {
    const used = new Set(Object.values(this.mapping()));
    return (this.source()?.columns ?? []).filter((column) => column && !used.has(column));
  });

  // Étape 1 : formulaire ----------------------------------------------------------------------

  choose(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    this.reset();
    if (!id) return;

    this.busy.set(true);
    this.api.publishedForm(id).subscribe({
      next: (form) => {
        this.busy.set(false);
        this.form.set(form);
        this.step.set('file');
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  downloadTemplate(): void {
    const form = this.form();
    if (!form) return;
    const url = URL.createObjectURL(templateFor(form.questions));
    const link = document.createElement('a');
    link.href = url;
    link.download = `modele-${form.code.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Étape 2 : fichier ---------------------------------------------------------------------------

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) void this.open(file);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) void this.open(file);
  }

  // Étape 3 : correspondance --------------------------------------------------------------------

  setColumn(target: string, event: Event): void {
    const column = (event.target as HTMLSelectElement).value;
    this.mapping.update((mapping) => ({ ...mapping, [target]: column }));
    void this.refreshPreview();
  }

  send(): void {
    const conversion = this.conversion();
    const form = this.form();
    if (!conversion || !form) return;
    this.upload(conversion.file, form.formId);
  }

  back(): void {
    this.source.set(null);
    this.conversion.set(null);
    this.report.set(null);
    this.error.set('');
    this.step.set('file');
  }

  // Interne -------------------------------------------------------------------------------------

  private async open(file: File): Promise<void> {
    const form = this.form();
    if (!form) return;
    this.error.set('');

    // Fichier déjà prêt (format BINOV, ou Excel) : pas de correspondance à faire.
    if (await isServerFormat(file)) {
      this.upload(file, form.formId);
      return;
    }

    try {
      const source = await readSource(file);
      if (!source.rows.length) throw new Error('Aucune ligne de données dans ce fichier.');
      this.source.set(source);
      this.mapping.set(autoMap(form.questions, source.columns));
      await this.refreshPreview();
      this.step.set('mapping');
    } catch (problem) {
      this.error.set(problem instanceof Error ? problem.message : 'Fichier illisible.');
    }
  }

  private async refreshPreview(): Promise<void> {
    const source = this.source();
    const form = this.form();
    if (!source || !form) return;
    this.conversion.set(await convert(source, form.questions, this.mapping()));
  }

  private upload(file: File, formId: string): void {
    this.busy.set(true);
    this.error.set('');
    this.api.importFile(file, formId, this.projectId()).subscribe({
      next: (report) => {
        this.busy.set(false);
        this.report.set(report);
        this.step.set('report');
        if (report.importedRows) this.imported.emit();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private reset(): void {
    this.form.set(null);
    this.source.set(null);
    this.mapping.set({});
    this.conversion.set(null);
    this.report.set(null);
    this.error.set('');
    this.step.set('form');
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.error.set(ApiError.from(error).message);
  }
}
