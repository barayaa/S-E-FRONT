import { paginate } from '../../../../shared/table/paginate';
import { SortOrderComponent } from '../../../../shared/table/sort-order/sort-order.component';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { ProjectStore } from '../../projects/project.store';
import {
  ACTIVITY_STATUSES,
  type ActivityExecution,
  type ExecutionSummary,
  type PendingProgress,
} from '../execution-api.model';
import { ComponentProgressComponent } from '../component-progress/component-progress.component';
import { CorrectiveActionsComponent } from '../corrective-actions/corrective-actions.component';
import { ExecutionApiService } from '../execution-api.service';
import { FieldMissionsComponent } from '../field-missions/field-missions.component';

type Filter = 'all' | 'running' | 'late' | 'blocked' | 'done';
type View = 'activities' | 'components' | 'pending' | 'corrective' | 'missions';

const FILTERS: readonly { readonly code: Filter; readonly label: string }[] = [
  { code: 'all', label: 'Toutes' },
  { code: 'running', label: 'En cours' },
  { code: 'late', label: 'En retard' },
  { code: 'blocked', label: 'Bloquées' },
  { code: 'done', label: 'Terminées' },
];

/** Suivi de l'exécution d'un projet : avancement validé des activités et décisions en attente. */
@Component({
  selector: 'binov-execution-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ComponentProgressComponent,
    SortOrderComponent,
    TablePagerComponent,
    PageSizeComponent,
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    IconComponent,
    PageHeaderComponent,
    CorrectiveActionsComponent,
    FieldMissionsComponent,
  ],
  templateUrl: './execution-page.component.html',
  styleUrl: './execution-page.scss',
})
export class ExecutionPageComponent {
  readonly rowPager = paginate(() => this.rows());
  readonly context = inject(TenantWorkspaceContext);
  readonly store = inject(ProjectStore);
  private readonly api = inject(ExecutionApiService);
  private readonly session = inject(AuthSessionService);

  readonly filters = FILTERS;
  readonly statuses = ACTIVITY_STATUSES;

  readonly summary = signal<ExecutionSummary | null>(null);
  readonly pending = signal<readonly PendingProgress[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly view = signal<View>('activities');
  readonly filter = signal<Filter>('all');
  /** Composante choisie dans l'onglet Composantes ; null = toutes. */
  readonly componentFilter = signal<string | null>(null);
  /** Ordre inversé par le bouton ⇅ (par défaut : les plus en retard d'abord). */
  readonly reversed = signal(false);
  readonly search = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly reload = signal(0);

  readonly project = computed(() => this.context.activeProject());
  readonly canValidate = computed(() => this.session.has('progress:validate'));
  readonly canReadMissions = computed(() => this.session.has('field_mission:read'));

  // Lecture -------------------------------------------------------------------------

  readonly activities = computed(() => this.summary()?.activities ?? []);

  /** Composante filtrée, pour la pastille « C2 · Élevage ✕ » de la liste des activités. */
  readonly filteredComponent = computed(
    () => this.summary()?.components.find((c) => c.componentId === this.componentFilter()) ?? null,
  );

  /** Code de la composante d'une activité, affiché en étiquette dans la liste. */
  componentCode(id: string | null): string | null {
    return this.summary()?.components.find((c) => c.componentId === id)?.code ?? null;
  }

  /** Depuis l'onglet Composantes : liste des activités filtrée sur la composante choisie. */
  showComponent(id: string): void {
    this.componentFilter.set(id);
    this.filter.set('all');
    this.view.set('activities');
  }

  /** Activités de la composante filtrée (toutes si aucun filtre) : base des compteurs et du tableau. */
  private readonly scoped = computed(() => {
    const id = this.componentFilter();
    return id ? this.activities().filter((item) => item.componentId === id) : this.activities();
  });

  readonly counts = computed(() => {
    const activities = this.scoped();
    return {
      all: activities.length,
      running: activities.filter((item) => item.status === 'EN_COURS').length,
      late: activities.filter((item) => item.overdue).length,
      blocked: activities.filter((item) => item.blocked).length,
      done: activities.filter((item) => item.status === 'ACHEVEE').length,
    } satisfies Record<Filter, number>;
  });

  readonly rows = computed(() => {
    const term = normalize(this.term());

    const list = this.scoped()
      .filter((item) => matches(item, this.filter()))
      .filter((item) => normalize(item.name).includes(term))
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || b.daysLate - a.daysLate);
    return this.reversed() ? list.reverse() : list;
  });

  /** Actions correctives ouvertes, d'après le résumé serveur (somme par activité). */
  readonly openCorrective = computed(() =>
    this.activities().reduce((sum, item) => sum + item.openCorrectiveActions, 0),
  );

  readonly rate = computed(() => this.summary()?.projectExecutionRate ?? null);

  constructor() {
    const request = computed(() => ({
      projectId: this.project()?.id ?? null,
      tick: this.reload(),
    }));

    toObservable(request)
      .pipe(
        tap(() => {
          this.error.set('');
          this.pending.set(null);
        }),
        switchMap(({ projectId }) => {
          if (!projectId) return of(null);

          this.loading.set(true);
          return this.api.getSummary(projectId).pipe(
            catchError((error: unknown) => {
              this.error.set(ApiError.from(error).message);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((summary) => {
        this.summary.set(summary);
        // Le filtre ne survit pas à un changement de projet (composante inconnue).
        if (!summary?.components.some((c) => c.componentId === this.componentFilter())) {
          this.componentFilter.set(null);
        }
        this.loading.set(false);
        if (this.view() === 'pending') this.loadPending();
      });
  }

  // Actions -------------------------------------------------------------------------

  refresh(): void {
    this.reload.update((value) => value + 1);
  }

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.project()?.id ?? '';
    }
  }

  showPending(): void {
    this.view.set('pending');
    if (this.pending() === null) this.loadPending();
  }

  // Affichage ------------------------------------------------------------------------

  width(rate: number | null): number {
    return rate === null ? 0 : Math.min(100, Math.max(0, rate));
  }

  format(value: number | null, digits = 0): string {
    if (value === null || !Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('fr', { maximumFractionDigits: digits }).format(value);
  }

  band(item: ActivityExecution): 'done' | 'late' | 'blocked' | 'normal' {
    if (item.status === 'ACHEVEE') return 'done';
    if (item.blocked) return 'blocked';
    if (item.overdue) return 'late';
    return 'normal';
  }

  person(id: string | null): string {
    return id ? this.store.person(id) : 'Non affectée';
  }

  private loadPending(): void {
    this.pending.set(null);
    this.api.getPending(this.activities()).subscribe((items) => this.pending.set(items));
  }
}

function matches(item: ActivityExecution, filter: Filter): boolean {
  if (filter === 'running') return item.status === 'EN_COURS';
  if (filter === 'late') return item.overdue;
  if (filter === 'blocked') return item.blocked;
  if (filter === 'done') return item.status === 'ACHEVEE';
  return true;
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
}
