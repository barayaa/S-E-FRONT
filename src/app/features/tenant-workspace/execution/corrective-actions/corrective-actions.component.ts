import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { paginate } from '../../../../shared/table/paginate';
import { DateBoundsDirective } from '../../../../shared/directives/date-bounds.directive';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, of, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import {
  CORRECTIVE_PRIORITIES,
  CORRECTIVE_STATUSES,
  UPDATE_TYPES,
  isFinished,
  isLate,
  type CorrectiveAction,
  type CorrectiveDetail,
  type CorrectivePriority,
} from '../corrective-action.model';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import { CorrectiveActionService } from '../corrective-action.service';
import type { ActivityExecution } from '../execution-api.model';

type Filter = 'open' | 'late' | 'finished' | 'all';
type Step = 'progress' | 'assign' | 'verify' | 'close' | 'cancel';

const FILTERS: readonly { readonly code: Filter; readonly label: string }[] = [
  { code: 'open', label: 'À traiter' },
  { code: 'late', label: 'En retard' },
  { code: 'finished', label: 'Terminées' },
  { code: 'all', label: 'Toutes' },
];

/** Ordre de tri : les plus urgentes d'abord. */
const PRIORITY_RANK: Record<CorrectivePriority, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

/**
 * Actions correctives d'un projet ou d'une seule activité : liste, création
 * et fiche de suivi (avancement, affectation, vérification, clôture).
 */
@Component({
  selector: 'binov-corrective-actions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    DateBoundsDirective,
    DatePipe,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    EvidenceFieldComponent,
    EvidenceListComponent,
  ],
  templateUrl: './corrective-actions.component.html',
  styleUrl: './corrective-actions.scss',
})
export class CorrectiveActionsComponent {
  readonly actionPager = paginate(() => this.rows());
  readonly projectId = input.required<string>();
  /** Limite la liste à une activité ; la création y est alors rattachée d'office. */
  readonly activityId = input<string | null>(null);
  /** Activités proposées à la création quand on travaille au niveau du projet. */
  readonly activities = input<readonly ActivityExecution[]>([]);

  /** Prévient le parent qu'un compteur a pu changer (actions ouvertes par activité). */
  readonly changed = output<void>();

  private readonly api = inject(CorrectiveActionService);
  private readonly details = inject(ProjectDetailsService);
  private readonly session = inject(AuthSessionService);
  private readonly context = inject(TenantWorkspaceContext);

  readonly statuses = CORRECTIVE_STATUSES;
  readonly priorities = CORRECTIVE_PRIORITIES;
  readonly priorityCodes = Object.keys(CORRECTIVE_PRIORITIES) as CorrectivePriority[];
  readonly updateTypes = UPDATE_TYPES;
  readonly filters = FILTERS;
  readonly isLate = isLate;
  readonly isFinished = isFinished;

  readonly items = signal<readonly CorrectiveAction[]>([]);
  readonly team = signal<readonly ApiTeamMember[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly filter = signal<Filter>('open');
  readonly creating = signal(false);
  readonly detail = signal<CorrectiveDetail | null>(null);
  readonly step = signal<Step | null>(null);

  // Droits : le serveur reste seul juge, on n'affiche que ce qui a une chance d'aboutir.
  readonly canCreate = computed(() => this.session.has('corrective_action:create'));
  readonly canAssign = computed(() => this.session.has('corrective_action:assign'));
  readonly canVerify = computed(() => this.session.has('corrective_action:verify'));
  readonly canClose = computed(() => this.session.has('corrective_action:close'));

  readonly createForm = new FormGroup({
    activityId: new FormControl('', { nonNullable: true }),
    reason: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)],
    }),
    cause: new FormControl('', { nonNullable: true, validators: Validators.maxLength(5000) }),
    actionDescription: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(5000)],
    }),
    ownerId: new FormControl('', { nonNullable: true }),
    dueDate: new FormControl('', { nonNullable: true }),
    priority: new FormControl<CorrectivePriority>('MEDIUM', { nonNullable: true }),
  });

  /** Preuves jointes au formulaire en cours (création, point d'avancement ou clôture). */
  readonly evidence = signal<string[]>([]);

  readonly stepForm = new FormGroup({
    percent: new FormControl(0, { nonNullable: true }),
    comment: new FormControl('', { nonNullable: true }),
    ownerId: new FormControl('', { nonNullable: true }),
  });

  // Lecture -------------------------------------------------------------------------------

  readonly counts = computed(() => {
    const items = this.items();
    return {
      open: items.filter((item) => !isFinished(item)).length,
      late: items.filter((item) => isLate(item)).length,
      finished: items.filter(isFinished).length,
      all: items.length,
    } satisfies Record<Filter, number>;
  });

  readonly rows = computed(() =>
    this.items()
      .filter((item) => matches(item, this.filter()))
      .sort(
        (a, b) =>
          Number(isFinished(a)) - Number(isFinished(b)) ||
          Number(isLate(b)) - Number(isLate(a)) ||
          PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
          (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
      ),
  );

  constructor() {
    effect(() => {
      const projectId = this.projectId();
      const activityId = this.activityId();
      untracked(() => {
        this.load(projectId, activityId);
        this.loadTeam(projectId);
      });
    });
  }

  // Création ------------------------------------------------------------------------------

  openCreate(): void {
    this.createForm.reset({ activityId: this.activityId() ?? '', priority: 'MEDIUM' });
    this.evidence.set([]);
    this.creating.set(true);
    this.clearMessages();
  }

  closeCreate(): void {
    this.creating.set(false);
  }

  create(): void {
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid) {
      this.error.set('Indiquez le problème constaté et l’action prévue.');
      return;
    }

    const raw = this.createForm.getRawValue();
    const input = {
      ...raw,
      projectId: this.projectId(),
      activityId: raw.activityId || null,
      ownerId: raw.ownerId || null,
      dueDate: raw.dueDate || null,
      evidenceDocumentIds: this.evidence(),
    };

    this.run(this.api.create(input), 'Action corrective ouverte.', () => this.creating.set(false));
  }

  // Fiche de suivi ------------------------------------------------------------------------

  open(action: CorrectiveAction): void {
    this.step.set(null);
    this.clearMessages();
    this.detail.set({ action, updates: [] });
    this.refreshDetail(action.id);
  }

  closeDetail(): void {
    this.detail.set(null);
    this.step.set(null);
  }

  startStep(step: Step): void {
    const action = this.detail()?.action;
    this.stepForm.reset({
      percent: action?.progressPercent ?? 0,
      comment: '',
      ownerId: action?.ownerId ?? '',
    });
    this.evidence.set([]);
    this.step.set(step);
    this.error.set('');
  }

  confirmStep(): void {
    const action = this.detail()?.action;
    const step = this.step();
    if (!action || !step) return;

    const { percent, comment, ownerId } = this.stepForm.getRawValue();
    const request = this.request(step, action, percent, comment, ownerId);
    if (!request) return;

    this.run(request.call$, request.message, () => {
      this.step.set(null);
      this.refreshDetail(action.id);
    });
  }

  // Affichage -----------------------------------------------------------------------------

  person(id: string | null): string {
    if (!id) return 'Non affectée';
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}`.trim() : 'Membre du projet';
  }

  activityName(id: string | null): string {
    if (!id) return '';
    return this.activities().find((item) => item.activityId === id)?.name ?? '';
  }

  /** Celui qui pilote l'action, son créateur ou un gestionnaire peut faire un point. */
  canReport(action: CorrectiveAction): boolean {
    if (!this.session.has('corrective_action:update_progress')) return false;
    const me = this.context.user()?.id;
    const manager =
      this.session.has('corrective_action:update') || this.session.has('corrective_action:close');
    return manager || action.ownerId === me || action.createdBy === me;
  }

  stepTitle(step: Step): string {
    const titles: Record<Step, string> = {
      progress: 'Faire un point d’avancement',
      assign: 'Confier l’action',
      verify: 'Vérifier l’efficacité',
      close: 'Clôturer l’action',
      cancel: 'Annuler l’action',
    };
    return titles[step];
  }

  // Interne --------------------------------------------------------------------------------

  private request(
    step: Step,
    action: CorrectiveAction,
    percent: number,
    comment: string,
    ownerId: string,
  ): { call$: Observable<unknown>; message: string } | null {
    if (step === 'progress') {
      const value = Math.min(100, Math.max(0, Number(percent) || 0));
      const status = action.status === 'OPEN' && value > 0 ? 'IN_PROGRESS' : null;
      return {
        call$: this.api.updateProgress(action.id, value, comment, status, this.evidence()),
        message: 'Point d’avancement enregistré.',
      };
    }

    if (step === 'assign') {
      if (!ownerId) {
        this.error.set('Choisissez un membre de l’équipe.');
        return null;
      }
      return { call$: this.api.assign(action.id, ownerId), message: 'Action confiée.' };
    }

    if (step === 'verify') {
      return { call$: this.api.verify(action.id, comment), message: 'Vérification enregistrée.' };
    }

    if (step === 'close') {
      return {
        call$: this.api.close(action.id, comment, this.evidence()),
        message: 'Action clôturée.',
      };
    }

    if (comment.trim().length < 5) {
      this.error.set('Expliquez pourquoi l’action est annulée (au moins cinq caractères).');
      return null;
    }
    return { call$: this.api.cancel(action.id, comment), message: 'Action annulée.' };
  }

  private load(projectId: string, activityId: string | null): void {
    this.loading.set(true);
    this.error.set('');

    this.api.list(projectId, activityId ?? undefined).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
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
      .subscribe((team) => this.team.set(team.filter((member) => member.active)));
  }

  private refreshDetail(id: string): void {
    this.api.get(id).subscribe({
      next: (detail) => this.detail.set(detail),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  private run(call$: Observable<unknown>, message: string, done: () => void): void {
    this.busy.set(true);
    this.clearMessages();

    call$.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
        done();
        this.load(this.projectId(), this.activityId());
        this.changed.emit();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }
}

function matches(item: CorrectiveAction, filter: Filter): boolean {
  if (filter === 'open') return !isFinished(item);
  if (filter === 'late') return isLate(item);
  if (filter === 'finished') return isFinished(item);
  return true;
}
