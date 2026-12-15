import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { concat, last, map, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import {
  FORM_STATUSES,
  QUESTION_TYPES,
  QUESTION_TYPE_CODES,
  slugOf,
  type Answers,
  type CollectionForm,
  type FormVersion,
  type Question,
  type QuestionInput,
  type QuestionType,
} from '../collection-api.model';
import { CollectionApiService } from '../collection-api.service';
import { FormRendererComponent } from '../form-renderer/form-renderer.component';

type Panel = 'info' | 'archive' | 'expire' | 'reactivate' | null;

/** Éditeur en cours : nouvelle question, ou modification d'une question existante. */
type Editing = { kind: 'new' } | { kind: 'edit'; question: Question } | null;

/**
 * Concepteur de formulaire. À gauche on construit les questions, à droite on voit
 * le formulaire tel que l'agent le remplira, conditions comprises.
 */
@Component({
  selector: 'binov-form-designer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    FormRendererComponent,
  ],
  templateUrl: './form-designer.component.html',
  styleUrls: ['../collection-page/collection-page.scss', './form-designer.scss'],
})
export class FormDesignerComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CollectionApiService);
  private readonly session = inject(AuthSessionService);

  readonly formStatuses = FORM_STATUSES;
  readonly types = QUESTION_TYPES;
  readonly typeCodes = QUESTION_TYPE_CODES;

  private readonly formId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('formId') ?? '')),
    { initialValue: '' },
  );

  readonly form = signal<CollectionForm | null>(null);
  readonly versions = signal<readonly FormVersion[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly panel = signal<Panel>(null);
  readonly editing = signal<Editing>(null);
  readonly confirmDelete = signal<string | null>(null);
  /** Réponses d'essai de l'aperçu, pour tester les conditions. */
  readonly preview = signal<Answers>({});

  readonly questionForm = new FormGroup({
    label: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
    type: new FormControl<QuestionType>('TEXT', { nonNullable: true }),
    required: new FormControl(false, { nonNullable: true }),
    options: new FormControl('', { nonNullable: true }),
    section: new FormControl('', { nonNullable: true }),
    helpText: new FormControl('', { nonNullable: true }),
    conditionOn: new FormControl('', { nonNullable: true }),
    conditionValue: new FormControl('', { nonNullable: true }),
  });

  readonly infoForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: Validators.required }),
    description: new FormControl('', { nonNullable: true }),
  });

  readonly reason = new FormControl('', { nonNullable: true });
  readonly expireDate = new FormControl('', { nonNullable: true });

  private readonly chosenType = toSignal(this.questionForm.controls.type.valueChanges, {
    initialValue: 'TEXT' as QuestionType,
  });
  private readonly conditionOn = toSignal(this.questionForm.controls.conditionOn.valueChanges, {
    initialValue: '',
  });

  // Droits et état -----------------------------------------------------------------------

  readonly canEdit = computed(() => this.session.has('form:update'));
  readonly canCheck = computed(() => this.session.has('form:validate'));
  readonly canPublish = computed(() => this.session.has('form:publish'));
  readonly canCollect = computed(() => this.session.has('submission:create'));

  /** Un formulaire archivé ou expiré est figé ; un formulaire en collecte reste améliorable. */
  readonly editable = computed(() => {
    const status = this.form()?.status;
    return this.canEdit() && (status === 'DRAFT' || status === 'ACTIVE');
  });

  readonly questions = computed(() => this.form()?.questions ?? []);

  readonly sections = computed(() => [
    ...new Set(
      this.questions()
        .map((q) => q.section)
        .filter((s): s is string => !!s),
    ),
  ]);

  readonly isChoice = computed(() => {
    const type = this.chosenType();
    return type === 'CHOICE' || type === 'MULTI_CHOICE';
  });

  /** Questions qui peuvent conditionner celle en cours : placées avant, à réponse fermée. */
  readonly conditionSources = computed(() => {
    const editing = this.editing();
    const all = this.questions();
    const limit = editing?.kind === 'edit' ? all.indexOf(editing.question) : all.length;
    return all
      .slice(0, limit < 0 ? all.length : limit)
      .filter((q) => q.type === 'BOOLEAN' || q.type === 'CHOICE');
  });

  readonly conditionValues = computed(() => {
    const source = this.questions().find((q) => q.questionId === this.conditionOn());
    if (!source) return [];
    if (source.type === 'BOOLEAN') {
      return [
        { value: 'true', label: 'Oui' },
        { value: 'false', label: 'Non' },
      ];
    }
    return source.options.map((option) => ({ value: option, label: option }));
  });

  /** Ce que la publication changera : utile pour un formulaire déjà en collecte. */
  readonly nextVersion = computed(() => (this.form()?.publishedVersionNumber ?? 0) + 1);

  constructor() {
    effect(() => {
      const id = this.formId();
      untracked(() => {
        if (id) this.load(id);
      });
    });
  }

  questionLabel(id: string): string {
    return this.questions().find((q) => q.questionId === id)?.label ?? id;
  }

  isEditing(question: Question): boolean {
    const editing = this.editing();
    return editing?.kind === 'edit' && editing.question.questionId === question.questionId;
  }

  conditionText(question: Question): string {
    if (!question.showIf) return '';
    const value = question.showIf.equals;
    const shown = value === 'true' ? 'Oui' : value === 'false' ? 'Non' : value;
    return `si « ${this.questionLabel(question.showIf.questionId)} » = ${shown}`;
  }

  // Questions ---------------------------------------------------------------------------------

  startNew(type: QuestionType = 'TEXT'): void {
    const last = this.questions()[this.questions().length - 1];
    this.questionForm.reset({
      label: '',
      type,
      required: false,
      options: '',
      section: last?.section ?? '',
      helpText: '',
      conditionOn: '',
      conditionValue: '',
    });
    this.editing.set({ kind: 'new' });
    this.clearMessages();
  }

  startEdit(question: Question): void {
    this.questionForm.reset({
      label: question.label,
      type: question.type,
      required: question.required,
      options: question.options.join('\n'),
      section: question.section ?? '',
      helpText: question.helpText ?? '',
      conditionOn: question.showIf?.questionId ?? '',
      conditionValue: question.showIf?.equals ?? '',
    });
    this.editing.set({ kind: 'edit', question });
    this.clearMessages();
  }

  saveQuestion(): void {
    const form = this.form();
    const editing = this.editing();
    this.questionForm.markAllAsTouched();
    if (!form || !editing || this.questionForm.invalid) return;

    const raw = this.questionForm.getRawValue();
    const options = raw.options
      .split('\n')
      .map((option) => option.trim())
      .filter(Boolean);

    if (this.isChoice() && options.length < 2) {
      this.error.set('Indiquez au moins deux options, une par ligne.');
      return;
    }

    const input: QuestionInput = {
      questionId: editing.kind === 'edit' ? editing.question.questionId : this.newId(raw.label),
      type: raw.type,
      label: raw.label,
      required: raw.required,
      options: [...new Set(options)],
      section: raw.section,
      helpText: raw.helpText,
      showIf:
        raw.conditionOn && raw.conditionValue
          ? { questionId: raw.conditionOn, equals: raw.conditionValue }
          : null,
    };

    const call$ =
      editing.kind === 'edit'
        ? this.api.updateQuestion(form.id, input.questionId, input)
        : this.api.addQuestion(form.id, input);

    this.run(call$, editing.kind === 'edit' ? 'Question modifiée.' : 'Question ajoutée.', () => {
      this.editing.set(null);
    });
  }

  deleteQuestion(question: Question): void {
    const form = this.form();
    if (!form) return;
    this.run(this.api.deleteQuestion(form.id, question.questionId), 'Question supprimée.', () => {
      this.confirmDelete.set(null);
      this.editing.set(null);
    });
  }

  /** Échange l'ordre de deux questions voisines. */
  move(question: Question, direction: -1 | 1): void {
    const form = this.form();
    const list = this.questions();
    const index = list.indexOf(question);
    const other = list[index + direction];
    if (!form || !other) return;

    const first = this.api.updateQuestion(form.id, question.questionId, {
      ...this.toInput(question),
      order: other.order === question.order ? other.order + direction : other.order,
    });
    const second = this.api.updateQuestion(form.id, other.questionId, {
      ...this.toInput(other),
      order: question.order,
    });
    this.run(concat(first, second).pipe(last()), '', () => {});
  }

  // Cycle de vie ------------------------------------------------------------------------------

  openInfo(): void {
    const form = this.form();
    this.infoForm.reset({ title: form?.title ?? '', description: form?.description ?? '' });
    this.openPanel('info');
  }

  openPanel(panel: Panel): void {
    this.reason.reset();
    this.expireDate.reset();
    this.clearMessages();
    this.panel.set(panel);
  }

  saveInfo(): void {
    const form = this.form();
    if (!form || this.infoForm.invalid) return;
    const { title, description } = this.infoForm.getRawValue();
    this.run(this.api.updateForm(form.id, title, description), 'Informations enregistrées.');
  }

  check(): void {
    const form = this.form();
    if (!form) return;
    this.run(this.api.checkForm(form.id), 'Le formulaire est complet et cohérent.');
  }

  publish(): void {
    const form = this.form();
    if (!form) return;
    this.busy.set(true);
    this.clearMessages();
    this.api.publish(form.id).subscribe({
      next: (version) => {
        this.busy.set(false);
        this.success.set(`Version ${version.versionNumber} publiée : les agents peuvent saisir.`);
        this.load(form.id);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  archive(): void {
    const form = this.form();
    if (!form) return;
    this.run(this.api.archive(form.id, this.reason.value), 'Formulaire archivé.');
  }

  expire(): void {
    const form = this.form();
    if (!form || !this.expireDate.value) {
      this.error.set('Choisissez la date de fin de collecte.');
      return;
    }
    const call$ = this.api.expire(form.id, this.expireDate.value, this.reason.value);
    this.run(call$, 'Date de fin de collecte enregistrée.');
  }

  reactivate(): void {
    const form = this.form();
    if (!form) return;
    this.run(this.api.reactivate(form.id, this.reason.value), 'Collecte rouverte.');
  }

  // Interne -----------------------------------------------------------------------------------

  private load(id: string): void {
    this.loading.set(true);
    this.api.form(id).subscribe({
      next: (form) => {
        this.loading.set(false);
        this.form.set(form);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
    this.api.versions(id).subscribe({
      next: (versions) => this.versions.set(versions),
      error: () => this.versions.set([]),
    });
  }

  private run(call$: Observable<CollectionForm>, message: string, after: () => void = () => {}) {
    this.busy.set(true);
    this.clearMessages();
    call$.subscribe({
      next: (form) => {
        this.busy.set(false);
        this.form.set(form);
        this.panel.set(null);
        if (message) this.success.set(message);
        after();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.error.set(ApiError.from(error).message);
  }

  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }

  /** Identifiant stable tiré du libellé, rendu unique dans le formulaire. */
  private newId(label: string): string {
    const base = slugOf(label) || 'question';
    const taken = new Set(this.questions().map((q) => q.questionId));
    let id = base;
    for (let index = 2; taken.has(id); index++) id = `${base}_${index}`;
    return id;
  }

  private toInput(question: Question): QuestionInput {
    return {
      questionId: question.questionId,
      type: question.type,
      label: question.label,
      required: question.required,
      options: question.options,
      section: question.section ?? '',
      helpText: question.helpText ?? '',
      showIf: question.showIf,
      order: question.order,
    };
  }
}
