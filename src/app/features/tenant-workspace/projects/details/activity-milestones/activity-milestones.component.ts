import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../../core/models/api-response';
import { DisplayDatePipe } from '../../../../../shared/pipes/display-date.pipe';
import { ProjectStore } from '../../project.store';
import type { Milestone } from '../project-details.model';
import { ProjectDetailsService } from '../project-details.service';

/** Jalons et livrables d'une activité. */
@Component({
  selector: 'binov-activity-milestones',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzButtonModule, NzInputModule, DisplayDatePipe],
  template: `
    @if (error()) {
      <p class="feedback error" role="alert">{{ error() }}</p>
    }

    <ol class="timeline">
      @for (milestone of milestones(); track milestone.id) {
        <li class="milestone">
          <span>
            {{ milestone.plannedDate | displayDate: store.context.dateFormat() }}
            · {{ milestone.completedAt ? 'Atteint' : 'À venir' }}
          </span>
          <h3>{{ milestone.title }}</h3>
          @if (milestone.deliverable) {
            <p>Livrable : {{ milestone.deliverable }}</p>
          }
          @if (canEdit() && !milestone.completedAt) {
            <div class="row-actions">
              <button nz-button nzType="link" type="button" (click)="complete(milestone)">
                Marquer atteint
              </button>
              <button nz-button nzType="link" nzDanger type="button" (click)="remove(milestone)">
                Supprimer
              </button>
            </div>
          }
        </li>
      } @empty {
        <li>Aucun jalon pour cette activité.</li>
      }
    </ol>

    @if (canEdit()) {
      <form class="inline-form" [formGroup]="form" (ngSubmit)="add()">
        <label>
          Jalon
          <input nz-input formControlName="title" placeholder="Ex. rapport de formation" />
        </label>
        <label>
          Date prévue
          <input nz-input type="date" formControlName="plannedDate" />
        </label>
        <label>
          Livrable attendu
          <input nz-input formControlName="deliverable" />
        </label>
        <button nz-button type="submit" [nzLoading]="saving()">Ajouter le jalon</button>
      </form>
    }
  `,
  styleUrl: '../project-tab.scss',
})
export class ActivityMilestonesComponent {
  readonly activityId = input.required<string>();
  readonly canEdit = input(false);

  readonly store = inject(ProjectStore);
  private readonly details = inject(ProjectDetailsService);

  readonly milestones = signal<readonly Milestone[]>([]);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    plannedDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    deliverable: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const activityId = this.activityId();
      untracked(() => this.load(activityId));
    });
  }

  private load(activityId = this.activityId()): void {
    this.details.getMilestones(activityId).subscribe({
      next: (milestones) => this.milestones.set(milestones.filter((item) => item.active)),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  add(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.details.createMilestone(this.activityId(), this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset();
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  complete(milestone: Milestone): void {
    const comment =
      globalThis.prompt(`Commentaire sur « ${milestone.title} » (facultatif) :`) ?? null;
    if (comment === null) return;

    this.details.completeMilestone(this.activityId(), milestone.id, comment).subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  remove(milestone: Milestone): void {
    if (!globalThis.confirm(`Supprimer le jalon « ${milestone.title} » ?`)) return;

    this.details.deleteMilestone(this.activityId(), milestone.id).subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }
}
