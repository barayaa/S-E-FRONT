import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { catchError, forkJoin, map, type Observable, of, switchMap } from 'rxjs';
import { ApiError } from '../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import {
  INDICATOR_LEVELS,
  label,
  type IndicatorSummary,
  type Performance,
} from '../indicators/indicator-api.model';
import { IndicatorApiService } from '../indicators/indicator-api.service';
import { STATUS_LABELS, type LogframeSummary } from '../logical-framework/logframe.model';
import { LogframeService } from '../logical-framework/logframe.service';
import type { Activity, BudgetLine, CalendarItem } from '../projects/details/project-details.model';
import { ProjectDetailsService } from '../projects/details/project-details.service';
import { PROJECT_STATUSES, type ProjectStatus } from '../projects/project.model';
import { ProjectStore } from '../projects/project.store';

type Band = 'reached' | 'watch' | 'critical' | 'none';

interface IndicatorRow {
  readonly indicator: IndicatorSummary;
  readonly performance: Performance | null;
  readonly band: Band;
}

interface SynthesisData {
  readonly logframes: readonly LogframeSummary[] | null;
  readonly indicators: readonly IndicatorRow[] | null;
  readonly activities: readonly Activity[] | null;
  readonly budget: readonly BudgetLine[] | null;
  readonly calendar: readonly CalendarItem[] | null;
  readonly notices: readonly string[];
}

const EMPTY: SynthesisData = {
  logframes: null,
  indicators: null,
  activities: null,
  budget: null,
  calendar: null,
  notices: [],
};

const DAY_MS = 86_400_000;
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Synthèse d'un projet : identité, cadre logique, indicateurs, activités, budget et échéances.
 * Chaque bloc est chargé séparément : une source en erreur n'empêche pas d'afficher les autres.
 */
@Component({
  selector: 'binov-project-synthesis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    NzButtonModule,
    IconComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
  ],
  templateUrl: './project-synthesis.component.html',
  styleUrl: './project-synthesis.scss',
})
export class ProjectSynthesisComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly portfolio = inject(ProjectStore);
  private readonly logframeApi = inject(LogframeService);
  private readonly indicatorApi = inject(IndicatorApiService);
  private readonly details = inject(ProjectDetailsService);

  readonly projectStatuses = PROJECT_STATUSES;
  readonly logframeStatuses = STATUS_LABELS;
  readonly levels = INDICATOR_LEVELS;
  readonly label = label;

  readonly data = signal<SynthesisData>(EMPTY);
  readonly loading = signal(false);
  private readonly reload = signal(0);

  readonly canFramework = computed(() => this.context.can('module.M02.read'));
  readonly canIndicators = computed(() => this.context.can('module.M03.read'));
  readonly canBudget = computed(() => this.context.can('budget.read'));

  readonly project = computed(() => {
    const id = this.context.activeProject()?.id;
    return this.portfolio.projects().find((item) => item.id === id) ?? null;
  });

  // Identité ----------------------------------------------------------------------------

  readonly timeline = computed(() => {
    const project = this.project();
    if (!project) return null;

    const start = Date.parse(project.startDate);
    const end = Date.parse(project.endDate);
    const span = end - start;
    const elapsed = span > 0 ? ((Date.now() - start) / span) * 100 : 0;

    return {
      elapsed: Math.round(Math.min(100, Math.max(0, elapsed))),
      daysLeft: Math.ceil((end - Date.now()) / DAY_MS),
    };
  });

  // Cadre logique -------------------------------------------------------------------------

  readonly logframe = computed(() => {
    const versions = this.data().logframes ?? [];
    return [...versions].sort((a, b) => b.versionNumber - a.versionNumber)[0] ?? null;
  });

  // Indicateurs -----------------------------------------------------------------------------

  readonly indicatorRows = computed(() => this.data().indicators ?? []);

  readonly indicatorSummary = computed(() => {
    const rows = this.indicatorRows();
    return {
      total: rows.length,
      reached: rows.filter((row) => row.band === 'reached').length,
      watch: rows.filter((row) => row.band === 'watch' || row.band === 'critical').length,
      none: rows.filter((row) => row.band === 'none').length,
    };
  });

  // Activités -------------------------------------------------------------------------------

  readonly activityStats = computed(() => {
    const activities = (this.data().activities ?? []).filter((item) => item.status !== 'ANNULEE');
    const done = activities.filter((item) => item.status === 'ACHEVEE').length;
    const late = activities.filter(
      (item) =>
        item.status === 'EN_RETARD' ||
        (item.status !== 'ACHEVEE' && !!item.endDate && item.endDate < today()),
    ).length;

    return {
      total: activities.length,
      done,
      running: activities.filter((item) => item.status === 'EN_COURS').length,
      late,
      blocked: activities.filter((item) => item.blocked).length,
      rate: activities.length ? Math.round((done / activities.length) * 100) : 0,
    };
  });

  // Budget ----------------------------------------------------------------------------------

  readonly budget = computed(() => {
    const lines = this.data().budget ?? [];
    const currency = lines[0]?.currency ?? this.project()?.currency ?? 'XOF';
    const sum = (pick: (line: BudgetLine) => number | null) =>
      lines
        .filter((line) => line.currency === currency)
        .reduce((total, line) => total + (pick(line) ?? 0), 0);

    const planned = sum((line) => line.plannedAmount);
    const committed = sum((line) => line.committedAmount);
    const actual = sum((line) => line.actualAmount);

    return {
      lines: lines.length,
      currency,
      planned,
      committed,
      actual,
      committedRate: planned > 0 ? (committed / planned) * 100 : 0,
      actualRate: planned > 0 ? (actual / planned) * 100 : 0,
    };
  });

  // Échéances ------------------------------------------------------------------------------

  readonly upcoming = computed(() =>
    (this.data().calendar ?? [])
      .filter((item) => item.endDate >= today())
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 5),
  );

  constructor() {
    const request = computed(() => ({
      id: this.context.activeProject()?.id ?? null,
      tick: this.reload(),
    }));

    toObservable(request)
      .pipe(
        switchMap(({ id }) => {
          this.loading.set(!!id);
          return id ? this.fetch(id) : of(EMPTY);
        }),
        takeUntilDestroyed(),
      )
      .subscribe((data) => {
        this.data.set(data);
        this.loading.set(false);
      });
  }

  refresh(): void {
    this.portfolio.refresh();
    this.reload.update((value) => value + 1);
  }

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.context.activeProject()?.id ?? '';
    }
  }

  tone(status: ProjectStatus): 'success' | 'warning' | 'info' | 'neutral' {
    if (status === 'active') return 'success';
    if (status === 'submitted' || status === 'on_hold') return 'warning';
    if (status === 'approved') return 'info';
    return 'neutral';
  }

  format(value: number | null | undefined, digits = 1): string {
    if (value == null || !Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('fr', { maximumFractionDigits: digits }).format(value);
  }

  compact(value: number): string {
    return new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 }).format(
      value,
    );
  }

  width(value: number | null | undefined): number {
    return value == null ? 0 : Math.min(100, Math.max(0, value));
  }

  // Chargement ------------------------------------------------------------------------------

  private fetch(projectId: string): Observable<SynthesisData> {
    const notices: string[] = [];
    const safe = <T>(allowed: boolean, name: string, source: Observable<T>) =>
      !allowed
        ? of(null)
        : source.pipe(
            catchError((error: unknown) => {
              notices.push(`${name} : ${ApiError.from(error).message}`);
              return of(null);
            }),
          );

    return forkJoin({
      logframes: safe(
        this.canFramework(),
        'Cadre logique',
        this.logframeApi.getVersions(projectId),
      ),
      indicators: safe(this.canIndicators(), 'Indicateurs', this.indicatorRows$(projectId)),
      activities: safe(true, 'Activités', this.details.getActivities(projectId)),
      budget: safe(this.canBudget(), 'Budget', this.details.getBudgetLines(projectId)),
      calendar: safe(true, 'Échéances', this.details.getCalendar(projectId)),
    }).pipe(map((data) => ({ ...data, notices })));
  }

  private indicatorRows$(projectId: string): Observable<IndicatorRow[]> {
    return this.indicatorApi.getByProject(projectId).pipe(
      switchMap((indicators) =>
        this.indicatorApi.getPerformances(indicators.map((item) => item.id)).pipe(
          map((performances) =>
            indicators.map((indicator) => {
              const performance = performances[indicator.id] ?? null;
              return { indicator, performance, band: band(performance?.achievementRate ?? null) };
            }),
          ),
        ),
      ),
    );
  }
}

function band(rate: number | null): Band {
  if (rate === null) return 'none';
  if (rate >= 100) return 'reached';
  if (rate >= 50) return 'watch';
  return 'critical';
}
