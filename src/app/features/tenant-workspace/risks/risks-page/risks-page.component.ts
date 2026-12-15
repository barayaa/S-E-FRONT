import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { ListToolsComponent } from '../../../../shared/table/list-tools/list-tools.component';
import { paginate } from '../../../../shared/table/paginate';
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
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, of } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  IMPACT_LABELS,
  PROBABILITY_LABELS,
  RISK_CATEGORIES,
  RISK_STATUSES,
  SEVERITIES,
  isActive,
  severityOf,
  type Risk,
  type RiskStatus,
  type Severity,
} from '../risk-api.model';
import { RiskApiService } from '../risk-api.service';
import { RiskScorePickerComponent } from '../risk-score-picker/risk-score-picker.component';

type StatusFilter = 'active' | RiskStatus | 'all';

interface Cell {
  readonly probability: number;
  readonly impact: number;
  readonly severity: Severity;
  readonly count: number;
}

const STATUS_FILTERS: readonly { readonly code: StatusFilter; readonly label: string }[] = [
  { code: 'active', label: 'À suivre' },
  { code: 'OPEN', label: 'Ouverts' },
  { code: 'UNDER_MONITORING', label: 'Sous surveillance' },
  { code: 'MITIGATED', label: 'Atténués' },
  { code: 'CLOSED', label: 'Clôturés' },
  { code: 'all', label: 'Tous' },
];

/** Registre des risques du projet actif : matrice de criticité et liste priorisée. */
@Component({
  selector: 'binov-risks-page',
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
    RiskScorePickerComponent,
  ],
  templateUrl: './risks-page.component.html',
  styleUrl: './risks-page.scss',
})
export class RisksPageComponent {
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly riskPager = paginate(() => (this.reversed() ? [...this.rows()].reverse() : this.rows()));
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(RiskApiService);
  private readonly details = inject(ProjectDetailsService);
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);

  readonly statuses = RISK_STATUSES;
  readonly severities = SEVERITIES;
  readonly categories = RISK_CATEGORIES;
  readonly statusFilters = STATUS_FILTERS;
  readonly probabilityLabels = PROBABILITY_LABELS;
  readonly impactLabels = IMPACT_LABELS;
  /** Lignes de la matrice : probabilité 5 en haut, comme sur une matrice papier. */
  readonly rowsOrder = [5, 4, 3, 2, 1];
  readonly severityCodes = Object.keys(SEVERITIES) as Severity[];
  readonly colsOrder = [1, 2, 3, 4, 5];

  readonly risks = signal<readonly Risk[]>([]);
  readonly team = signal<readonly ApiTeamMember[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');

  readonly statusFilter = signal<StatusFilter>('active');
  readonly severityFilter = signal<Severity | ''>('');
  readonly cellFilter = signal<{ probability: number; impact: number } | null>(null);
  readonly categoryFilter = signal('');
  readonly creating = signal(false);

  readonly search = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });

  readonly probability = signal(3);
  readonly impact = signal(3);

  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    code: new FormControl('', { nonNullable: true, validators: Validators.maxLength(30) }),
    category: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
    origin: new FormControl('', { nonNullable: true }),
    ownerId: new FormControl('', { nonNullable: true }),
    activityId: new FormControl('', { nonNullable: true }),
  });

  readonly project = computed(() => this.context.activeProject());
  readonly canCreate = computed(() => this.session.has('risk:create'));

  // Lecture -----------------------------------------------------------------------------

  readonly active = computed(() => this.risks().filter(isActive));

  readonly summary = computed(() => {
    const active = this.active();
    const count = (severity: Severity) => active.filter((r) => r.severity === severity).length;
    return {
      active: active.length,
      critical: count('CRITICAL'),
      high: count('HIGH'),
      monitoring: active.filter((r) => r.status === 'UNDER_MONITORING').length,
      handled: this.risks().length - active.length,
      unowned: active.filter((r) => !r.ownerId).length,
    };
  });

  /** Matrice calculée sur les risques à suivre : c'est leur exposition qui compte. */
  readonly matrix = computed(() => {
    const active = this.active();
    return this.rowsOrder.map((probability) =>
      this.colsOrder.map(
        (impact): Cell => ({
          probability,
          impact,
          severity: severityOf(probability * impact),
          count: active.filter((r) => r.probability === probability && r.impact === impact).length,
        }),
      ),
    );
  });

  readonly statusCounts = computed(() => {
    const risks = this.risks();
    const counts: Record<string, number> = { active: this.active().length, all: risks.length };
    for (const risk of risks) counts[risk.status] = (counts[risk.status] ?? 0) + 1;
    return counts;
  });

  readonly usedCategories = computed(() =>
    [
      ...new Set(
        this.risks()
          .map((r) => r.category)
          .filter((c): c is string => !!c),
      ),
    ].sort(),
  );

  readonly rows = computed(() => {
    const term = normalize(this.term());
    const cell = this.cellFilter();

    return this.risks()
      .filter((risk) => matchesStatus(risk, this.statusFilter()))
      .filter((risk) => !this.severityFilter() || risk.severity === this.severityFilter())
      .filter((risk) => !this.categoryFilter() || risk.category === this.categoryFilter())
      .filter(
        (risk) => !cell || (risk.probability === cell.probability && risk.impact === cell.impact),
      )
      .filter((risk) => normalize(`${risk.code ?? ''} ${risk.title}`).includes(term))
      .sort((a, b) => b.criticality - a.criticality || a.title.localeCompare(b.title));
  });

  readonly filtering = computed(
    () =>
      this.statusFilter() !== 'active' ||
      !!this.severityFilter() ||
      !!this.cellFilter() ||
      !!this.categoryFilter() ||
      !!this.term(),
  );

  constructor() {
    effect(() => {
      const projectId = this.project()?.id;
      untracked(() => this.load(projectId));
    });
  }

  // Filtres -------------------------------------------------------------------------------

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.project()?.id ?? '';
    }
  }

  pickCell(cell: Cell): void {
    const current = this.cellFilter();
    const same = current?.probability === cell.probability && current.impact === cell.impact;
    this.cellFilter.set(same || !cell.count ? null : cell);
    if (!same && cell.count) this.statusFilter.set('active');
  }

  isPicked(cell: Cell): boolean {
    const current = this.cellFilter();
    return current?.probability === cell.probability && current.impact === cell.impact;
  }

  pickSeverity(severity: Severity): void {
    this.severityFilter.update((current) => (current === severity ? '' : severity));
    this.statusFilter.set('active');
  }

  resetFilters(): void {
    this.statusFilter.set('active');
    this.severityFilter.set('');
    this.cellFilter.set(null);
    this.categoryFilter.set('');
    this.search.reset();
  }

  probabilityLabel(rowIndex: number): string {
    return PROBABILITY_LABELS[4 - rowIndex] ?? '';
  }

  // Création ------------------------------------------------------------------------------

  openCreate(): void {
    this.form.reset();
    this.probability.set(3);
    this.impact.set(3);
    this.creating.set(true);
    this.error.set('');
  }

  closeCreate(): void {
    this.creating.set(false);
  }

  create(): void {
    const projectId = this.project()?.id;
    if (!projectId) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set('Décrivez le risque en une phrase.');
      return;
    }

    const input = {
      ...this.form.getRawValue(),
      probability: this.probability(),
      impact: this.impact(),
    };

    this.busy.set(true);
    this.error.set('');
    this.api.create(projectId, input).subscribe({
      next: (risk) => {
        this.busy.set(false);
        this.creating.set(false);
        void this.router.navigate(['/tenant-workspace/modules/M09', risk.id]);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  // Affichage -----------------------------------------------------------------------------

  person(id: string | null): string {
    if (!id) return '';
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}`.trim() : 'Membre de l’organisation';
  }

  private load(projectId: string | undefined): void {
    this.risks.set([]);
    this.team.set([]);
    this.cellFilter.set(null);
    this.error.set('');
    if (!projectId) return;

    this.loading.set(true);
    this.api.list(projectId).subscribe({
      next: (risks) => {
        this.risks.set(risks);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });

    this.details
      .getTeam(projectId)
      .pipe(catchError(() => of([] as ApiTeamMember[])))
      .subscribe((team) => this.team.set(team.filter((member) => member.active)));
  }
}

function matchesStatus(risk: Risk, filter: StatusFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'active') return isActive(risk);
  return risk.status === filter;
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();
}
