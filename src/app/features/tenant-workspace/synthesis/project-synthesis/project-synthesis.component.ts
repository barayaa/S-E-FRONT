import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { catchError, of, type Subscription } from 'rxjs';
import { ApiClient } from '../../../../core/services/api-client';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { SortOrderComponent } from '../../../../shared/table/sort-order/sort-order.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { PROJECT_STATUSES, type ProjectStatus } from '../../projects/project.model';
import { ProjectStore } from '../../projects/project.store';
import {
  alertsOf,
  documentCounts,
  isAlert,
  loadSynthesis,
  money,
  nodeKey,
  pct,
  width,
  type ProjectSynthesis,
  type SynthesisNode,
} from '../synthesis-data';

/** Tri proposé pour le tableau des composantes. */
type SortKey = 'code' | 'budget' | 'gap';

/** Une ligne du tableau : la composante, son axe et ses compteurs. */
interface ComponentRow {
  readonly node: SynthesisNode;
  readonly key: string;
  readonly axis: string;
  readonly subcomponents: number;
  readonly gap: number;
  readonly alert: boolean;
  readonly documents: number;
}

/**
 * Synthèse d'un projet : résumé et alertes côte à côte, puis le tableau de toutes
 * les composantes. Un clic sur une composante ouvre sa page détail.
 */
@Component({
  selector: 'binov-project-synthesis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    SortOrderComponent,
    NzButtonModule,
    IconComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
    TablePagerComponent,
    PageSizeComponent,
  ],
  templateUrl: './project-synthesis.component.html',
  styleUrls: ['./project-synthesis.scss', './components-table.scss'],
})
export class ProjectSynthesisComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(ApiClient);
  private readonly projects = inject(ProjectStore);
  private request?: Subscription;

  readonly projectStatuses = PROJECT_STATUSES;
  readonly data = signal<ProjectSynthesis | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly query = signal('');
  readonly sort = signal<SortKey>('code');
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);

  readonly money = money;
  readonly pct = pct;
  readonly width = width;

  constructor() {
    // Recharge à chaque changement de projet actif.
    effect(() => this.load(this.context.activeProject()?.id ?? null));
  }

  readonly project = computed(() => {
    const id = this.context.activeProject()?.id;
    return this.projects.projects().find((item) => item.id === id) ?? null;
  });

  /** Part du temps du projet déjà écoulée, en %. */
  readonly elapsed = computed(() => {
    const project = this.project();
    if (!project) return null;
    const start = Date.parse(project.startDate);
    const span = Date.parse(project.endDate) - start;
    if (span <= 0) return null;
    return Math.round(Math.min(100, Math.max(0, ((Date.now() - start) / span) * 100)));
  });

  readonly alerts = computed(() => alertsOf(this.data()?.components ?? []));

  /** Les composantes en lignes, filtrées par la recherche et triées. */
  readonly rows = computed<readonly ComponentRow[]>(() => {
    const value = this.data();
    if (!value) return [];

    // Axe de chaque composante, à partir de l'arbre des axes.
    const axisOf = new Map<string, string>();
    for (const axis of value.axes) {
      for (const child of axis.children) axisOf.set(nodeKey(child), `${axis.code} · ${axis.name}`);
    }

    const docs = documentCounts(value.documents);
    const term = this.query().trim().toLowerCase();
    const rows = value.components
      .filter((node) => !term || `${node.code} ${node.name}`.toLowerCase().includes(term))
      .map((node) => ({
        node,
        key: nodeKey(node),
        axis: axisOf.get(nodeKey(node)) ?? '',
        subcomponents: node.children.length,
        gap: Math.round(node.financialRate - node.physicalRate),
        alert: isAlert(node),
        documents: docs.get(node.id ?? '') ?? 0,
      }));

    const sort = this.sort();
    if (sort === 'budget') rows.sort((a, b) => b.node.budget - a.node.budget);
    if (sort === 'gap') rows.sort((a, b) => b.gap - a.gap);
    // ⇅ : les dernières lignes du tri passent en premier.
    return this.reversed() ? rows.reverse() : rows;
  });

  /** Pagination locale : la recherche et le tri s'appliquent avant le découpage. */
  readonly componentPager = paginate(() => this.rows());

  refresh(): void {
    this.projects.refresh();
    this.load(this.context.activeProject()?.id ?? null);
  }

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.context.activeProject()?.id ?? '';
    }
  }

  search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  sortBy(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as SortKey);
  }

  statusTone(status: ProjectStatus): 'success' | 'warning' | 'info' | 'neutral' {
    if (status === 'active') return 'success';
    if (status === 'submitted' || status === 'on_hold') return 'warning';
    if (status === 'approved') return 'info';
    return 'neutral';
  }

  private load(projectId: string | null): void {
    this.request?.unsubscribe();
    this.data.set(null);
    this.failed.set(false);
    if (!projectId) return;

    this.loading.set(true);
    this.request = loadSynthesis(this.api, projectId)
      .pipe(
        catchError(() => {
          this.failed.set(true);
          return of(null);
        }),
      )
      .subscribe((value) => {
        this.data.set(value);
        this.loading.set(false);
      });
  }
}
