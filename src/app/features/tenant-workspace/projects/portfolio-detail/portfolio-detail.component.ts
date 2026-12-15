import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { ApiError } from '../../../../core/models/api-response';
import { ProjectStore } from '../project.store';
import { structureAllocated, type StructureNode } from '../project-structure';
import { ProjectStructureViewComponent } from '../project-structure-view/project-structure-view.component';
import { ProjectActivitiesTabComponent } from '../details/project-activities-tab/project-activities-tab.component';
import { ProjectBudgetTabComponent } from '../details/project-budget-tab/project-budget-tab.component';
import { ProjectCalendarTabComponent } from '../details/project-calendar-tab/project-calendar-tab.component';
import { ProjectHistoryTabComponent } from '../details/project-history-tab/project-history-tab.component';
import { ProjectTeamTabComponent } from '../details/project-team-tab/project-team-tab.component';
import { ProjectLifecycleComponent } from '../lifecycle/project-lifecycle/project-lifecycle.component';
import { PROJECT_STATUSES, type ProjectStatus } from '../project.model';
@Component({
  selector: 'binov-portfolio-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    CurrencyPipe,
    NzButtonModule,
    StatusBadgeComponent,
    DisplayDatePipe,
    ProjectStructureViewComponent,
    ProjectActivitiesTabComponent,
    ProjectBudgetTabComponent,
    ProjectCalendarTabComponent,
    ProjectHistoryTabComponent,
    ProjectTeamTabComponent,
    ProjectLifecycleComponent,
  ],
  templateUrl: './portfolio-detail.component.html',
  styleUrl: './portfolio-detail.scss',
})
export class PortfolioDetailComponent {
  readonly store = inject(ProjectStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly data = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly item = computed(() =>
    this.store
      .records()
      .find((item) => item.id === this.params().get('id') && item.kind === this.data()['kind']),
  );
  readonly tab = signal('overview');
  private readonly allTabs = [
    { code: 'overview', name: 'Vue d’ensemble' },
    { code: 'structure', name: 'Structure' },
    { code: 'activities', name: 'Activités' },
    { code: 'budget', name: 'Budget' },
    { code: 'planning', name: 'Échéances' },
    { code: 'team', name: 'Équipe et partenaires' },
    { code: 'history', name: 'Historique' },
  ];
  readonly tabs = computed(() =>
    this.allTabs.filter((tab) => {
      if (tab.code === 'structure' || tab.code === 'activities')
        return this.item()?.kind === 'project';
      if (tab.code === 'budget') return this.store.admin.can('budget.read');
      return true;
    }),
  );
  readonly withExecution = computed(
    () =>
      this.store.admin.can('module.M05.read') &&
      !!this.item() &&
      this.store.context.activeProject()?.id === this.item()?.id,
  );
  readonly structureCounts = computed(() => {
    const list = this.item()?.structure ?? [];
    return {
      axes: list.filter((node) => node.level === 'axis').length,
      components: list.filter((node) => node.level === 'component').length,
      subcomponents: list.filter((node) => node.level === 'subcomponent').length,
    };
  });
  readonly states = PROJECT_STATUSES;

  /** Temps écoulé sur la période du projet et jours restants avant l'échéance. */
  readonly timeline = computed(() => {
    const item = this.item();
    if (!item) return null;

    const start = Date.parse(item.startDate);
    const end = Date.parse(item.endDate);
    const span = end - start;
    const elapsed = span > 0 ? ((Date.now() - start) / span) * 100 : 0;

    return {
      elapsed: Math.round(Math.min(100, Math.max(0, elapsed))),
      daysLeft: Math.ceil((end - Date.now()) / 86_400_000),
    };
  });
  readonly error = signal('');
  readonly success = signal('');
  readonly deleting = signal(false);

  /** Même règle que le serveur : en préparation et jamais soumis. */
  readonly canDelete = computed(() => {
    const item = this.item();
    return (
      !!item &&
      item.status === 'draft' &&
      !item.submittedAt &&
      this.store.admin.can('module.M01.delete')
    );
  });

  readonly connectedModules = computed(() =>
    this.store.context
      .accessibleModules()
      .filter((module) => ['M02', 'M03', 'M05'].includes(module.code)),
  );
  constructor() {
    effect(() => {
      this.params();
      this.store.context.organization()?.id;
      this.error.set('');
      this.success.set('');
    });
  }
  async openModule(code: string): Promise<void> {
    const item = this.item();
    if (item?.kind !== 'project' || !this.store.context.selectProject(item.id)) return;
    await this.router.navigate(['/tenant-workspace/modules', code]);
  }
  selectProject(): void {
    const item = this.item();
    if (item && this.store.context.selectProject(item.id))
      this.success.set('Ce projet est maintenant votre contexte de travail.');
  }
  remove(): void {
    const item = this.item();
    if (!item || this.deleting()) return;

    const noun = item.kind === 'program' ? 'le programme' : 'le projet';
    const confirmed = globalThis.confirm(
      `Supprimer ${noun} « ${item.name} » ? Il disparaîtra du portefeuille.`,
    );
    if (!confirmed) return;

    this.deleting.set(true);
    this.error.set('');
    this.store.remove(item).subscribe({
      next: () => {
        this.deleting.set(false);
        if (this.store.context.activeProject()?.id === item.id) {
          this.store.context.selectProject('');
        }
        void this.router.navigate(['/tenant-workspace/modules/M01']);
      },
      error: (error: unknown) => {
        this.deleting.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  structureAllocatedTotal(list: readonly StructureNode[]): number {
    return structureAllocated(list, '');
  }
  tone(status: ProjectStatus): 'success' | 'warning' | 'info' | 'neutral' {
    if (status === 'active') return 'success';
    if (status === 'submitted' || status === 'on_hold') return 'warning';
    if (status === 'approved') return 'info';
    return 'neutral';
  }

  /** Les changements d'état se confirment dans une fenêtre : rien n'est laissé en suspens. */
  hasUnsavedChanges(): boolean {
    return false;
  }
}
