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
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, debounceTime, distinctUntilChanged, of } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { TenantAdministrationStore } from '../../administration/tenant-administration.store';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import {
  BENEFICIARY_STATUSES,
  GENDERS,
  INTERVENTION_STATUSES,
  VULNERABILITIES,
  ageOf,
  initialsOf,
  type Beneficiary,
  type BeneficiaryStatus,
  type Intervention,
  type InterventionStatus,
  type UniqueStats,
} from '../beneficiary-api.model';
import { BeneficiaryApiService } from '../beneficiary-api.service';
import { BeneficiaryFormComponent } from '../beneficiary-form/beneficiary-form.component';

type View = 'register' | 'interventions';
type Scope = 'project' | 'all';
type InterventionFilter = InterventionStatus | 'all';

/**
 * Registre des bénéficiaires. Une même personne peut être suivie par plusieurs projets :
 * la vue « Tous mes projets » montre le registre dédoublonné de l'organisation.
 */
@Component({
  selector: 'binov-beneficiaries-page',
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
    BeneficiaryFormComponent,
    EvidenceListComponent,
  ],
  templateUrl: './beneficiaries-page.component.html',
  styleUrl: './beneficiaries-page.scss',
})
export class BeneficiariesPageComponent {
  /** Ordre inversé par le bouton ⇅ (une liste chacun). */
  readonly reversedPeople = signal(false);
  readonly reversedInterventions = signal(false);
  readonly interventionPager = paginate(() =>
    this.reversedInterventions() ? [...this.interventionRows()].reverse() : this.interventionRows(),
  );
  readonly personPager = paginate(() =>
    this.reversedPeople() ? [...this.rows()].reverse() : this.rows(),
  );
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(BeneficiaryApiService);
  private readonly admin = inject(TenantAdministrationStore);
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);

  readonly statuses = BENEFICIARY_STATUSES;
  readonly genders = GENDERS;
  readonly vulnerabilities = VULNERABILITIES;
  readonly interventionStatuses = INTERVENTION_STATUSES;
  readonly ageOf = ageOf;
  readonly initialsOf = initialsOf;

  readonly view = signal<View>('register');
  readonly scope = signal<Scope>('project');
  readonly statusFilter = signal<BeneficiaryStatus | ''>('ACTIVE');
  readonly genderFilter = signal('');
  readonly vulnerableOnly = signal(false);
  readonly interventionFilter = signal<InterventionFilter>('SUBMITTED');

  readonly beneficiaries = signal<readonly Beneficiary[]>([]);
  readonly interventions = signal<readonly Intervention[]>([]);
  readonly stats = signal<UniqueStats | null>(null);
  readonly loading = signal(false);
  readonly busyId = signal<string | null>(null);
  readonly error = signal('');
  readonly success = signal('');
  readonly creating = signal(false);
  readonly rejecting = signal<Intervention | null>(null);

  readonly search = new FormControl('', { nonNullable: true });
  readonly rejectReason = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(
    this.search.valueChanges.pipe(debounceTime(350), distinctUntilChanged()),
    { initialValue: '' },
  );

  readonly project = computed(() => this.context.activeProject());
  readonly projectId = computed(() => (this.scope() === 'project' ? this.project()?.id : null));

  readonly canCreate = computed(() => this.session.has('beneficiary:create'));
  readonly canSearchNames = computed(() => this.session.has('beneficiary:read_nominative'));
  readonly canSeeStats = computed(() => this.session.has('beneficiary:stats_unique'));
  readonly canReadInterventions = computed(() => this.session.has('intervention:read'));
  readonly canValidate = computed(() => this.session.has('intervention:validate'));

  /** Séparation des tâches (B40) : l'auteur d'une intervention ne la valide ni ne la rejette. */
  isMine(userId: string | null): boolean {
    return !!userId && userId === this.session.me()?.id;
  }
  readonly canReject = computed(() => this.session.has('intervention:reject'));
  readonly canSubmit = computed(() => this.session.has('intervention:submit'));

  readonly villages = computed(() => {
    const names = new Map<string, string>();
    for (const item of this.admin.projectReferences()) {
      if (item.type === 'village') names.set(item.id.replace(/^village:/, ''), item.name);
    }
    return names;
  });

  // Registre --------------------------------------------------------------------------------

  readonly rows = computed(() =>
    this.beneficiaries()
      .filter((item) => !this.genderFilter() || item.gender === this.genderFilter())
      .filter((item) => !this.vulnerableOnly() || isVulnerable(item))
      .sort((a, b) => (a.fullName ?? '').localeCompare(b.fullName ?? '')),
  );

  readonly counts = computed(() => {
    const items = this.beneficiaries();
    return {
      women: items.filter((item) => item.gender === 'F').length,
      men: items.filter((item) => item.gender === 'M').length,
      vulnerable: items.filter(isVulnerable).length,
    };
  });

  readonly restricted = computed(() => this.beneficiaries().some((b) => b.nominativeRestricted));

  // Interventions ---------------------------------------------------------------------------

  readonly pendingCount = computed(
    () => this.interventions().filter((item) => item.status === 'SUBMITTED').length,
  );

  readonly interventionCounts = computed(() => {
    const counts: Record<string, number> = { all: this.interventions().length };
    for (const item of this.interventions()) counts[item.status] = (counts[item.status] ?? 0) + 1;
    return counts;
  });

  readonly interventionRows = computed(() => {
    const filter = this.interventionFilter();
    return this.interventions()
      .filter((item) => filter === 'all' || item.status === filter)
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  });

  readonly interventionCodes = Object.keys(INTERVENTION_STATUSES) as InterventionStatus[];

  constructor() {
    effect(() => {
      const projectId = this.projectId() ?? null;
      const status = this.statusFilter();
      const term = this.term();
      const scopeReady = this.scope() === 'all' || !!this.project();
      untracked(() => {
        if (scopeReady) this.load(projectId, status, term);
      });
    });
  }

  // Actions ---------------------------------------------------------------------------------

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.project()?.id ?? '';
    }
  }

  village(id: string | null): string {
    return id ? (this.villages().get(id) ?? '') : '';
  }

  resetFilters(): void {
    this.statusFilter.set('ACTIVE');
    this.genderFilter.set('');
    this.vulnerableOnly.set(false);
    this.search.reset();
  }

  onCreated(beneficiary: Beneficiary): void {
    this.creating.set(false);
    void this.router.navigate(['/tenant-workspace/modules/M08', beneficiary.id]);
  }

  submit(item: Intervention): void {
    this.act(item, this.api.submitIntervention(item.id), 'Intervention soumise pour validation.');
  }

  validate(item: Intervention): void {
    this.act(item, this.api.validateIntervention(item.id), 'Intervention validée.');
  }

  startReject(item: Intervention): void {
    this.rejectReason.reset();
    this.rejecting.set(item);
  }

  confirmReject(): void {
    const item = this.rejecting();
    const reason = this.rejectReason.value.trim();
    if (!item) return;
    if (reason.length < 5) {
      this.error.set('Expliquez le rejet en quelques mots : l’agent doit pouvoir corriger.');
      return;
    }
    this.act(item, this.api.rejectIntervention(item.id, reason), 'Intervention rejetée.');
  }

  // Chargement ------------------------------------------------------------------------------

  private load(projectId: string | null, status: string, term: string): void {
    this.loading.set(true);
    this.error.set('');
    const filters = {
      projectId,
      status,
      type: '',
      q: this.canSearchNames() ? term : '',
    };

    this.api
      .list(filters)
      .pipe(catchError((error: unknown) => this.fail(error, [] as Beneficiary[])))
      .subscribe((items) => {
        this.loading.set(false);
        this.beneficiaries.set(items);
      });

    if (this.canSeeStats()) {
      this.api
        .stats(projectId)
        .pipe(catchError(() => of(null)))
        .subscribe((stats) => this.stats.set(stats));
    }

    this.loadInterventions(projectId);
  }

  private loadInterventions(projectId: string | null): void {
    if (!this.canReadInterventions()) return;
    this.api
      .interventions(projectId)
      .pipe(catchError(() => of([] as Intervention[])))
      .subscribe((items) => this.interventions.set(items));
  }

  private act(
    item: Intervention,
    call$: ReturnType<BeneficiaryApiService['submitIntervention']>,
    message: string,
  ) {
    this.busyId.set(item.id);
    this.error.set('');
    this.success.set('');
    call$.subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.rejecting.set(null);
        this.success.set(message);
        this.interventions.update((items) =>
          items.map((current) =>
            current.id === updated.id ? { ...current, ...updated } : current,
          ),
        );
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private fail<T>(error: unknown, fallback: T) {
    this.loading.set(false);
    this.error.set(ApiError.from(error).message);
    return of(fallback);
  }
}

function isVulnerable(beneficiary: Beneficiary): boolean {
  return !!beneficiary.vulnerabilityCategory && beneficiary.vulnerabilityCategory !== 'NONE';
}
