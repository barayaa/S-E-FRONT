import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../../core/models/api-response';
import { AuthSessionService } from '../../../../../core/services/auth-session.service';
import { DisplayDatePipe } from '../../../../../shared/pipes/display-date.pipe';
import { HISTORY_ACTIONS, type ApiHistoryEvent } from '../../details/project-details.model';
import { ProjectDetailsService } from '../../details/project-details.service';
import type { PortfolioRecord } from '../../project.model';
import { ProjectStore } from '../../project.store';
import {
  LIFECYCLE_ACTIONS,
  LIFECYCLE_STEPS,
  STATUS_GUIDANCE,
  submissionChecks,
  type LifecycleAction,
} from './project-lifecycle.model';

/**
 * Cycle de vie d'un projet : où il en est, ce qui est attendu, et les actions permises.
 * Les droits affichés reprennent les permissions du serveur, qui reste seul juge.
 */
@Component({
  selector: 'binov-project-lifecycle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzButtonModule, NzInputModule, DisplayDatePipe],
  templateUrl: './project-lifecycle.component.html',
  styleUrl: './project-lifecycle.scss',
})
export class ProjectLifecycleComponent {
  readonly project = input.required<PortfolioRecord>();

  readonly store = inject(ProjectStore);
  private readonly session = inject(AuthSessionService);
  private readonly details = inject(ProjectDetailsService);

  readonly steps = LIFECYCLE_STEPS;
  readonly historyLabels = HISTORY_ACTIONS;

  readonly pending = signal<LifecycleAction | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly lastChange = signal<ApiHistoryEvent | null>(null);

  readonly reason = new FormControl('', { nonNullable: true });

  // Lecture -------------------------------------------------------------------------

  readonly status = computed(() => this.project().status);
  readonly suspended = computed(() => this.status() === 'on_hold');
  readonly guidance = computed(() => STATUS_GUIDANCE[this.status()]);

  /** Position dans le parcours ; un projet suspendu reste à l'étape « En cours ». */
  readonly currentIndex = computed(() => {
    const status = this.suspended() ? 'active' : this.status();
    return this.steps.findIndex((step) => step.status === status);
  });

  readonly actions = computed(() =>
    LIFECYCLE_ACTIONS.filter(
      (action) => action.from.includes(this.status()) && this.session.has(action.permission),
    ),
  );

  readonly checks = computed(() =>
    this.status() === 'draft' ? submissionChecks(this.project()) : [],
  );

  readonly ready = computed(() => this.checks().every((check) => check.ok));

  constructor() {
    // Le dernier changement d'état est relu à chaque nouveau statut.
    effect(() => {
      const projectId = this.project().id;
      this.status();
      untracked(() => this.loadLastChange(projectId));
    });
  }

  // Actions ----------------------------------------------------------------------------

  open(action: LifecycleAction): void {
    this.error.set('');
    this.reason.reset();
    this.pending.set(action);
  }

  cancel(): void {
    this.pending.set(null);
  }

  blocked(action: LifecycleAction): boolean {
    return action.code === 'submit' && !this.ready();
  }

  confirm(): void {
    const action = this.pending();
    if (!action) return;

    const reason = this.reason.value.trim();
    if (action.reason === 'required' && reason.length < 5) {
      this.error.set('Précisez un motif d’au moins cinq caractères.');
      return;
    }

    this.busy.set(true);
    this.store.transition(this.project(), action.to, reason).subscribe({
      next: () => {
        this.busy.set(false);
        this.pending.set(null);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  eventLabel(event: ApiHistoryEvent): string {
    return this.historyLabels[event.action] ?? 'Changement d’état';
  }

  private loadLastChange(projectId: string): void {
    this.details.getHistory(projectId).subscribe({
      next: (events) => this.lastChange.set(events.find((event) => !!event.statusTo) ?? null),
      error: () => this.lastChange.set(null),
    });
  }
}
