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
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { downloadCsv } from '../indicators/indicator-csv';
import { CollectionStore } from './collection.store';
import {
  FIELD_TYPES,
  FORM_STATUSES,
  SUBMISSION_STATES,
  type Campaign,
  type CollectionForm,
  type FieldType,
  type FormField,
  type Submission,
} from './collection.model';
const text = (max: number, mandatory = false, initial = '') =>
  new FormControl(initial, {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(mandatory ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
const normalize = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
type FieldGroup = FormGroup<{
  id: FormControl<string>;
  label: FormControl<string>;
  type: FormControl<FieldType>;
  required: FormControl<boolean>;
  options: FormControl<string>;
}>;
type SectionGroup = FormGroup<{
  id: FormControl<string>;
  title: FormControl<string>;
  fields: FormArray<FieldGroup>;
}>;
type View = 'forms' | 'campaigns' | 'submissions';
type Mode = 'list' | 'form' | 'form-edit' | 'campaign' | 'campaign-edit' | 'entry' | 'submission';
@Component({
  selector: 'binov-collection',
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
  templateUrl: './collection.component.html',
  styleUrls: ['./collection.scss', './collection-editor.scss'],
})
export class CollectionComponent {
  readonly store = inject(CollectionStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly fieldTypes = Object.entries(FIELD_TYPES);
  readonly formStatuses = FORM_STATUSES;
  readonly states = SUBMISSION_STATES;
  readonly stateOptions = Object.entries(SUBMISSION_STATES);
  readonly view = signal<View>('forms');
  readonly mode = signal<Mode>('list');
  readonly formId = signal('');
  readonly campaignId = signal('');
  readonly submissionId = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly stateFilter = new FormControl('', { nonNullable: true });
  readonly campaignFilter = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly state = toSignal(this.stateFilter.valueChanges, { initialValue: '' });
  private readonly campaignChoice = toSignal(this.campaignFilter.valueChanges, {
    initialValue: '',
  });
  readonly formEditor = new FormGroup({
    name: text(160, true),
    description: text(2000),
    sections: new FormArray<SectionGroup>([]),
  });
  readonly campaignForm = new FormGroup({
    name: text(160, true),
    formId: text(100, true),
    startDate: text(10, true),
    endDate: text(10, true),
    target: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(1e7)],
    }),
    agentIds: new FormControl<string[]>([], {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(1)],
    }),
  });
  readonly entryMeta = new FormGroup({ agentId: text(100, true), date: text(10, true) });
  answers = new FormGroup<Record<string, FormControl<string>>>({});
  readonly decisionComment = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(1000)],
  });
  readonly selectedForm = computed(
    () => this.store.forms().find((item) => item.id === this.formId()) ?? null,
  );
  readonly selectedCampaign = computed(
    () => this.store.campaigns().find((item) => item.id === this.campaignId()) ?? null,
  );
  readonly selectedSubmission = computed(
    () => this.store.submissions().find((item) => item.id === this.submissionId()) ?? null,
  );
  readonly publishedForms = computed(() =>
    this.store.forms().filter((item) => item.status === 'published'),
  );
  readonly forms = computed(() =>
    this.store
      .forms()
      .filter(
        (item) =>
          normalize(`${item.name} ${item.version}`).includes(normalize(this.term())) &&
          (!this.state() || item.status === this.state()),
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'fr') || b.version - a.version),
  );
  readonly campaigns = computed(() =>
    this.store
      .campaigns()
      .filter((item) => normalize(item.name).includes(normalize(this.term())))
      .sort((a, b) => b.startDate.localeCompare(a.startDate)),
  );
  readonly submissions = computed(() =>
    this.store
      .submissions()
      .filter(
        (item) =>
          (!this.campaignChoice() || item.campaignId === this.campaignChoice()) &&
          (!this.state() || item.state === this.state()) &&
          normalize(`${this.person(item.agentId)} ${this.campaignName(item.campaignId)}`).includes(
            normalize(this.term()),
          ),
      )
      .sort((a, b) => b.date.localeCompare(a.date)),
  );
  readonly total = computed(() =>
    this.view() === 'forms'
      ? this.forms().length
      : this.view() === 'campaigns'
        ? this.campaigns().length
        : this.submissions().length,
  );
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.total() / 12))),
  );
  private slice<T>(items: readonly T[]): readonly T[] {
    return items.slice((this.shownPage() - 1) * 12, this.shownPage() * 12);
  }
  readonly formRows = computed(() => this.slice(this.forms()));
  readonly campaignRows = computed(() => this.slice(this.campaigns()));
  readonly submissionRows = computed(() => this.slice(this.submissions()));
  readonly rate = computed(() => {
    const target = this.store.campaigns().reduce((sum, item) => sum + item.target, 0);
    return target ? Math.round((this.store.submissions().length / target) * 100) : 0;
  });
  readonly versions = computed(() => {
    const form = this.selectedForm();
    return form
      ? this.store
          .forms()
          .filter((item) => item.lineageId === form.lineageId)
          .sort((a, b) => b.version - a.version)
      : [];
  });
  readonly today = new Date().toISOString().slice(0, 10);
  private editorKey = '';
  private boundForm: CollectionForm | null = null;
  private boundCampaign: Campaign | null = null;
  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => {
        this.reset();
        this.search.reset();
        this.stateFilter.reset();
        this.campaignFilter.reset();
        this.page.set(1);
        this.view.set('forms');
        this.clearMessages();
      });
    });
  }
  person(id: string): string {
    return this.store.people().find((person) => person.id === id)?.name ?? 'Non renseigné';
  }
  agents() {
    const chosen = this.campaignForm.controls.agentIds.value;
    return this.store
      .people()
      .filter((person) => person.status === 'active' || chosen.includes(person.id));
  }
  entryAgents() {
    const campaign = this.selectedCampaign();
    return this.store.people().filter((person) => campaign?.agentIds.includes(person.id));
  }
  campaignName(id: string): string {
    return this.store.campaigns().find((item) => item.id === id)?.name ?? 'Campagne supprimée';
  }
  formOf(id: string): CollectionForm | null {
    return this.store.forms().find((item) => item.id === id) ?? null;
  }
  formLabel(id: string): string {
    const form = this.formOf(id);
    return form ? `${form.name} · v${form.version}` : '—';
  }
  stats(campaign: Campaign) {
    const items = this.store.submissions().filter((item) => item.campaignId === campaign.id);
    return {
      count: items.length,
      validated: items.filter((item) => item.state === 'validated').length,
      pending: items.filter((item) => item.state === 'pending').length,
      rate: Math.round((items.length / campaign.target) * 100),
    };
  }
  agentCount(campaign: Campaign, agentId: string): number {
    return this.store
      .submissions()
      .filter((item) => item.campaignId === campaign.id && item.agentId === agentId).length;
  }
  period(campaign: Campaign): string {
    return campaign.endDate < this.today
      ? 'Terminée'
      : campaign.startDate > this.today
        ? 'À venir'
        : 'En cours';
  }
  fieldCount(form: CollectionForm): number {
    return form.sections.reduce((sum, section) => sum + section.fields.length, 0);
  }
  answer(item: Submission, field: FormField): string {
    const value = item.answers[field.id] ?? '';
    return value || '—';
  }
  boundFormTitle(): string {
    return this.formId() ? 'Modifier le brouillon' : 'Nouveau formulaire';
  }
  typeLabel(type: FieldType): string {
    return FIELD_TYPES[type];
  }
  sections() {
    return this.formEditor.controls.sections.controls;
  }
  hasUnsavedChanges(): boolean {
    return (
      this.formEditor.dirty ||
      this.campaignForm.dirty ||
      this.entryMeta.dirty ||
      this.answers.dirty ||
      this.decisionComment.dirty
    );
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
    this.formId.set('');
    this.campaignId.set('');
    this.submissionId.set('');
    this.boundForm = null;
    this.boundCampaign = null;
    this.formEditor.reset({ name: '', description: '' });
    this.formEditor.controls.sections.clear();
    this.campaignForm.reset({ target: 1, agentIds: [] });
    this.entryMeta.reset();
    this.answers = new FormGroup<Record<string, FormControl<string>>>({});
    this.decisionComment.reset('');
  }
  setView(view: View): void {
    if (!this.confirmDiscard()) return;
    this.reset();
    this.view.set(view);
    this.page.set(1);
    this.search.reset();
    this.stateFilter.reset();
    this.campaignFilter.reset();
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
  private open(mode: Mode, ids: { form?: string; campaign?: string; submission?: string }): void {
    this.reset();
    this.formId.set(ids.form ?? '');
    this.campaignId.set(ids.campaign ?? '');
    this.submissionId.set(ids.submission ?? '');
    this.mode.set(mode);
  }
  showForm(item: CollectionForm): void {
    if (!this.confirmDiscard()) return;
    this.clearMessages();
    this.open('form', { form: item.id });
  }
  showCampaign(item: Campaign): void {
    if (!this.confirmDiscard()) return;
    this.clearMessages();
    this.open('campaign', { campaign: item.id });
  }
  showSubmission(item: Submission): void {
    if (!this.confirmDiscard()) return;
    this.clearMessages();
    this.open('submission', { submission: item.id });
  }
  private fieldGroup(field?: Partial<FormField>): FieldGroup {
    return new FormGroup({
      id: text(100, false, field?.id ?? ''),
      label: text(160, true, field?.label ?? ''),
      type: new FormControl<FieldType>(field?.type ?? 'text', { nonNullable: true }),
      required: new FormControl(field?.required ?? false, { nonNullable: true }),
      options: text(2000, false, field?.options?.join('\n') ?? ''),
    });
  }
  private sectionGroup(title = '', fields: readonly Partial<FormField>[] = [{}]): SectionGroup {
    return new FormGroup({
      id: text(100),
      title: text(120, true, title),
      fields: new FormArray(fields.map((field) => this.fieldGroup(field))),
    });
  }
  editForm(item?: CollectionForm): void {
    if (!this.confirmDiscard()) return;
    this.clearMessages();
    this.reset();
    this.boundForm = item ?? null;
    this.formId.set(item?.id ?? '');
    this.editorKey = this.store.key();
    if (item) {
      this.formEditor.patchValue({ name: item.name, description: item.description });
      for (const section of item.sections) {
        const group = this.sectionGroup(section.title, section.fields);
        group.controls.id.setValue(section.id);
        this.formEditor.controls.sections.push(group);
      }
    } else this.formEditor.controls.sections.push(this.sectionGroup());
    this.formEditor.markAsPristine();
    this.mode.set('form-edit');
  }
  addSection(): void {
    this.formEditor.controls.sections.push(this.sectionGroup());
    this.formEditor.markAsDirty();
  }
  removeSection(index: number): void {
    this.formEditor.controls.sections.removeAt(index);
    this.formEditor.markAsDirty();
  }
  addField(section: SectionGroup): void {
    section.controls.fields.push(this.fieldGroup());
    this.formEditor.markAsDirty();
  }
  removeField(section: SectionGroup, index: number): void {
    section.controls.fields.removeAt(index);
    this.formEditor.markAsDirty();
  }
  saveForm(): void {
    this.error.set('');
    this.formEditor.markAllAsTouched();
    if (this.formEditor.invalid) {
      this.error.set('Vérifiez le nom, les titres de section et les intitulés de champ.');
      return;
    }
    if (this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez le formulaire.');
      return;
    }
    const value = this.formEditor.getRawValue();
    try {
      const result = this.store.saveForm(this.boundForm, {
        name: value.name,
        description: value.description,
        sections: value.sections.map((section) => ({
          id: section.id,
          title: section.title,
          fields: section.fields.map((field) => ({ ...field, options: field.options.split('\n') })),
        })),
      });
      this.open('form', { form: result.id });
      this.success.set('Le brouillon a été enregistré.');
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  publish(item: CollectionForm): void {
    this.clearMessages();
    if (
      !globalThis.confirm(
        'Publier ce formulaire ? Il ne pourra plus être modifié, seulement copié en nouvelle version.',
      )
    )
      return;
    try {
      this.store.publishForm(item);
      this.success.set('Le formulaire est publié et figé.');
    } catch (error: unknown) {
      this.fail(error, 'Publication impossible.');
    }
  }
  newVersion(item: CollectionForm): void {
    this.clearMessages();
    try {
      const result = this.store.newVersion(item);
      this.open('form', { form: result.id });
      this.success.set(`Version ${result.version} créée en brouillon.`);
    } catch (error: unknown) {
      this.fail(error, 'Création impossible.');
    }
  }
  editCampaign(item?: Campaign): void {
    if (!this.confirmDiscard()) return;
    this.clearMessages();
    this.reset();
    this.boundCampaign = item ?? null;
    this.campaignId.set(item?.id ?? '');
    this.editorKey = this.store.key();
    if (item) this.campaignForm.reset({ ...item, agentIds: [...item.agentIds] });
    else this.campaignForm.reset({ target: 1, agentIds: [] });
    this.campaignForm.markAsPristine();
    this.mode.set('campaign-edit');
  }
  toggleAgent(id: string): void {
    const control = this.campaignForm.controls.agentIds;
    control.setValue(
      control.value.includes(id)
        ? control.value.filter((value) => value !== id)
        : [...control.value, id],
    );
    control.markAsDirty();
    this.campaignForm.markAsDirty();
  }
  saveCampaign(): void {
    this.error.set('');
    this.campaignForm.markAllAsTouched();
    if (this.campaignForm.invalid) {
      this.error.set('Vérifiez le nom, le formulaire, la période, l’objectif et les agents.');
      return;
    }
    if (this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez la campagne.');
      return;
    }
    try {
      const result = this.store.saveCampaign(this.boundCampaign, this.campaignForm.getRawValue());
      this.open('campaign', { campaign: result.id });
      this.success.set('La campagne a été enregistrée.');
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  startEntry(campaign: Campaign): void {
    const form = this.formOf(campaign.formId);
    if (!form || !this.confirmDiscard()) return;
    this.clearMessages();
    this.open('entry', { campaign: campaign.id });
    this.editorKey = this.store.key();
    const controls: Record<string, FormControl<string>> = {};
    for (const section of form.sections)
      for (const field of section.fields)
        controls[field.id] = new FormControl('', {
          nonNullable: true,
          validators: field.required ? [Validators.required, Validators.pattern(/\S/)] : [],
        });
    this.answers = new FormGroup(controls);
    const me = this.store.context.user()?.id ?? '';
    this.entryMeta.reset({
      agentId: campaign.agentIds.includes(me) ? me : '',
      date:
        this.today < campaign.startDate
          ? campaign.startDate
          : this.today > campaign.endDate
            ? campaign.endDate
            : this.today,
    });
  }
  saveEntry(): void {
    const campaign = this.selectedCampaign();
    this.error.set('');
    this.entryMeta.markAllAsTouched();
    this.answers.markAllAsTouched();
    if (!campaign || this.entryMeta.invalid || this.answers.invalid) {
      this.error.set('Renseignez l’agent, la date et tous les champs obligatoires.');
      return;
    }
    if (this.editorKey !== this.store.key()) {
      this.error.set('Votre contexte a changé. Rouvrez la saisie.');
      return;
    }
    try {
      const meta = this.entryMeta.getRawValue();
      const result = this.store.submit(
        campaign.id,
        meta.agentId,
        meta.date,
        this.answers.getRawValue(),
      );
      this.open('submission', { submission: result.id });
      this.success.set('La soumission est enregistrée et attend sa validation.');
    } catch (error: unknown) {
      this.fail(error, 'Enregistrement impossible.');
    }
  }
  decide(decision: 'validated' | 'rejected'): void {
    const item = this.selectedSubmission();
    this.clearMessages();
    if (!item) return;
    try {
      this.store.decide(item, decision, this.decisionComment.value);
      this.decisionComment.reset('');
      this.success.set(
        decision === 'validated' ? 'La soumission a été validée.' : 'La soumission a été rejetée.',
      );
    } catch (error: unknown) {
      this.fail(error, 'Décision impossible.');
    }
  }
  exportCsv(): void {
    this.clearMessages();
    if (!this.store.can('export')) {
      this.error.set('Vous ne disposez pas du droit d’exporter ces soumissions.');
      return;
    }
    const project = this.store.context.activeProject();
    downloadCsv(`soumissions-${project?.id ?? 'projet'}.csv`, [
      [
        'Campagne',
        'Formulaire',
        'Agent',
        'Date de collecte',
        'Synchronisée',
        'Statut de validation',
        'Décidé par',
        'Date de décision',
        'Commentaire',
        'Réponses',
      ],
      ...this.submissions().map((item) => [
        this.campaignName(item.campaignId),
        this.formLabel(item.formId),
        this.person(item.agentId),
        item.date,
        item.synced ? 'Oui' : 'Non',
        this.states[item.state],
        item.decidedBy,
        item.decidedOn,
        item.comment,
        (this.formOf(item.formId)?.sections ?? [])
          .flatMap((section) => section.fields)
          .map((field) => `${field.label} : ${item.answers[field.id] ?? ''}`)
          .join(' | '),
      ]),
    ]);
  }
}
