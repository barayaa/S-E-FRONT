import { DateBoundsDirective } from '../../../../shared/directives/date-bounds.directive';
import { localToday } from '../../../../shared/utils/local-date';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, forkJoin, map, type Observable, of, switchMap } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { ProjectStore } from '../../projects/project.store';
import {
  ACTIVITY_STATUSES,
  PROGRESS_STATUSES,
  type ActivityExecution,
  type ActivityTimeline,
  type Progress,
} from '../execution-api.model';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import { CorrectiveActionsComponent } from '../corrective-actions/corrective-actions.component';
import { ExecutionApiService } from '../execution-api.service';

/** Ce que le formulaire est en train de faire. */
type FormMode =
  | { readonly kind: 'new' }
  | { readonly kind: 'edit'; readonly progress: Progress }
  | { readonly kind: 'corrective'; readonly progress: Progress };

interface Decision {
  readonly kind: 'validate' | 'reject';
  readonly progress: Progress;
}

interface ActivityData {
  readonly activity: ActivityExecution | null;
  readonly timeline: ActivityTimeline;
}

const today = () => localToday();

/** Suivi d'une activité : déclarations d'avancement, décisions et jalons. */
@Component({
  selector: 'binov-activity-execution',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DateBoundsDirective,
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    CorrectiveActionsComponent,
    EvidenceFieldComponent,
    EvidenceListComponent,
  ],
  templateUrl: './activity-execution.component.html',
  styleUrls: ['../execution-page/execution-page.scss', './activity-execution.scss'],
})
export class ActivityExecutionComponent {
  readonly context = inject(TenantWorkspaceContext);
  readonly store = inject(ProjectStore);
  private readonly api = inject(ExecutionApiService);
  private readonly session = inject(AuthSessionService);
  private readonly route = inject(ActivatedRoute);

  readonly statuses = ACTIVITY_STATUSES;
  readonly progressStatuses = PROGRESS_STATUSES;

  readonly data = signal<ActivityData | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly mode = signal<FormMode | null>(null);
  readonly decision = signal<Decision | null>(null);

  readonly form = new FormGroup({
    quantityCompleted: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)],
    }),
    unit: new FormControl('', { nonNullable: true }),
    reportedAt: new FormControl(today(), { nonNullable: true, validators: Validators.required }),
    comment: new FormControl('', { nonNullable: true }),
  });

  readonly decisionComment = new FormControl('', { nonNullable: true });

  /** Pièces justificatives jointes à la déclaration en cours (photos, PV, listes…). */
  readonly evidence = signal<string[]>([]);

  private readonly activityId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('activityId') ?? '')),
    { initialValue: '' },
  );
  private readonly reload = signal(0);

  // Droits (le serveur reste seul juge) -----------------------------------------------------

  readonly canCreate = computed(() => this.session.has('progress:create'));
  readonly canUpdate = computed(() => this.session.has('progress:update'));
  readonly canValidate = computed(() => this.session.has('progress:validate'));

  // Lecture -----------------------------------------------------------------------------------

  readonly activity = computed(() => this.data()?.activity ?? null);
  readonly timeline = computed(() => this.data()?.timeline ?? null);

  readonly closed = computed(() => {
    const status = this.timeline()?.status;
    return status === 'ACHEVEE' || status === 'ANNULEE';
  });

  /** Déclarations de la plus récente à la plus ancienne. */
  readonly progress = computed(() =>
    [...(this.timeline()?.progress ?? [])].sort(
      (a, b) => b.reportedAt.localeCompare(a.reportedAt) || b.createdAt.localeCompare(a.createdAt),
    ),
  );

  readonly unit = computed(() => this.activity()?.unit ?? '');

  constructor() {
    const request = computed(() => ({ activityId: this.activityId(), tick: this.reload() }));

    toObservable(request)
      .pipe(
        switchMap(({ activityId }) => (activityId ? this.fetch(activityId) : of(null))),
        takeUntilDestroyed(),
      )
      .subscribe((data) => {
        this.data.set(data);
        this.loading.set(false);
      });
  }

  // Formulaire de déclaration ---------------------------------------------------------------

  openNew(): void {
    this.form.reset({
      quantityCompleted: null,
      unit: this.unit(),
      reportedAt: today(),
      comment: '',
    });
    this.evidence.set([]);
    this.mode.set({ kind: 'new' });
    this.clearMessages();
  }

  openEdit(progress: Progress): void {
    this.fill(progress);
    this.mode.set({ kind: 'edit', progress });
    this.clearMessages();
  }

  openCorrective(progress: Progress): void {
    this.fill(progress);
    this.form.controls.reportedAt.setValue(today());
    this.mode.set({ kind: 'corrective', progress });
    this.clearMessages();
  }

  closeForm(): void {
    this.mode.set(null);
  }

  /** Enregistre la déclaration ; `submit` la transmet aussitôt pour validation. */
  save(submit: boolean): void {
    const mode = this.mode();
    if (!mode) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set('Indiquez la quantité réalisée et la date du constat.');
      return;
    }

    const raw = this.form.getRawValue();
    const input = {
      ...raw,
      quantityCompleted: raw.quantityCompleted ?? 0,
      evidenceDocumentIds: this.evidence(),
    };

    const saved$ =
      mode.kind === 'new'
        ? this.api.createProgress(this.activityId(), input)
        : mode.kind === 'edit'
          ? this.api.updateProgress(mode.progress.id, input)
          : this.api.createCorrective(mode.progress.id, input);

    const done$ = saved$.pipe(
      switchMap((progress) => (submit ? this.api.submit(progress.id) : of(progress))),
    );

    this.run(done$, submit ? 'Déclaration transmise pour validation.' : 'Brouillon enregistré.');
    this.mode.set(null);
  }

  submit(progress: Progress): void {
    this.run(this.api.submit(progress.id), 'Déclaration transmise pour validation.');
  }

  // Décisions --------------------------------------------------------------------------------

  openDecision(kind: Decision['kind'], progress: Progress): void {
    this.decisionComment.reset();
    this.decision.set({ kind, progress });
    this.clearMessages();
  }

  closeDecision(): void {
    this.decision.set(null);
  }

  confirmDecision(): void {
    const decision = this.decision();
    if (!decision) return;

    const comment = this.decisionComment.value.trim();
    if (decision.kind === 'reject' && comment.length < 5) {
      this.error.set('Expliquez le rejet en quelques mots (au moins cinq caractères).');
      return;
    }

    const call$ =
      decision.kind === 'validate'
        ? this.api.validate(decision.progress.id, comment)
        : this.api.reject(decision.progress.id, comment);

    this.run(
      call$,
      decision.kind === 'validate' ? 'Avancement validé.' : 'Déclaration renvoyée à son auteur.',
    );
    this.decision.set(null);
  }

  // Affichage --------------------------------------------------------------------------------

  /** Séparation des tâches : on ne valide pas sa propre déclaration. */
  isOwn(progress: Progress): boolean {
    return progress.reportedBy === this.context.user()?.id;
  }

  person(id: string | null): string {
    return id ? this.store.person(id) : '—';
  }

  width(rate: number | null | undefined): number {
    return rate == null ? 0 : Math.min(100, Math.max(0, rate));
  }

  format(value: number | null | undefined, digits = 2): string {
    if (value == null || !Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('fr', { maximumFractionDigits: digits }).format(value);
  }

  formTitle(mode: FormMode): string {
    if (mode.kind === 'edit') return 'Corriger la déclaration';
    if (mode.kind === 'corrective') return 'Version corrective';
    return 'Déclarer un avancement';
  }

  // Interne ----------------------------------------------------------------------------------

  private fetch(activityId: string): Observable<ActivityData | null> {
    this.loading.set(true);
    this.error.set('');

    const projectId = this.context.activeProject()?.id;
    const activity$ = projectId
      ? this.api.getSummary(projectId).pipe(
          map(
            (summary) => summary.activities.find((item) => item.activityId === activityId) ?? null,
          ),
          catchError(() => of(null)),
        )
      : of(null);

    return forkJoin({ activity: activity$, timeline: this.api.getTimeline(activityId) }).pipe(
      catchError((error: unknown) => {
        this.error.set(ApiError.from(error).message);
        return of(null);
      }),
    );
  }

  private fill(progress: Progress): void {
    this.form.reset({
      quantityCompleted: progress.quantityCompleted,
      unit: progress.unit ?? this.unit(),
      reportedAt: progress.reportedAt,
      comment: progress.comment ?? '',
    });
    this.evidence.set([...(progress.evidenceDocumentIds ?? [])]);
  }

  private run(call$: Observable<unknown>, message: string): void {
    this.busy.set(true);
    this.clearMessages();

    call$.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
        this.reload.update((value) => value + 1);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
        this.reload.update((value) => value + 1);
      },
    });
  }

  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }
}
