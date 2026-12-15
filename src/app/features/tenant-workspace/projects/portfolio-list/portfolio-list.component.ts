import { PAGE_SIZES, pageSize, rememberPageSize } from '../../../../shared/table/paginate';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { ProjectDraftService } from '../project-draft.service';
import { ProjectQuickCreateComponent } from '../project-quick-create/project-quick-create.component';
import { PROJECT_STATUSES, type PortfolioRecord, type ProjectStatus } from '../project.model';
import { ProjectStore } from '../project.store';

type Tone = 'success' | 'warning' | 'info' | 'neutral' | 'danger';

interface ProjectCard {
  readonly record: PortfolioRecord;
  readonly elapsed: number;
  readonly daysLeft: number;
  readonly late: boolean;
  readonly funder: string;
}

/** Statuts proposés dans le filtre : ceux que le backend attribue. */
const FILTER_STATUSES: readonly ProjectStatus[] = [
  'draft',
  'submitted',
  'approved',
  'active',
  'on_hold',
  'completed',
];

const DAY_MS = 86_400_000;

type PortfolioView = 'cards' | 'table';

/** Préférence d'affichage : simple choix d'interface, aucune donnée sensible. */
const VIEW_KEY = 'binov.portfolio.view';

/** Portefeuille de projets de l'organisation. */
@Component({
  selector: 'binov-portfolio-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzPaginationModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    DisplayDatePipe,
    DatePipe,
    IconComponent,
    ProjectQuickCreateComponent,
  ],
  templateUrl: './portfolio-list.component.html',
  styleUrl: './portfolio-list.scss',
})
export class PortfolioListComponent {
  readonly store = inject(ProjectStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly drafts = inject(ProjectDraftService);

  readonly statuses = PROJECT_STATUSES;
  readonly filterStatuses = FILTER_STATUSES;

  readonly search = new FormControl('', { nonNullable: true });
  readonly status = new FormControl<ProjectStatus | ''>('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly statusFilter = toSignal(this.status.valueChanges, { initialValue: '' });

  readonly pageSizes = [...PAGE_SIZES];
  readonly view = signal<PortfolioView>(readView());
  readonly page = signal(1);
  readonly pageSize = pageSize;

  readonly quickCreate = signal(false);
  readonly canCreate = computed(() => this.store.admin.can('module.M01.create'));

  // Lecture -------------------------------------------------------------------------

  readonly cards = computed<readonly ProjectCard[]>(() => {
    const term = normalize(this.term());
    const status = this.statusFilter();

    return this.store
      .projects()
      .filter((item) => !status || item.status === status)
      .filter((item) => normalize(`${item.code} ${item.name} ${item.objective}`).includes(term))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((record) => toCard(record, this.store.referenceNames(record.fundingIds)));
  });

  readonly stats = computed(() => {
    const projects = this.store.projects();
    const currency = projects[0]?.currency ?? 'XOF';
    const budget = projects
      .filter((item) => item.currency === currency)
      .reduce((total, item) => total + item.budget, 0);

    return {
      total: projects.length,
      active: projects.filter((item) => item.status === 'active').length,
      waiting: projects.filter((item) => item.status === 'submitted' || item.status === 'approved')
        .length,
      budget: `${compact(budget)} ${currency}`,
    };
  });

  /** Page affichée, ramenée dans les bornes quand un filtre réduit la liste. */
  readonly shownPage = computed(() => {
    const pages = Math.max(1, Math.ceil(this.cards().length / this.pageSize()));
    return Math.min(this.page(), pages);
  });

  readonly pagedCards = computed(() => {
    const start = (this.shownPage() - 1) * this.pageSize();
    return this.cards().slice(start, start + this.pageSize());
  });

  readonly filtering = computed(() => !!this.term() || !!this.statusFilter());

  constructor() {
    // Un projet en cours de saisie est signalé dès que l'utilisateur est connu.
    effect(() => {
      this.store.context.user();
      this.store.context.organization();
      untracked(() => this.drafts.read());
    });

    // Ouverture directe de la création depuis un lien (`?nouveau=project`).
    const query = toSignal(this.route.queryParamMap, {
      initialValue: this.route.snapshot.queryParamMap,
    });
    effect(() => {
      if (query().get('nouveau') === 'project') untracked(() => this.quickCreate.set(true));
    });
  }

  /** Ouvre la fiche d'un projet depuis une ligne du tableau. */
  openProject(id: string): void {
    void this.router.navigate(['projets', id], { relativeTo: this.route });
  }

  setView(view: PortfolioView): void {
    this.view.set(view);
    localStorage.setItem(VIEW_KEY, view);
  }

  changePageSize(size: number): void {
    rememberPageSize(size);
    this.page.set(1);
  }

  openCreate(): void {
    this.quickCreate.set(true);
  }

  closeCreate(): void {
    this.quickCreate.set(false);
    this.store.refresh();
    if (this.route.snapshot.queryParamMap.get('nouveau')) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }
  }

  reset(): void {
    this.search.reset();
    this.status.reset();
    this.page.set(1);
  }

  tone(status: ProjectStatus): Tone {
    if (status === 'active') return 'success';
    if (status === 'submitted' || status === 'on_hold') return 'warning';
    if (status === 'approved') return 'info';
    return 'neutral';
  }

  money(item: PortfolioRecord): string {
    return `${compact(item.budget)} ${item.currency}`;
  }
}

function readView(): PortfolioView {
  return localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'cards';
}

function toCard(record: PortfolioRecord, funder: string): ProjectCard {
  const start = Date.parse(record.startDate);
  const end = Date.parse(record.endDate);
  const now = Date.now();
  const span = end - start;
  const elapsed = span > 0 ? Math.min(100, Math.max(0, ((now - start) / span) * 100)) : 0;

  return {
    record,
    elapsed: Math.round(elapsed),
    daysLeft: Math.ceil((end - now) / DAY_MS),
    late: record.status === 'active' && end < now,
    funder,
  };
}

function compact(value: number): string {
  return new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 }).format(
    value,
  );
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
}
