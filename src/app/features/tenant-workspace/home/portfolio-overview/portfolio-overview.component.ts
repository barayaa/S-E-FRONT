import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { catchError, forkJoin, map, of, type Subscription } from 'rxjs';
import { apiNumber } from '../../../../core/models/api-response';
import { ApiClient } from '../../../../core/services/api-client';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PROJECT_STATUSES, type PortfolioRecord as Project } from '../../projects/project.model';

interface Execution {
  readonly budget: number;
  readonly spent: number;
  readonly received: number;
  readonly financialRate: number;
  readonly physicalRate: number;
}

interface Row {
  readonly project: Project;
  readonly execution: Execution | null;
  readonly elapsed: number;
  readonly alert: { readonly tone: 'danger' | 'warning' | 'ok' | 'done'; readonly label: string };
}

/** Vue portefeuille : tous les projets de l'organisation sur un écran, du plus à risque au plus sain. */
@Component({
  selector: 'binov-portfolio-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  templateUrl: './portfolio-overview.component.html',
  styleUrls: ['./portfolio-overview.component.scss', './portfolio-charts.scss'],
})
export class PortfolioOverviewComponent {
  private readonly api = inject(ApiClient);
  private request?: Subscription;

  readonly projects = input.required<readonly Project[]>();
  readonly opened = output<string>();
  readonly statuses = PROJECT_STATUSES;

  readonly executions = signal<ReadonlyMap<string, Execution | null>>(new Map());
  readonly loading = signal(false);
  readonly filter = signal<'all' | 'alert' | 'active' | 'closed'>('all');

  constructor() {
    effect(() => {
      const ids = this.projects().map((project) => project.id);
      untracked(() => this.load(ids));
    });
  }

  private load(ids: readonly string[]): void {
    this.request?.unsubscribe();
    if (!ids.length) {
      this.executions.set(new Map());
      return;
    }
    this.loading.set(true);
    this.request = forkJoin(
      ids.map((id) =>
        this.api.get<Record<string, unknown>>(`/projects/${id}/synthesis`).pipe(
          map(
            (value): Execution => ({
              budget: apiNumber(value['budget']) ?? 0,
              spent: apiNumber(value['spent']) ?? 0,
              received: apiNumber(value['received']) ?? 0,
              financialRate: apiNumber(value['financialRate']) ?? 0,
              physicalRate: apiNumber(value['physicalRate']) ?? 0,
            }),
          ),
          catchError(() => of(null)),
        ),
      ),
    ).subscribe((values) => {
      this.executions.set(new Map(ids.map((id, index) => [id, values[index] ?? null])));
      this.loading.set(false);
    });
  }

  readonly rows = computed<readonly Row[]>(() => {
    const executions = this.executions();
    const rank = { danger: 0, warning: 1, ok: 2, done: 3 };
    return this.projects()
      .map((project) => {
        const execution = executions.get(project.id) ?? null;
        const elapsed = elapsedPercent(project.startDate, project.endDate);
        return { project, execution, elapsed, alert: alertFor(project, execution, elapsed) };
      })
      .sort((a, b) => rank[a.alert.tone] - rank[b.alert.tone]);
  });

  readonly visibleRows = computed(() => {
    const filter = this.filter();
    return this.rows().filter((row) => {
      if (filter === 'alert') return row.alert.tone === 'danger' || row.alert.tone === 'warning';
      if (filter === 'active') return row.project.status === 'active';
      if (filter === 'closed') return row.project.status === 'completed';
      return true;
    });
  });

  readonly totals = computed(() => {
    const rows = this.rows();
    const withData = rows.filter((row) => row.execution);
    const budget = withData.reduce((sum, row) => sum + row.execution!.budget, 0);
    const spent = withData.reduce((sum, row) => sum + row.execution!.spent, 0);
    const received = withData.reduce((sum, row) => sum + row.execution!.received, 0);
    const physical = budget
      ? withData.reduce(
          (sum, row) => sum + row.execution!.physicalRate * row.execution!.budget,
          0,
        ) / budget
      : 0;
    return {
      count: rows.length,
      active: rows.filter((row) => row.project.status === 'active').length,
      closed: rows.filter((row) => row.project.status === 'completed').length,
      alerts: rows.filter((row) => row.alert.tone === 'danger').length,
      watch: rows.filter((row) => row.alert.tone === 'warning').length,
      budget,
      spent,
      received,
      financial: budget ? (spent / budget) * 100 : 0,
      physical,
      currency: rows[0]?.project.currency ?? 'XOF',
    };
  });

  private readonly palette = [
    '#1f5fd6',
    '#10a37f',
    '#f59e0b',
    '#8b5cf6',
    '#ef4444',
    '#0ea5e9',
    '#64748b',
  ];

  readonly budgetSlices = computed(() => {
    const total = this.totals().budget || 1;
    const circumference = 2 * Math.PI * 46;
    let offset = 0;
    return this.rows()
      .filter((row) => row.execution && row.execution.budget > 0)
      .map((row, index) => {
        const share = (row.execution!.budget / total) * 100;
        const length = (share / 100) * circumference;
        const slice = {
          id: row.project.id,
          code: row.project.code ?? row.project.name,
          share,
          color: this.palette[index % this.palette.length]!,
          dash: `${Math.max(0, length - 1.5)} ${circumference}`,
          offset: -offset,
        };
        offset += length;
        return slice;
      });
  });

  private readonly maxMoney = computed(() =>
    Math.max(
      1,
      ...this.rows().map((row) =>
        Math.max(row.execution?.received ?? 0, row.execution?.spent ?? 0),
      ),
    ),
  );

  colHeight(value: number): number {
    return (value / this.maxMoney()) * 100;
  }

  short(value: number): string {
    const abs = Math.abs(value);
    if (abs >= 1e9) return `${fmt(value / 1e9)} Md`;
    if (abs >= 1e6) return `${fmt(value / 1e6)} M`;
    if (abs >= 1e3) return `${fmt(value / 1e3)} k`;
    return fmt(value);
  }

  pct(value: number): string {
    return fmt(value);
  }

  width(value: number): number {
    return Math.max(0, Math.min(100, value));
  }
}

function fmt(value: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value);
}

function elapsedPercent(start: string, end: string): number {
  const from = Date.parse(start);
  const to = Date.parse(end);
  if (!from || !to || to <= from) return 0;
  return Math.max(0, Math.min(100, ((Date.now() - from) / (to - from)) * 100));
}

function alertFor(project: Project, execution: Execution | null, elapsed: number): Row['alert'] {
  if (project.status === 'completed') return { tone: 'done', label: 'Clôturé' };
  if (project.status !== 'active') return { tone: 'ok', label: PROJECT_STATUSES[project.status] };
  if (project.endDate < new Date().toISOString().slice(0, 10))
    return { tone: 'danger', label: 'Échéance dépassée' };
  if (!execution) return { tone: 'ok', label: 'Sans données' };
  const gap = execution.financialRate - execution.physicalRate;
  if (gap > 25) return { tone: 'danger', label: `Dépense en avance de ${Math.round(gap)} pts` };
  if (elapsed - execution.physicalRate > 25)
    return {
      tone: 'warning',
      label: `Retard de ${Math.round(elapsed - execution.physicalRate)} pts`,
    };
  if (gap > 10) return { tone: 'warning', label: 'Dépense à surveiller' };
  return { tone: 'ok', label: 'Dans les temps' };
}
