import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { ApiError } from '../../../../../core/models/api-response';
import { DisplayDatePipe } from '../../../../../shared/pipes/display-date.pipe';
import { ProjectStore } from '../../project.store';
import { HISTORY_ACTIONS, type ApiHistoryEvent } from '../project-details.model';
import { ProjectDetailsService } from '../project-details.service';

/** Onglet « Historique » : journal des actions enregistré par le backend. */
@Component({
  selector: 'binov-project-history-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DisplayDatePipe],
  template: `
    <section class="detail-section">
      <div class="section-head">
        <div>
          <h2>Historique du dossier</h2>
          <p>Chaque action est enregistrée par le serveur, avec son auteur et sa date.</p>
        </div>
      </div>

      @if (error()) {
        <p class="feedback error" role="alert">{{ error() }}</p>
      }

      @if (loading()) {
        <p class="empty">Chargement de l’historique…</p>
      } @else {
        <ol class="timeline">
          @for (event of events(); track event.id) {
            <li>
              <span>
                {{
                  event.occurredAt
                    | displayDate: store.context.dateFormat() + ' HH:mm' : store.context.timezone()
                }}
                · {{ store.person(event.actorId ?? '') }}
              </span>
              <h3>{{ label(event) }}</h3>
              @if (event.comment) {
                <p>{{ event.comment }}</p>
              }
            </li>
          } @empty {
            <li>Aucune action enregistrée.</li>
          }
        </ol>
      }
    </section>
  `,
  styleUrl: '../project-tab.scss',
})
export class ProjectHistoryTabComponent {
  readonly projectId = input.required<string>();

  readonly store = inject(ProjectStore);
  private readonly details = inject(ProjectDetailsService);

  readonly events = signal<readonly ApiHistoryEvent[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor() {
    effect(() => {
      const projectId = this.projectId();
      untracked(() => this.load(projectId));
    });
  }

  private load(projectId: string): void {
    this.loading.set(true);
    this.error.set('');

    this.details.getHistory(projectId).subscribe({
      next: (events) => {
        this.events.set(events);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  label(event: ApiHistoryEvent): string {
    return HISTORY_ACTIONS[event.action] ?? event.action;
  }
}
