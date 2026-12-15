import { DateBoundsDirective } from '../../../../../shared/directives/date-bounds.directive';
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
import { ApiError } from '../../../../../core/models/api-response';
import { DisplayDatePipe } from '../../../../../shared/pipes/display-date.pipe';
import type { PortfolioRecord } from '../../project.model';
import { ProjectStore } from '../../project.store';
import type { CalendarItem } from '../project-details.model';
import { ProjectDetailsService } from '../project-details.service';

/**
 * Onglet « Échéances » : calendrier du projet (périodes et jalons).
 * Le backend remplace le calendrier en bloc ; chaque ajout ou retrait est enregistré aussitôt.
 */
@Component({
  selector: 'binov-project-calendar-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DateBoundsDirective,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
  ],
  templateUrl: './project-calendar-tab.component.html',
  styleUrl: '../project-tab.scss',
})
export class ProjectCalendarTabComponent {
  readonly project = input.required<PortfolioRecord>();

  readonly store = inject(ProjectStore);
  private readonly details = inject(ProjectDetailsService);

  readonly items = signal<readonly CalendarItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly canEdit = computed(() => this.store.admin.can('module.M01.update'));

  readonly form = new FormGroup({
    label: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    endDate: new FormControl('', { nonNullable: true }),
    milestone: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const projectId = this.project().id;
      untracked(() => this.load(projectId));
    });
  }

  private load(projectId: string): void {
    this.loading.set(true);
    this.error.set('');

    this.details.getCalendar(projectId).subscribe({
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

  add(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { label, startDate, endDate, milestone } = this.form.getRawValue();
    if (!this.withinProject(startDate) || (endDate && !this.withinProject(endDate))) {
      this.error.set('Les dates doivent être comprises dans la période du projet.');
      return;
    }
    if (endDate && endDate < startDate) {
      this.error.set('La date de fin doit suivre la date de début.');
      return;
    }

    const item: CalendarItem = {
      label,
      description: '',
      startDate,
      endDate: milestone ? startDate : endDate || startDate,
      milestone,
      sortOrder: this.items().length,
    };
    this.save([...this.items(), item], () => this.form.reset({ milestone: true }));
  }

  remove(item: CalendarItem): void {
    if (!globalThis.confirm(`Retirer « ${item.label} » du calendrier ?`)) return;
    this.save(this.items().filter((current) => current !== item));
  }

  private save(items: readonly CalendarItem[], done?: () => void): void {
    const sorted = [...items].sort((a, b) => a.startDate.localeCompare(b.startDate));

    this.saving.set(true);
    this.error.set('');
    this.details.replaceCalendar(this.project().id, sorted).subscribe({
      next: (saved) => {
        this.items.set(saved);
        this.saving.set(false);
        done?.();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private withinProject(date: string): boolean {
    const { startDate, endDate } = this.project();
    return (!startDate || date >= startDate) && (!endDate || date <= endDate);
  }
}
