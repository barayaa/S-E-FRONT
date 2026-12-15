import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, forkJoin, from, map, mergeMap, of, toArray, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  CRITERIA,
  CRITERION_CODES,
  EVALUATION_STATUSES,
  EVALUATION_STEPS,
  EVALUATION_TYPES,
  EVALUATOR_ROLES,
  HISTORY_LABELS,
  IMPORTANCES,
  IMPORTANCE_CODES,
  RATING_LABELS,
  RESPONSE_TYPES,
  RESPONSE_TYPE_CODES,
  answerText,
  isEditable,
  type Criterion,
  type CriterionScore,
  type Evaluation,
  type EvaluationQuestion,
  type EvaluationType,
  type Evaluator,
  type EvaluatorRole,
  type Evidence,
  type Finding,
  type HistoryEvent,
  type Importance,
  type Method,
  type ResponseType,
} from '../evaluation-api.model';
import { EvaluationApiService } from '../evaluation-api.service';
import { RecommendationsComponent } from '../recommendations/recommendations.component';

type Tab = 'framing' | 'criteria' | 'questions' | 'findings' | 'recommendations' | 'history';
type Decision = 'approve' | 'reject' | 'publish' | null;

interface Check {
  readonly label: string;
  readonly done: boolean;
  readonly tab: Tab;
}

/**
 * Fiche d'une évaluation : cadrage, notation par critère CAD-OCDE, questions évaluatives,
 * constats et recommandations, puis circuit de soumission, approbation et publication.
 */
@Component({
  selector: 'binov-evaluation-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    EvidenceFieldComponent,
    EvidenceListComponent,
    RecommendationsComponent,
  ],
  templateUrl: './evaluation-detail.component.html',
  styleUrls: ['../../workspace-common.scss', './evaluation-detail.scss'],
})
export class EvaluationDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(EvaluationApiService);
  private readonly details = inject(ProjectDetailsService);
  private readonly session = inject(AuthSessionService);
  private readonly context = inject(TenantWorkspaceContext);

  readonly statuses = EVALUATION_STATUSES;
  readonly steps = EVALUATION_STEPS;
  readonly types = EVALUATION_TYPES;
  readonly typeCodes = Object.keys(EVALUATION_TYPES) as EvaluationType[];
  readonly criteriaInfo = CRITERIA;
  readonly criterionCodes = CRITERION_CODES;
  readonly ratingLabels = RATING_LABELS;
  readonly responseTypes = RESPONSE_TYPES;
  readonly responseTypeCodes = RESPONSE_TYPE_CODES;
  readonly importances = IMPORTANCES;
  readonly importanceCodes = IMPORTANCE_CODES;
  readonly evaluatorRoles = EVALUATOR_ROLES;
  readonly roleCodes = Object.keys(EVALUATOR_ROLES) as EvaluatorRole[];
  readonly stars = [1, 2, 3, 4, 5];
  readonly answerText = answerText;

  private readonly evaluationId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('evaluationId') ?? '')),
    { initialValue: '' },
  );

  readonly evaluation = signal<Evaluation | null>(null);
  readonly criteria = signal<readonly CriterionScore[]>([]);
  readonly questions = signal<readonly EvaluationQuestion[]>([]);
  readonly methods = signal<readonly Method[]>([]);
  readonly findings = signal<readonly Finding[]>([]);
  readonly evaluators = signal<readonly Evaluator[]>([]);
  readonly history = signal<readonly HistoryEvent[]>([]);
  readonly evidence = signal<Readonly<Record<string, readonly Evidence[]>>>({});
  readonly team = signal<readonly ApiTeamMember[]>([]);
  readonly score = signal<number | null>(null);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly tab = signal<Tab>('framing');
  readonly decision = signal<Decision>(null);
  readonly editingInfo = signal(false);
  readonly editingCriterion = signal<Criterion | null>(null);
  readonly addingQuestion = signal(false);
  readonly answering = signal<string | null>(null);
  readonly addingFinding = signal(false);
  readonly openFinding = signal<string | null>(null);
  readonly addingMethod = signal(false);
  readonly fromFinding = signal<Finding | null>(null);
  readonly findingDocs = signal<string[]>([]);

  readonly decisionText = new FormControl('', { nonNullable: true });

  readonly infoForm = new FormGroup({
    type: new FormControl<EvaluationType>('MI_PARCOURS', { nonNullable: true }),
    title: new FormControl('', { nonNullable: true, validators: Validators.required }),
    objective: new FormControl('', { nonNullable: true }),
    scope: new FormControl('', { nonNullable: true }),
    methodology: new FormControl('', { nonNullable: true }),
    plannedStart: new FormControl('', { nonNullable: true }),
    plannedEnd: new FormControl('', { nonNullable: true }),
    leadEvaluatorId: new FormControl('', { nonNullable: true }),
  });

  readonly criterionForm = new FormGroup({
    ratingValue: new FormControl<number | null>(null),
    weight: new FormControl<number | null>(1),
    analysis: new FormControl('', { nonNullable: true }),
    justification: new FormControl('', { nonNullable: true }),
    verificationSource: new FormControl('', { nonNullable: true }),
  });

  readonly questionForm = new FormGroup({
    questionText: new FormControl('', { nonNullable: true, validators: Validators.required }),
    criterion: new FormControl<Criterion | ''>('', { nonNullable: true }),
    responseType: new FormControl<ResponseType>('TEXT', { nonNullable: true }),
    options: new FormControl('', { nonNullable: true }),
    required: new FormControl(true, { nonNullable: true }),
    guidance: new FormControl('', { nonNullable: true }),
  });

  readonly answerForm = new FormGroup({
    text: new FormControl('', { nonNullable: true }),
    value: new FormControl<number | null>(null),
    options: new FormControl<string[]>([], { nonNullable: true }),
    justification: new FormControl('', { nonNullable: true }),
  });

  readonly methodForm = new FormGroup({
    method: new FormControl('', { nonNullable: true, validators: Validators.required }),
    sampling: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
  });

  readonly findingForm = new FormGroup({
    findingText: new FormControl('', { nonNullable: true, validators: Validators.required }),
    criterion: new FormControl<Criterion | ''>('', { nonNullable: true }),
    analysis: new FormControl('', { nonNullable: true }),
    source: new FormControl('', { nonNullable: true }),
    importance: new FormControl<Importance>('MEDIUM', { nonNullable: true }),
  });

  readonly evaluatorForm = new FormGroup({
    userId: new FormControl('', { nonNullable: true }),
    role: new FormControl<EvaluatorRole>('MEMBER', { nonNullable: true }),
  });

  readonly referenceForm = new FormControl('', { nonNullable: true });

  private readonly chosenType = toSignal(this.questionForm.controls.responseType.valueChanges, {
    initialValue: 'TEXT' as ResponseType,
  });

  // Droits et état -----------------------------------------------------------------------

  readonly editable = computed(() => {
    const evaluation = this.evaluation();
    return !!evaluation && isEditable(evaluation);
  });

  readonly canEdit = computed(() => this.editable() && this.session.has('evaluation:update'));
  readonly canRespond = computed(
    () => this.evaluation()?.status === 'DRAFT' && this.session.has('evaluation_question:respond'),
  );

  readonly isChoice = computed(() => {
    const type = this.chosenType();
    return type === 'SELECT' || type === 'MULTI_SELECT';
  });

  readonly stepIndex = computed(() => this.steps.indexOf(this.evaluation()?.status ?? 'PLANNED'));

  /** Ce qu'il manque avant la soumission, dans l'ordre où le serveur le vérifie. */
  readonly checklist = computed<readonly Check[]>(() => {
    const evaluation = this.evaluation();
    const required = this.questions().filter((q) => q.required);
    return [
      { label: 'Période prévue renseignée', done: !!evaluation?.plannedStart, tab: 'framing' },
      {
        label: 'Au moins une méthode de collecte',
        done: this.methods().length > 0,
        tab: 'framing',
      },
      { label: 'Au moins un critère noté', done: this.criteria().length > 0, tab: 'criteria' },
      {
        label: `Questions obligatoires répondues (${required.filter((q) => q.answered).length}/${required.length})`,
        done: required.every((q) => q.answered),
        tab: 'questions',
      },
    ];
  });

  readonly ready = computed(() => this.checklist().every((check) => check.done));

  readonly criterionCards = computed(() =>
    this.criterionCodes.map((code) => ({
      code,
      info: this.criteriaInfo[code],
      score: this.criteria().find((item) => item.criterion === code) ?? null,
    })),
  );

  readonly questionGroups = computed(() => {
    const groups = new Map<string, EvaluationQuestion[]>();
    for (const question of this.questions()) {
      const key = question.criterion ?? '';
      groups.set(key, [...(groups.get(key) ?? []), question]);
    }
    return [...groups.entries()].map(([code, items]) => ({
      label: code ? this.criteriaInfo[code as Criterion].label : 'Questions générales',
      items,
    }));
  });

  readonly sortedFindings = computed(() => {
    const rank: Record<Importance, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    return [...this.findings()].sort(
      (a, b) => rank[a.importance ?? 'LOW'] - rank[b.importance ?? 'LOW'],
    );
  });

  readonly availableMembers = computed(() => {
    const taken = new Set(this.evaluators().map((item) => item.userId));
    return this.team().filter((member) => !taken.has(member.userId));
  });

  constructor() {
    effect(() => {
      const id = this.evaluationId();
      untracked(() => {
        if (id) this.load(id);
      });
    });
  }

  /** Séparation des tâches (B45) : on n'approuve ni ne publie ce qu'on a soumis. */
  isMine(userId: string | null): boolean {
    return !!userId && userId === this.context.user()?.id;
  }

  can(permission: string): boolean {
    return this.session.has(permission);
  }

  person(id: string | null): string {
    if (!id) return '—';
    if (id === this.context.user()?.id) return 'Vous';
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}` : 'Membre hors équipe';
  }

  date(value: string | null): string {
    return value ? value.slice(0, 10).split('-').reverse().join('/') : '—';
  }

  historyLabel(action: string): string {
    return HISTORY_LABELS[action] ?? action;
  }

  // Circuit -----------------------------------------------------------------------------------

  start(): void {
    this.run(
      this.api.start(this.id()),
      'Réalisation démarrée : les questions peuvent être renseignées.',
    );
  }

  submit(): void {
    if (!this.ready()) {
      this.error.set('L’évaluation n’est pas complète : voyez la liste « Avant de soumettre ».');
      return;
    }
    this.run(this.api.submit(this.id()), 'Évaluation soumise pour approbation.');
  }

  openDecision(decision: Decision): void {
    this.decisionText.reset();
    this.error.set('');
    this.decision.set(decision);
  }

  confirmDecision(): void {
    const text = this.decisionText.value;
    switch (this.decision()) {
      case 'approve':
        this.run(this.api.approve(this.id(), text), 'Évaluation approuvée.');
        break;
      case 'reject':
        if (text.trim().length < 5) {
          this.error.set('Expliquez ce qui doit être revu.');
          return;
        }
        this.run(this.api.reject(this.id(), text), 'Évaluation retournée à l’équipe.');
        break;
      case 'publish':
        this.run(this.api.publish(this.id(), text), 'Rapport publié : il est figé et consultable.');
        break;
    }
  }

  download(format: 'pdf' | 'csv'): void {
    const evaluation = this.evaluation();
    if (!evaluation) return;
    this.api.export(evaluation.id, format).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `evaluation-${evaluation.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${format}`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  // Cadrage -----------------------------------------------------------------------------------

  editInfo(): void {
    const evaluation = this.evaluation();
    if (!evaluation) return;
    this.infoForm.reset({
      type: evaluation.type,
      title: evaluation.title,
      objective: evaluation.objective ?? '',
      scope: evaluation.scope ?? '',
      methodology: evaluation.methodology ?? '',
      plannedStart: evaluation.plannedStart ?? '',
      plannedEnd: evaluation.plannedEnd ?? '',
      leadEvaluatorId: evaluation.leadEvaluatorId ?? '',
    });
    this.editingInfo.set(true);
  }

  saveInfo(): void {
    if (this.infoForm.invalid) return;
    this.run(this.api.update(this.id(), this.infoForm.getRawValue()), 'Cadrage enregistré.', () =>
      this.editingInfo.set(false),
    );
  }

  addEvaluator(): void {
    const { userId, role } = this.evaluatorForm.getRawValue();
    if (!userId) return;
    this.mutate(this.api.addEvaluator(this.id(), userId, role), () => {
      this.evaluatorForm.reset({ userId: '', role: 'MEMBER' });
      this.reloadEvaluators();
    });
  }

  removeEvaluator(evaluator: Evaluator): void {
    this.mutate(this.api.removeEvaluator(this.id(), evaluator.id), () => this.reloadEvaluators());
  }

  addMethod(): void {
    if (this.methodForm.invalid) return;
    this.mutate(this.api.addMethod(this.id(), this.methodForm.getRawValue()), (method) => {
      this.methods.update((items) => [...items, method]);
      this.methodForm.reset();
      this.addingMethod.set(false);
    });
  }

  removeMethod(method: Method): void {
    this.mutate(this.api.deleteMethod(method.id), () =>
      this.methods.update((items) => items.filter((item) => item.id !== method.id)),
    );
  }

  // Critères ----------------------------------------------------------------------------------

  editCriterion(code: Criterion, score: CriterionScore | null): void {
    this.criterionForm.reset({
      ratingValue: score?.ratingValue ?? null,
      weight: score?.weight ?? 1,
      analysis: score?.analysis ?? '',
      justification: score?.justification ?? '',
      verificationSource: score?.verificationSource ?? '',
    });
    this.editingCriterion.set(code);
  }

  rate(value: number): void {
    const current = this.criterionForm.controls.ratingValue.value;
    this.criterionForm.controls.ratingValue.setValue(current === value ? null : value);
  }

  saveCriterion(code: Criterion, score: CriterionScore | null): void {
    const raw = this.criterionForm.getRawValue();
    const input = { ...raw, criterion: code };
    this.mutate(this.api.saveCriterion(this.id(), score?.id ?? null, input), (saved) => {
      this.criteria.update((items) => [...items.filter((item) => item.criterion !== code), saved]);
      this.editingCriterion.set(null);
      this.reloadScore();
    });
  }

  // Questions ---------------------------------------------------------------------------------

  openQuestion(): void {
    this.questionForm.reset({ responseType: 'TEXT', required: true, criterion: '' });
    this.addingQuestion.set(true);
  }

  addQuestion(): void {
    if (this.questionForm.invalid) return;
    const raw = this.questionForm.getRawValue();
    const options = raw.options
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);
    if (this.isChoice() && options.length < 2) {
      this.error.set('Indiquez au moins deux options, une par ligne.');
      return;
    }
    this.mutate(this.api.addQuestion(this.id(), { ...raw, options }), (question) => {
      this.questions.update((items) => [...items, question]);
      this.addingQuestion.set(false);
    });
  }

  removeQuestion(question: EvaluationQuestion): void {
    this.mutate(this.api.deleteQuestion(question.id), () =>
      this.questions.update((items) => items.filter((item) => item.id !== question.id)),
    );
  }

  startAnswer(question: EvaluationQuestion): void {
    this.answerForm.reset({
      text: question.responseText ?? '',
      value: question.responseValue,
      options: [...question.responseOptions],
      justification: question.responseJustification ?? '',
    });
    this.answering.set(question.id);
  }

  toggleOption(question: EvaluationQuestion, option: string): void {
    const control = this.answerForm.controls.options;
    const current = control.value;
    if (question.responseType === 'SELECT') {
      control.setValue([option]);
      return;
    }
    control.setValue(
      current.includes(option) ? current.filter((item) => item !== option) : [...current, option],
    );
  }

  saveAnswer(question: EvaluationQuestion): void {
    const raw = this.answerForm.getRawValue();
    const numeric = question.responseType === 'SCALE' || question.responseType === 'NUMBER';
    const choice = question.responseType === 'SELECT' || question.responseType === 'MULTI_SELECT';
    const response = {
      responseText: numeric || choice ? null : raw.text.trim() || null,
      responseValue: numeric ? raw.value : null,
      responseOptions: choice ? raw.options : [],
      responseJustification: raw.justification,
    };
    this.mutate(this.api.respond(question.id, response), (saved) => {
      this.questions.update((items) => items.map((item) => (item.id === saved.id ? saved : item)));
      this.answering.set(null);
    });
  }

  // Constats ----------------------------------------------------------------------------------

  openFindingForm(): void {
    this.findingForm.reset({ importance: 'MEDIUM', criterion: '' });
    this.addingFinding.set(true);
  }

  addFinding(): void {
    if (this.findingForm.invalid) return;
    this.mutate(this.api.addFinding(this.id(), this.findingForm.getRawValue()), (finding) => {
      this.findings.update((items) => [...items, finding]);
      this.addingFinding.set(false);
    });
  }

  removeFinding(finding: Finding): void {
    this.mutate(this.api.deleteFinding(finding.id), () =>
      this.findings.update((items) => items.filter((item) => item.id !== finding.id)),
    );
  }

  toggleFinding(finding: Finding): void {
    const open = this.openFinding() === finding.id ? null : finding.id;
    this.openFinding.set(open);
    this.findingDocs.set([]);
    this.referenceForm.reset();
    if (open && !this.evidence()[finding.id]) this.reloadEvidence(finding.id);
  }

  /** Les documents choisis et la référence saisie deviennent chacun une preuve du constat. */
  addEvidence(finding: Finding): void {
    const reference = this.referenceForm.value.trim();
    const calls: Observable<Evidence>[] = this.findingDocs().map((documentId) =>
      this.api.addEvidence(finding.id, documentId, '', ''),
    );
    if (reference) calls.push(this.api.addEvidence(finding.id, null, reference, reference));
    if (!calls.length) return;

    const all$ = from(calls).pipe(
      mergeMap((call$) => call$),
      toArray(),
    );
    this.mutate(all$, () => {
      this.findingDocs.set([]);
      this.referenceForm.reset();
      this.reloadEvidence(finding.id);
    });
  }

  removeEvidence(finding: Finding, evidence: Evidence): void {
    this.mutate(this.api.deleteEvidence(evidence.id), () => this.reloadEvidence(finding.id));
  }

  documentIds(items: readonly Evidence[]): string[] {
    return items.map((item) => item.documentId).filter((id): id is string => !!id);
  }

  references(items: readonly Evidence[]): Evidence[] {
    return items.filter((item) => !item.documentId);
  }

  recommendFrom(finding: Finding): void {
    this.fromFinding.set(finding);
    this.tab.set('recommendations');
  }

  onRecommendationsChanged(): void {
    this.api
      .findings(this.id())
      .pipe(catchError(() => of(this.findings() as Finding[])))
      .subscribe((items) => this.findings.set(items));
  }

  // Chargement --------------------------------------------------------------------------------

  private id(): string {
    return this.evaluation()?.id ?? this.evaluationId();
  }

  private load(id: string): void {
    this.loading.set(true);
    const safe = <T>(call$: Observable<T[]>) => call$.pipe(catchError(() => of([] as T[])));

    forkJoin({
      evaluation: this.api.get(id),
      criteria: safe(this.api.criteria(id)),
      questions: safe(this.api.questions(id)),
      methods: safe(this.api.methods(id)),
      findings: safe(this.api.findings(id)),
      evaluators: safe(this.api.evaluators(id)),
    }).subscribe({
      next: (data) => {
        this.loading.set(false);
        this.evaluation.set(data.evaluation);
        this.criteria.set(data.criteria);
        this.questions.set(data.questions);
        this.methods.set(data.methods);
        this.findings.set(data.findings);
        this.evaluators.set(data.evaluators);
        this.loadTeam(data.evaluation.projectId);
        this.reloadHistory();
        this.reloadScore();
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private loadTeam(projectId: string): void {
    this.details
      .getTeam(projectId)
      .pipe(catchError(() => of([] as ApiTeamMember[])))
      .subscribe((team) => this.team.set(team));
  }

  private reloadHistory(): void {
    if (!this.can('evaluation:history:read')) return;
    this.api
      .history(this.id())
      .pipe(catchError(() => of([] as HistoryEvent[])))
      .subscribe((items) => this.history.set(items));
  }

  private reloadScore(): void {
    if (!this.can('evaluation_report:read')) return;
    this.api
      .report(this.id())
      .pipe(catchError(() => of({ weightedScore: null })))
      .subscribe((report) => this.score.set(report.weightedScore));
  }

  private reloadEvaluators(): void {
    this.api
      .evaluators(this.id())
      .pipe(catchError(() => of([] as Evaluator[])))
      .subscribe((items) => this.evaluators.set(items));
  }

  private reloadEvidence(findingId: string): void {
    this.api
      .evidence(findingId)
      .pipe(catchError(() => of([] as Evidence[])))
      .subscribe((items) => this.evidence.update((map) => ({ ...map, [findingId]: items })));
  }

  /** Changement d'état de l'évaluation (cadrage ou circuit). */
  private run(call$: Observable<Evaluation>, message: string, after: () => void = () => {}): void {
    this.mutate(call$, (evaluation) => {
      this.evaluation.set(evaluation);
      this.decision.set(null);
      this.success.set(message);
      this.reloadHistory();
      after();
    });
  }

  /** Appel simple : occupe la page, affiche l'erreur éventuelle. */
  private mutate<T>(call$: Observable<T>, next: (result: T) => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    call$.subscribe({
      next: (result) => {
        this.busy.set(false);
        next(result);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
