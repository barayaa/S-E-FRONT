import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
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
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  FORM_STATUSES,
  SUBMISSION_STATUSES,
  type FormItem,
  type SubmissionItem,
  type SubmissionStatus,
} from '../collection-api.model';
import { CollectionApiService } from '../collection-api.service';
import { CollectionImportComponent } from '../collection-import/collection-import.component';
import { ConnectorsPanelComponent } from '../connectors-panel/connectors-panel.component';

type View = 'forms' | 'submissions';
type SubmissionFilter = SubmissionStatus | 'todo' | 'all';

/** Formulaires du projet et collectes reçues, avec ce qui attend une décision. */
@Component({
  selector: 'binov-collection-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    IconComponent,
    PageHeaderComponent,
    CollectionImportComponent,
    ConnectorsPanelComponent,
  ],
  templateUrl: './collection-page.component.html',
  styleUrl: './collection-page.scss',
})
export class CollectionPageComponent {
  readonly rowPager = paginate(() => this.rows());
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(CollectionApiService);
  private readonly details = inject(ProjectDetailsService);
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);

  readonly formStatuses = FORM_STATUSES;
  readonly submissionStatuses = SUBMISSION_STATUSES;
  readonly statusCodes = Object.keys(SUBMISSION_STATUSES) as SubmissionStatus[];

  readonly forms = signal<readonly FormItem[]>([]);
  readonly submissions = signal<readonly SubmissionItem[]>([]);
  readonly team = signal<readonly ApiTeamMember[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly creating = signal(false);
  readonly importing = signal(false);
  /** Panneau des connecteurs KoboToolbox / ODK Central (B43). */
  readonly connecting = signal(false);

  readonly view = signal<View>('forms');
  readonly filter = signal<SubmissionFilter>('todo');
  readonly formFilter = signal('');

  readonly createForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(80)],
    }),
    description: new FormControl('', { nonNullable: true }),
  });

  readonly project = computed(() => this.context.activeProject());

  readonly canCreateForm = computed(() => this.session.has('form:create'));
  readonly canImport = computed(() => this.session.has('import:collections'));
  readonly canDesign = computed(() => this.session.has('form:update'));
  readonly canCollect = computed(() => this.session.has('submission:create'));
  /** B41 : un agent lit ses propres collectes (le serveur filtre). */
  readonly canReadSubmissions = computed(
    () => this.session.has('submission:read') || this.session.has('submission:read_own'),
  );
  readonly canVerify = computed(() => this.session.has('submission:validate_supervisor'));
  readonly canValidate = computed(() => this.session.has('submission:validate'));

  /** Ce qui attend l'utilisateur dépend de son rôle dans le circuit de validation. */
  readonly todoStatuses = computed<readonly SubmissionStatus[]>(() => {
    const statuses: SubmissionStatus[] = [];
    if (this.canVerify()) statuses.push('SOUMISE');
    if (this.canValidate()) statuses.push('VALIDEE_SUPERVISEUR');
    if (!statuses.length) statuses.push('A_CORRIGER', 'REJETEE', 'DRAFT');
    return statuses;
  });

  readonly summary = computed(() => {
    const submissions = this.submissions();
    const count = (status: SubmissionStatus) =>
      submissions.filter((s) => s.status === status).length;
    return {
      active: this.forms().filter((form) => form.status === 'ACTIVE').length,
      drafts: this.forms().filter((form) => form.status === 'DRAFT').length,
      total: submissions.length,
      toVerify: count('SOUMISE'),
      toValidate: count('VALIDEE_SUPERVISEUR'),
      validated: count('VALIDEE'),
      toFix: count('A_CORRIGER') + count('REJETEE'),
    };
  });

  readonly todoCount = computed(() => {
    const statuses = this.todoStatuses();
    return this.submissions().filter((item) => statuses.includes(item.status)).length;
  });

  readonly perForm = computed(() => {
    const counts = new Map<string, number>();
    for (const item of this.submissions())
      counts.set(item.formId, (counts.get(item.formId) ?? 0) + 1);
    return counts;
  });

  readonly sortedForms = computed(() => {
    const rank: Record<FormItem['status'], number> = {
      ACTIVE: 0,
      DRAFT: 1,
      EXPIRED: 2,
      ARCHIVED: 3,
    };
    return [...this.forms()].sort(
      (a, b) => rank[a.status] - rank[b.status] || a.title.localeCompare(b.title),
    );
  });

  readonly rows = computed(() => {
    const filter = this.filter();
    const todo = this.todoStatuses();
    return this.submissions()
      .filter((item) => !this.formFilter() || item.formId === this.formFilter())
      .filter((item) =>
        filter === 'all'
          ? true
          : filter === 'todo'
            ? todo.includes(item.status)
            : item.status === filter,
      )
      .sort((a, b) => (b.submittedAt ?? b.createdAt).localeCompare(a.submittedAt ?? a.createdAt));
  });

  readonly statusCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const item of this.submissions()) counts[item.status] = (counts[item.status] ?? 0) + 1;
    return counts;
  });

  constructor() {
    effect(() => {
      const projectId = this.project()?.id;
      untracked(() => this.load(projectId));
    });

    // Le code est proposé à partir du titre tant que l'utilisateur ne l'a pas modifié.
    this.createForm.controls.title.valueChanges.subscribe((title) => {
      const code = this.createForm.controls.code;
      if (!code.dirty) code.setValue(codeOf(title));
    });
  }

  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.context.selectProject(select.value)) {
      select.value = this.project()?.id ?? '';
    }
  }

  formTitle(id: string): string {
    return this.forms().find((form) => form.id === id)?.title ?? 'Formulaire';
  }

  person(id: string | null): string {
    if (!id) return 'Agent non désigné';
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}` : 'Membre hors équipe';
  }

  showSubmissions(formId: string): void {
    this.formFilter.set(formId);
    this.filter.set('all');
    this.view.set('submissions');
  }

  openCreate(): void {
    this.createForm.reset();
    this.error.set('');
    this.creating.set(true);
  }

  create(): void {
    const project = this.project();
    this.createForm.markAllAsTouched();
    if (!project || this.createForm.invalid) return;

    const { title, code, description } = this.createForm.getRawValue();
    this.busy.set(true);
    this.api.createForm(project.id, code, title, description).subscribe({
      next: (form) => {
        this.busy.set(false);
        this.creating.set(false);
        void this.router.navigate(['/tenant-workspace/modules/M04/formulaires', form.id]);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  /** Après un import : les nouvelles collectes apparaissent dans la liste. */
  reload(): void {
    this.load(this.project()?.id);
  }

  private load(projectId: string | undefined): void {
    this.forms.set([]);
    this.submissions.set([]);
    if (!projectId) return;

    this.loading.set(true);
    this.error.set('');
    const submissions$ = this.canReadSubmissions()
      ? this.api.submissions(projectId).pipe(catchError(() => of([] as SubmissionItem[])))
      : of([] as SubmissionItem[]);

    forkJoin({
      forms: this.api.forms(projectId),
      submissions: submissions$,
      team: this.details.getTeam(projectId).pipe(catchError(() => of([] as ApiTeamMember[]))),
    }).subscribe({
      next: ({ forms, submissions, team }) => {
        this.loading.set(false);
        this.forms.set(forms);
        this.submissions.set(submissions);
        this.team.set(team);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

/** « Enquête de base ménages » → ENQUETE-BASE-MENAGES. */
function codeOf(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}
