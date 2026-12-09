import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { ApiError } from '../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { TenantAdministrationStore } from '../administration/tenant-administration.store';
import {
  FREQUENCIES,
  INDICATOR_LEVELS,
  INDICATOR_STATUSES,
  label,
  type IndicatorSummary,
  type Performance,
} from './indicator-api.model';
import { IndicatorApiService } from './indicator-api.service';

type Band = 'reached' | 'good' | 'watch' | 'critical' | 'none';

interface Row {
  readonly indicator: IndicatorSummary;
  readonly performance: Performance | null;
  readonly band: Band;
}

/** Registre des indicateurs du projet actif, avec leur taux d'atteinte calculé par le serveur. */
@Component({
  selector: 'binov-indicators-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KeyValuePipe, RouterLink, NzButtonModule, PageHeaderComponent],
  templateUrl: './indicators-page.component.html',
  styleUrl: './indicators.scss',
})
export class IndicatorsPageComponent {
  readonly context = inject(TenantWorkspaceContext);
  readonly admin = inject(TenantAdministrationStore);
  private readonly api = inject(IndicatorApiService);

  readonly levels = INDICATOR_LEVELS;
  readonly frequencies = FREQUENCIES;
  readonly statuses = INDICATOR_STATUSES;
  readonly label = label;

  readonly indicators = signal<readonly IndicatorSummary[]>([]);
  readonly performances = signal<Record<string, Performance | null>>({});
  readonly levelFilter = signal('');
  readonly loading = signal(false);
  readonly error = signal('');

  readonly project = computed(() => this.context.activeProject());
  readonly canCreate = computed(() => this.admin.can('module.M03.create'));

  readonly rows = computed<readonly Row[]>(() =>
    this.indicators()
      .filter((item) => !this.levelFilter() || item.level === this.levelFilter())
      .map((indicator) => {
        const performance = this.performances()[indicator.id] ?? null;
        return { indicator, performance, band: band(performance?.achievementRate ?? null) };
      }),
  );

  readonly summary = computed(() => {
    const rows = this.rows();
    return {
      total: rows.length,
      reached: rows.filter((row) => row.band === 'reached').length,
      watch: rows.filter((row) => row.band === 'watch' || row.band === 'critical').length,
      none: rows.filter((row) => row.band === 'none').length,
    };
  });

  constructor() {
    effect(() => {
      const projectId = this.project()?.id;
      untracked(() => this.load(projectId));
    });
  }

  private load(projectId: string | undefined): void {
    this.indicators.set([]);
    this.performances.set({});
    this.error.set('');
    if (!projectId) return;

    this.loading.set(true);
    this.api.getByProject(projectId).subscribe({
      next: (indicators) => {
        this.indicators.set(indicators);
        this.loading.set(false);
        this.api
          .getPerformances(indicators.map((item) => item.id))
          .subscribe((performances) => this.performances.set(performances));
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.context.activeProject()?.id ?? '';
    }
  }

  setLevel(event: Event): void {
    this.levelFilter.set((event.target as HTMLSelectElement).value);
  }

  width(rate: number | null | undefined): number {
    return rate == null ? 0 : Math.min(100, Math.max(0, rate));
  }

  format(value: number | null | undefined): string {
    return value == null
      ? '—'
      : new Intl.NumberFormat('fr', { maximumFractionDigits: 1 }).format(value);
  }
}

function band(rate: number | null): Band {
  if (rate === null) return 'none';
  if (rate >= 100) return 'reached';
  if (rate >= 75) return 'good';
  return rate >= 50 ? 'watch' : 'critical';
}
