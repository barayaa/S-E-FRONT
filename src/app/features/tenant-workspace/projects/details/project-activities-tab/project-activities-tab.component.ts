import { DateBoundsDirective } from '../../../../../shared/directives/date-bounds.directive';
import { paginate } from '../../../../../shared/table/paginate';
import { PageSizeComponent } from '../../../../../shared/table/page-size/page-size.component';
import { TablePagerComponent } from '../../../../../shared/table/table-pager/table-pager.component';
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
import { DecimalPipe } from '@angular/common';
import { ApiError } from '../../../../../core/models/api-response';
import { DisplayDatePipe } from '../../../../../shared/pipes/display-date.pipe';
import type { PortfolioRecord } from '../../project.model';
import { ProjectStore } from '../../project.store';
import { ActivityMilestonesComponent } from '../activity-milestones/activity-milestones.component';
import {
  ACTIVITY_STATUS_LABELS,
  type Activity,
  type ActivityInput,
} from '../project-details.model';
import { ProjectDetailsService } from '../project-details.service';

/** Ligne du tableau : l'activité et la sous-composante qui la porte. */
interface ActivityRow {
  readonly groupId: string;
  readonly groupTitle: string;
  readonly activity: Activity;
}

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
    DateBoundsDirective,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DecimalPipe,
    DisplayDatePipe,
    ActivityMilestonesComponent,
    PageSizeComponent,
    TablePagerComponent,
  ],
  templateUrl: './project-activities-tab.component.html',
  styleUrls: ['../project-tab.scss', './project-activities-tab.scss'],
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
        return {
          id: node.id,
          title: `${parent?.code ?? ''} ${node.code} · ${node.title}`.trim(),
          budget: node.budget ?? 0,
        };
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

  /** Activités à plat, dans l'ordre de la structure, pour le tableau paginé. */
  readonly rows = computed<readonly ActivityRow[]>(() =>
    this.groups().flatMap((group) =>
      group.activities.map((activity) => ({
        groupId: group.id,
        groupTitle: group.title,
        activity,
      })),
    ),
  );

  readonly pager = paginate(() => this.rows());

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
    plannedBudget: new FormControl<number | null>(null, [Validators.min(0)]),
  });

  /** Sous-composante choisie dans le formulaire, suivie pour le budget disponible. */
  private readonly selectedSubcomponentId = signal('');

  /**
   * Budget de la sous-composante encore libre pour l'activité saisie : budget alloué
   * moins les budgets des autres activités. Null si la sous-composante n'a pas de budget.
   */
  readonly availableBudget = computed(() => {
    const subcomponentId = this.selectedSubcomponentId();
    const node = this.project().structure.find((item) => item.id === subcomponentId);
    if (!node?.budget) return null;

    const editingId = this.editing()?.id;
    const allocated = this.activities()
      .filter((item) => item.subcomponentId === subcomponentId && item.id !== editingId)
      .reduce((sum, item) => sum + (item.plannedBudgetAmount ?? 0), 0);

    return node.budget - allocated;
  });

  /** Enveloppe de la sous-composante choisie, et part de l'activité en cours de saisie. */
  readonly plannedValue = signal<number | null>(null);

  readonly envelope = computed(() => {
    const structure = this.project().structure;
    const node = structure.find((item) => item.id === this.selectedSubcomponentId());
    if (!node?.budget) return null;
    const editingId = this.editing()?.id;
    const used = this.activities()
      .filter((item) => item.subcomponentId === node.id && item.id !== editingId)
      .reduce((sum, item) => sum + (item.plannedBudgetAmount ?? 0), 0);
    const mine = Math.max(0, this.plannedValue() ?? 0);
    const parent = structure.find((item) => item.id === node.parentId);
    const pct = (value: number) => Math.max(0, Math.min(100, (value / node.budget) * 100));
    return {
      code: node.code,
      title: node.title,
      budget: node.budget,
      used,
      available: node.budget - used,
      usedPct: pct(used),
      thisPct: Math.max(0, Math.min(100 - pct(used), pct(mine))),
      overBy: Math.max(0, used + mine - node.budget),
      component: parent?.budget ? { code: parent.code, budget: parent.budget } : null,
    };
  });

  constructor() {
    effect(() => {
      const projectId = this.project().id;
      untracked(() => this.load(projectId));
    });

    this.form.controls.plannedBudget.valueChanges.subscribe((value) =>
      this.plannedValue.set(value),
    );
    this.form.controls.subcomponentId.valueChanges.subscribe((id) =>
      this.selectedSubcomponentId.set(id),
    );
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
    const subcomponentId = this.subcomponents()[0]?.id ?? '';
    this.form.reset({ subcomponentId });
    this.selectedSubcomponentId.set(subcomponentId);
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
      plannedBudget: activity.plannedBudgetAmount,
    });
    this.selectedSubcomponentId.set(activity.subcomponentId);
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

    const input: ActivityInput = { ...this.form.getRawValue(), currency: this.project().currency };
    if (input.startDate && input.endDate && input.endDate < input.startDate) {
      this.error.set('La date de fin doit suivre la date de début.');
      return;
    }
    if (input.blocked && !input.blockedReason.trim()) {
      this.error.set('Indiquez la raison du blocage.');
      return;
    }

    // Même contrôle que le serveur (BUDGET_OVERFLOW), annoncé avant l'envoi.
    const available = this.availableBudget();
    if (available !== null && (input.plannedBudget ?? 0) > available + 0.005) {
      this.error.set('Le budget dépasse ce qui reste disponible sur la sous-composante.');
      return;
    }

    const activity = this.editing();
    const request$ = activity
      ? this.details.updateActivity(activity.id, input)
      : this.details.createActivity(this.project().id, input);

    this.run(request$, () => this.cancelForm());
  }

  // Cycle de vie -------------------------------------------------------------

  /**
   * Le serveur refuse la clôture tant que la quantité validée en M5 n'atteint pas la
   * quantité prévue (B13) : le bouton l'annonce au lieu d'échouer.
   */
  missingQuantity(activity: Activity): number {
    if (!activity.quantity) return 0;
    return Math.max(activity.quantity - (activity.validatedQuantity ?? 0), 0);
  }

  complete(activity: Activity): void {
    if (this.missingQuantity(activity) > 0) return;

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

  /** Vrai pour la première ligne d'une sous-composante sur la page affichée. */
  startsGroup(index: number): boolean {
    const rows = this.pager.items();
    return index === 0 || rows[index - 1]?.groupId !== rows[index]?.groupId;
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
