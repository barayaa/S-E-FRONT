import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { ListToolsComponent } from '../../../../shared/table/list-tools/list-tools.component';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { TenantAdministrationStore } from '../../administration/tenant-administration.store';
import {
  FREQUENCIES,
  INDICATOR_LEVELS,
  INDICATOR_STATUSES,
  label,
  type IndicatorSummary,
  type Performance,
} from '../indicator-api.model';
import { PendingValidationsComponent } from '../pending-validations/pending-validations.component';
import { IndicatorApiService } from '../indicator-api.service';

type Band = 'reached' | 'good' | 'watch' | 'critical' | 'none';

const BAND_FILTERS: readonly { readonly code: Band | ''; readonly label: string }[] = [
  { code: '', label: 'Tous' },
  { code: 'reached', label: 'Cible atteinte' },
  { code: 'good', label: 'En bonne voie' },
  { code: 'watch', label: 'À surveiller' },
  { code: 'critical', label: 'En difficulté' },
  { code: 'none', label: 'Sans mesure' },
];

/** Ordre d'affichage des niveaux, du plus large au plus concret. */
const LEVEL_ORDER = ['IMPACT', 'OUTCOME', 'OUTPUT', 'ACTIVITY'];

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
  imports: [
    TablePagerComponent,
    ListToolsComponent,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    IconComponent,
    PageHeaderComponent,
    PendingValidationsComponent,
  ],
  templateUrl: './indicators-page.component.html',
  styleUrl: './indicators-page.scss',
})
export class IndicatorsPageComponent {
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly rowPager = paginate(() => (this.reversed() ? [...this.rows()].reverse() : this.rows()));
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
  readonly bandFilter = signal<Band | ''>('');
  readonly bandFilters = BAND_FILTERS;
  readonly levelOrder = LEVEL_ORDER;

  readonly search = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  readonly loading = signal(false);
  readonly error = signal('');

  readonly project = computed(() => this.context.activeProject());
  readonly canCreate = computed(() => this.admin.can('module.M03.create'));

  /** Tous les indicateurs du projet avec leur performance. */
  readonly allRows = computed<readonly Row[]>(() =>
    this.indicators().map((indicator) => {
      const performance = this.performances()[indicator.id] ?? null;
      return { indicator, performance, band: band(performance?.achievementRate ?? null) };
    }),
  );

  /** Lignes affichées, après filtres. */
  readonly rows = computed<readonly Row[]>(() => {
    const term = normalize(this.term());

    return this.allRows()
      .filter((row) => !this.levelFilter() || row.indicator.level === this.levelFilter())
      .filter((row) => !this.bandFilter() || row.band === this.bandFilter())
      .filter((row) => normalize(`${row.indicator.code} ${row.indicator.title}`).includes(term));
  });

  readonly levelCounts = computed(() =>
    LEVEL_ORDER.map((code) => ({
      code,
      label: INDICATOR_LEVELS[code] ?? code,
      count: this.allRows().filter((row) => row.indicator.level === code).length,
    })).filter((level) => level.count > 0),
  );

  /** Atteinte moyenne des indicateurs mesurés (simple repère, pas un indicateur en soi). */
  readonly average = computed(() => {
    const rates = this.allRows()
      .map((row) => row.performance?.achievementRate)
      .filter((rate): rate is number => rate != null);
    return rates.length ? rates.reduce((sum, rate) => sum + rate, 0) / rates.length : null;
  });

  readonly summary = computed(() => {
    const rows = this.allRows();
    const count = (value: Band) => rows.filter((row) => row.band === value).length;
    return {
      total: rows.length,
      reached: count('reached'),
      good: count('good'),
      watch: count('watch') + count('critical'),
      critical: count('critical'),
      none: count('none'),
    };
  });

  readonly filtering = computed(() => !!this.levelFilter() || !!this.bandFilter() || !!this.term());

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

  toggleLevel(code: string): void {
    this.levelFilter.update((current) => (current === code ? '' : code));
  }

  resetFilters(): void {
    this.levelFilter.set('');
    this.bandFilter.set('');
    this.search.reset();
  }

  bandCount(code: Band | ''): number {
    return code ? this.allRows().filter((row) => row.band === code).length : this.allRows().length;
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

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .trim();
}
