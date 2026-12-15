import { localToday } from '../../../../shared/utils/local-date';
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
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, forkJoin, map, of, switchMap, tap, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  DECISION_LABELS,
  SUBMISSION_STATUSES,
  SUBMISSION_STEPS,
  missingAnswers,
  type Answers,
  type CollectionForm,
  type Question,
  type Submission,
  type SubmissionEvent,
  type SubmissionMeta,
} from '../collection-api.model';
import { CollectionApiService } from '../collection-api.service';
import { FormRendererComponent } from '../form-renderer/form-renderer.component';

type Decision = 'reject' | 'correction' | null;

/**
 * Une collecte : saisie par l'agent (nouvelle ou en correction), puis vérification
 * et validation. Une même page pour tout le circuit, l'écran s'adapte au statut et au rôle.
 */
@Component({
  selector: 'binov-submission-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, NzButtonModule, NzInputModule, FormRendererComponent],
  templateUrl: './submission-page.component.html',
  styleUrls: ['../collection-page/collection-page.scss', './submission-page.scss'],
})
export class SubmissionPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(CollectionApiService);
  private readonly details = inject(ProjectDetailsService);
  private readonly session = inject(AuthSessionService);
  private readonly context = inject(TenantWorkspaceContext);

  readonly statuses = SUBMISSION_STATUSES;
  readonly steps = SUBMISSION_STEPS;

  private readonly params = toSignal(
    this.route.paramMap.pipe(
      map((params) => ({
        formId: params.get('formId'),
        submissionId: params.get('submissionId'),
      })),
    ),
    { initialValue: { formId: null, submissionId: null } },
  );

  readonly form = signal<CollectionForm | null>(null);
  readonly questions = signal<readonly Question[]>([]);
  readonly submission = signal<Submission | null>(null);
  readonly history = signal<readonly SubmissionEvent[]>([]);
  readonly team = signal<readonly ApiTeamMember[]>([]);
  readonly answers = signal<Answers>({});
  readonly highlight = signal<readonly string[]>([]);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly decision = signal<Decision>(null);
  /** Saisie terminée et soumise : on propose d'en commencer une autre. */
  readonly done = signal(false);

  readonly collectionDate = new FormControl(today(), { nonNullable: true });
  readonly respondentRef = new FormControl('', { nonNullable: true });
  readonly reason = new FormControl('', { nonNullable: true });

  // Droits et état -----------------------------------------------------------------------

  readonly isNew = computed(() => !this.submission());
  readonly mine = computed(() => {
    const submission = this.submission();
    return !submission || submission.createdBy === this.context.user()?.id;
  });

  readonly editable = computed(() => {
    const status = this.submission()?.status;
    if (!status) return this.session.has('submission:create');
    if (!this.mine()) return false;
    if (status === 'DRAFT') return this.session.has('submission:create');
    return (
      (status === 'A_CORRIGER' || status === 'REJETEE') && this.session.has('submission:correct')
    );
  });

  readonly canSubmit = computed(() => this.session.has('submission:submit'));
  readonly canVerify = computed(
    () =>
      this.submission()?.status === 'SOUMISE' && this.session.has('submission:validate_supervisor'),
  );
  readonly canValidate = computed(
    () =>
      this.submission()?.status === 'VALIDEE_SUPERVISEUR' &&
      this.session.has('submission:validate') &&
      !this.mine(),
  );
  readonly canReturn = computed(() => {
    const status = this.submission()?.status;
    return (
      (status === 'SOUMISE' || status === 'VALIDEE_SUPERVISEUR') &&
      this.session.has('submission:reject')
    );
  });

  /** Position de la collecte dans le circuit, pour l'indicateur d'étapes. */
  readonly stepIndex = computed(() => {
    const status = this.submission()?.status ?? 'DRAFT';
    const index = this.steps.findIndex((step) => step.status === status);
    return index < 0 ? 0 : index;
  });

  readonly returned = computed(() => {
    const status = this.submission()?.status;
    return status === 'A_CORRIGER' || status === 'REJETEE';
  });

  /** Dernier motif de rejet ou de demande de correction, à montrer à l'agent. */
  readonly lastReturn = computed(() =>
    this.history().find((item) => item.action === 'REJECT' || item.action === 'REQUEST_CORRECTION'),
  );

  readonly answeredCount = computed(() => {
    const answers = this.answers();
    return this.questions().filter(
      (q) => answers[q.questionId] !== null && answers[q.questionId] !== undefined,
    ).length;
  });

  constructor() {
    effect(() => {
      const { formId, submissionId } = this.params();
      untracked(() => this.load(formId, submissionId));
    });
  }

  person(id: string | null): string {
    if (!id) return '—';
    if (id === this.context.user()?.id) return 'Vous';
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}` : 'Membre hors équipe';
  }

  eventLabel(event: SubmissionEvent): string {
    if (event.type === 'VERSION') {
      return event.versionNumber === 1 ? 'Saisie' : `Correction (version ${event.versionNumber})`;
    }
    return DECISION_LABELS[event.action] ?? event.action;
  }

  // Saisie ----------------------------------------------------------------------------------

  saveDraft(): void {
    this.persist().subscribe({
      next: (submission) => this.after(submission, 'Brouillon enregistré.'),
      error: (error: unknown) => this.fail(error),
    });
  }

  /** Contrôle les réponses obligatoires ici, avant que le serveur ne le fasse. */
  submit(): void {
    const missing = missingAnswers(this.questions(), this.answers());
    this.highlight.set(missing.map((question) => question.questionId));
    if (missing.length) {
      this.error.set(
        `${missing.length} réponse(s) obligatoire(s) manquante(s), signalée(s) en rouge.`,
      );
      return;
    }

    this.persist()
      .pipe(switchMap((saved) => this.api.submit(saved.id)))
      .subscribe({
        next: (submission) => {
          this.after(submission, 'Collecte soumise : elle part en vérification.');
          this.done.set(this.isEntryRoute());
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  startAnother(): void {
    this.submission.set(null);
    this.answers.set({});
    this.highlight.set([]);
    this.history.set([]);
    this.respondentRef.reset();
    this.collectionDate.setValue(today());
    this.done.set(false);
    this.success.set('');
  }

  /** Enregistre le brouillon sans message, pour y rattacher une photo ou un fichier. */
  readonly ensureDraft = (): Observable<string> => {
    const current = this.submission();
    if (current) return of(current.id);
    return this.persist().pipe(
      tap((created) => {
        this.busy.set(false);
        this.submission.set(created);
      }),
      map((created) => created.id),
    );
  };

  // Décisions -------------------------------------------------------------------------------

  verify(): void {
    this.decide(this.api.verify(this.id()), 'Collecte vérifiée : elle part en validation finale.');
  }

  validate(): void {
    this.decide(this.api.validate(this.id()), 'Collecte validée : ses données comptent désormais.');
  }

  confirmReturn(): void {
    const reason = this.reason.value.trim();
    if (reason.length < 5) {
      this.error.set('Expliquez ce qui ne va pas : l’agent doit savoir quoi corriger.');
      return;
    }
    const call$ =
      this.decision() === 'reject'
        ? this.api.reject(this.id(), reason)
        : this.api.requestCorrection(this.id(), reason);
    const message =
      this.decision() === 'reject' ? 'Collecte rejetée.' : 'Collecte renvoyée pour correction.';
    this.decide(call$, message);
  }

  openDecision(decision: Decision): void {
    this.reason.reset();
    this.error.set('');
    this.decision.set(decision);
  }

  // Interne -----------------------------------------------------------------------------------

  /** Crée la collecte, ou enregistre ses réponses (brouillon ou correction). */
  private persist(): Observable<Submission> {
    const form = this.form();
    const submission = this.submission();
    const meta = this.meta();
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    if (!submission) return this.api.start(form as CollectionForm, meta, this.answers());
    if (submission.status === 'DRAFT')
      return this.api.saveDraft(submission.id, this.answers(), meta);
    return this.api.correct(submission.id, this.answers(), meta);
  }

  private decide(call$: Observable<Submission>, message: string): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    call$.subscribe({
      next: (submission) => {
        this.decision.set(null);
        this.after(submission, message);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private after(submission: Submission, message: string): void {
    this.busy.set(false);
    this.submission.set(submission);
    this.highlight.set([]);
    this.success.set(message);
    this.loadHistory(submission.id);
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.error.set(ApiError.from(error).message);
  }

  private id(): string {
    return this.submission()?.id ?? '';
  }

  private meta(): SubmissionMeta {
    const submission = this.submission();
    return {
      collectionDate: this.collectionDate.value,
      respondentRef: this.respondentRef.value,
      latitude: submission?.latitude ?? null,
      longitude: submission?.longitude ?? null,
    };
  }

  private isEntryRoute(): boolean {
    return !!this.params().formId;
  }

  private load(formId: string | null, submissionId: string | null): void {
    this.loading.set(true);
    this.error.set('');

    const submission$: Observable<Submission | null> = submissionId
      ? this.api.submission(submissionId)
      : of(null);

    submission$
      .pipe(
        switchMap((submission) => {
          const id = submission?.formId ?? formId ?? '';
          return forkJoin({
            submission: of(submission),
            form: this.api.form(id),
            versions: this.api.versions(id).pipe(catchError(() => of([]))),
          });
        }),
      )
      .subscribe({
        next: ({ submission, form, versions }) => {
          // La collecte se lit avec la version du formulaire sur laquelle elle a été saisie.
          const versionId = submission?.formVersionId ?? form.publishedVersionId;
          const version = versions.find((item) => item.id === versionId);
          this.form.set(form);
          this.questions.set(version?.questions ?? form.questions);
          this.submission.set(submission);
          this.answers.set(submission?.answers ?? {});
          this.respondentRef.setValue(submission?.respondentRef ?? '');
          this.collectionDate.setValue(submission?.collectionDate ?? today());
          this.loading.set(false);
          this.loadTeam(form.projectId);
          if (submission) this.loadHistory(submission.id);
          if (!submission && form.status !== 'ACTIVE') {
            this.error.set('Ce formulaire n’est pas ouvert à la collecte.');
          }
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(ApiError.from(error).message);
        },
      });
  }

  private loadHistory(id: string): void {
    const canRead = this.session.has('submission:read') || this.session.has('submission:read_own');
    if (!canRead) return;
    this.api
      .history(id)
      .pipe(catchError(() => of([] as SubmissionEvent[])))
      .subscribe((items) => this.history.set(items));
  }

  private loadTeam(projectId: string): void {
    this.details
      .getTeam(projectId)
      .pipe(catchError(() => of([] as ApiTeamMember[])))
      .subscribe((team) => this.team.set(team));
  }

  backToList(): void {
    void this.router.navigate(['/tenant-workspace/modules/M04']);
  }
}

function today(): string {
  return localToday();
}
