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
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import type { PortfolioRecord } from '../project.model';
import { ProjectStore } from '../project.store';
import { ActivityMilestonesComponent } from './activity-milestones.component';
import { ACTIVITY_STATUS_LABELS, type Activity, type ActivityInput } from './project-details.model';
import { ProjectDetailsService } from './project-details.service';

interface ActivityGroup {
  readonly id: string;
  readonly title: string;
  readonly activities: readonly Activity[];
}

/**
 * Onglet « Activités » : activités du projet, rattachées obligatoirement à une
 * sous-composante (règle du backend), avec leurs jalons.
 */
@Component({
  selector: 'binov-project-activities-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
    ActivityMilestonesComponent,
  ],
  templateUrl: './project-activities-tab.component.html',
  styleUrls: ['./project-tab.scss', './project-activities-tab.scss'],
})
export class ProjectActivitiesTabComponent {
  readonly project = input.required<PortfolioRecord>();

  readonly store = inject(ProjectStore);
  private readonly details = inject(ProjectDetailsService);

  readonly statusLabels = ACTIVITY_STATUS_LABELS;

  readonly activities = signal<readonly Activity[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly formOpen = signal(false);
  readonly editing = signal<Activity | null>(null);
  readonly expandedId = signal<string | null>(null);

  readonly canEdit = computed(() => this.store.admin.can('module.M01.update'));

  /** Sous-composantes proposées, libellées avec leur composante. */
  readonly subcomponents = computed(() => {
    const structure = this.project().structure;
    return structure
      .filter((node) => node.level === 'subcomponent')
      .map((node) => {
        const parent = structure.find((item) => item.id === node.parentId);
        return { id: node.id, title: `${parent?.code ?? ''} ${node.code} · ${node.title}`.trim() };
      });
  });

  readonly groups = computed<readonly ActivityGroup[]>(() =>
    this.subcomponents()
      .map((subcomponent) => ({
        id: subcomponent.id,
        title: subcomponent.title,
        activities: this.activities().filter((item) => item.subcomponentId === subcomponent.id),
      }))
      .filter((group) => group.activities.length),
  );

  readonly form = new FormGroup({
    subcomponentId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    code: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(50)] }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    description: new FormControl('', { nonNullable: true }),
    startDate: new FormControl('', { nonNullable: true }),
    endDate: new FormControl('', { nonNullable: true }),
    quantity: new FormControl<number | null>(null, [Validators.min(0)]),
    unit: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(50)] }),
    weight: new FormControl<number | null>(null, [Validators.min(0)]),
    responsibleId: new FormControl('', { nonNullable: true }),
    blocked: new FormControl(false, { nonNullable: true }),
    blockedReason: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const projectId = this.project().id;
      untracked(() => this.load(projectId));
    });
  }

  load(projectId = this.project().id): void {
    this.loading.set(true);
    this.error.set('');

    this.details.getActivities(projectId).subscribe({
      next: (activities) => {
        this.activities.set(activities);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  // Formulaire ---------------------------------------------------------------

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({ subcomponentId: this.subcomponents()[0]?.id ?? '' });
    this.form.controls.subcomponentId.enable();
    this.formOpen.set(true);
  }

  openEdit(activity: Activity): void {
    this.editing.set(activity);
    this.form.reset({
      subcomponentId: activity.subcomponentId,
      code: activity.code ?? '',
      name: activity.name,
      description: activity.description ?? '',
      startDate: activity.startDate ?? '',
      endDate: activity.endDate ?? '',
      quantity: activity.quantity,
      unit: activity.unit ?? '',
      weight: activity.weight,
      responsibleId: activity.responsibleId ?? '',
      blocked: activity.blocked,
      blockedReason: activity.blockedReason ?? '',
    });
    // Le rattachement n'est pas modifiable après création.
    this.form.controls.subcomponentId.disable();
    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editing.set(null);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    const input: ActivityInput = this.form.getRawValue();
    if (input.startDate && input.endDate && input.endDate < input.startDate) {
      this.error.set('La date de fin doit suivre la date de début.');
      return;
    }
    if (input.blocked && !input.blockedReason.trim()) {
      this.error.set('Indiquez la raison du blocage.');
      return;
    }

    const activity = this.editing();
    const request$ = activity
      ? this.details.updateActivity(activity.id, input)
      : this.details.createActivity(this.project().id, input);

    this.run(request$, () => this.cancelForm());
  }

  // Cycle de vie -------------------------------------------------------------

  complete(activity: Activity): void {
    const comment = globalThis.prompt(`Commentaire de clôture pour « ${activity.name} » :`);
    if (comment === null) return;
    this.run(this.details.completeActivity(activity.id, comment));
  }

  cancelActivity(activity: Activity): void {
    const reason = globalThis.prompt(`Motif d’annulation de « ${activity.name} » :`);
    if (!reason?.trim()) return;
    this.run(this.details.cancelActivity(activity.id, reason.trim()));
  }

  toggleMilestones(activity: Activity): void {
    this.expandedId.set(this.expandedId() === activity.id ? null : activity.id);
  }

  isOpen(activity: Activity): boolean {
    return activity.status !== 'ACHEVEE' && activity.status !== 'ANNULEE';
  }

  private run(
    request$: ReturnType<ProjectDetailsService['completeActivity']>,
    done?: () => void,
  ): void {
    this.saving.set(true);
    this.error.set('');

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        done?.();
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
