import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, of, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  FORMAT_CODES,
  REPORT_FORMATS,
  REPORT_TYPES,
  REPORT_TYPE_CODES,
  WORKFLOW_LABELS,
  WORKFLOW_STEPS,
  workflowOf,
  type ReportFormat,
  type ReportJob,
  type ReportShare,
  type ReportType,
  type ReportWorkflow,
} from '../reporting-api.model';
import { ReportingApiService } from '../reporting-api.service';

type Filter = 'all' | 'mine-to-do' | 'published';
type Decision = 'submit' | 'approve' | 'reject';

/**
 * Rapports : extraction générée par le serveur (PDF, Excel, CSV), puis circuit
 * brouillon → revue → approbation → publication, et partage nominatif en lecture.
 */
@Component({
  selector: 'binov-reports',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzButtonModule, NzInputModule],
  templateUrl: './reports.component.html',
  styleUrls: ['../../workspace-common.scss', './reports.scss'],
})
export class ReportsComponent {
  /** Projet courant : proposé par défaut à la génération et utilisé pour le partage. */
  readonly projectId = input<string | null>(null);

  private readonly api = inject(ReportingApiService);
  readonly session = inject(AuthSessionService);
  private readonly details = inject(ProjectDetailsService);
  readonly context = inject(TenantWorkspaceContext);

  readonly types = REPORT_TYPES;
  readonly typeCodes = REPORT_TYPE_CODES;
  readonly formats = REPORT_FORMATS;
  readonly formatCodes = FORMAT_CODES;
  readonly workflow = WORKFLOW_LABELS;
  readonly steps = WORKFLOW_STEPS;
  readonly workflowOf = workflowOf;

  readonly reports = signal<readonly ReportJob[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly filter = signal<Filter>('all');
  readonly creating = signal(false);
  readonly selected = signal<ReportJob | null>(null);
  readonly decision = signal<Decision | null>(null);
  readonly shares = signal<readonly ReportShare[]>([]);
  readonly team = signal<readonly ApiTeamMember[]>([]);

  readonly form = new FormGroup({
    type: new FormControl<ReportType>('INDICATORS', { nonNullable: true }),
    projectId: new FormControl('', { nonNullable: true }),
    format: new FormControl<ReportFormat>('PDF', { nonNullable: true }),
    periodStart: new FormControl('', { nonNullable: true }),
    periodEnd: new FormControl('', { nonNullable: true }),
  });

  readonly comment = new FormControl('', { nonNullable: true });

  readonly shareForm = new FormGroup({
    userId: new FormControl('', { nonNullable: true }),
    expiresOn: new FormControl('', { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
  });

  readonly canCreate = computed(() => this.session.has('report:create'));
  readonly canPublish = computed(() => this.session.has('report:publish'));

  readonly counts = computed(() => {
    const reports = this.reports();
    return {
      all: reports.length,
      'mine-to-do': reports.filter((report) => this.toDo(report)).length,
      published: reports.filter((report) => report.workflowStatus === 'PUBLISHED').length,
    };
  });

  readonly rows = computed(() =>
    this.reports().filter((report) => {
      switch (this.filter()) {
        case 'mine-to-do':
          return this.toDo(report);
        case 'published':
          return report.workflowStatus === 'PUBLISHED';
        default:
          return true;
      }
    }),
  );

  readonly sharableMembers = computed(() => {
    const active = new Set(
      this.shares()
        .filter((share) => !share.revokedAt)
        .map((share) => share.targetUserId),
    );
    return this.team().filter(
      (member) => !active.has(member.userId) && member.userId !== this.context.user()?.id,
    );
  });

  constructor() {
    this.load();
  }

  typeLabel(type: string): string {
    return this.types[type as ReportType]?.label ?? type;
  }

  projectLabel(id: string | null): string {
    if (!id) return 'Toute l’organisation';
    const project = this.context.projects().find((item) => item.id === id);
    return project ? `${project.code} · ${project.name}` : 'Projet hors de votre périmètre';
  }

  person(id: string | null): string {
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}` : 'Membre';
  }

  date(value: string | null): string {
    return value ? value.slice(0, 10).split('-').reverse().join('/') : '—';
  }

  stepIndex(report: ReportJob): number {
    return this.steps.indexOf(
      report.workflowStatus === 'REJECTED' ? 'DRAFT' : report.workflowStatus,
    );
  }

  /** Ce qui attend une action de ma part, selon mes droits. */
  toDo(report: ReportJob): boolean {
    if (report.status === 'FAILED') return false;
    const status = report.workflowStatus;
    if (this.canPublish() && (status === 'IN_REVIEW' || status === 'APPROVED')) return true;
    return this.canCreate() && (status === 'DRAFT' || status === 'REJECTED');
  }

  // Génération ------------------------------------------------------------------------------

  openCreate(): void {
    this.form.reset({ type: 'INDICATORS', format: 'PDF', projectId: this.projectId() ?? '' });
    this.error.set('');
    this.creating.set(true);
  }

  generate(): void {
    const request = this.form.getRawValue();
    if (request.periodStart && request.periodEnd && request.periodEnd < request.periodStart) {
      this.error.set('La fin de période doit être après le début.');
      return;
    }
    this.run(this.api.generate(request), (report) => {
      this.creating.set(false);
      if (report.status === 'FAILED') {
        this.error.set('La génération a échoué. Réessayez ou changez de format.');
        return;
      }
      this.open(report);
    });
  }

  // Fiche -----------------------------------------------------------------------------------

  open(report: ReportJob): void {
    this.selected.set(report);
    this.decision.set(null);
    this.error.set('');
    this.shares.set([]);
    this.team.set([]);
    this.api
      .shares(report.id)
      .pipe(catchError(() => of([] as ReportShare[])))
      .subscribe((shares) => this.shares.set(shares));
    if (report.projectId) {
      this.details
        .getTeam(report.projectId)
        .pipe(catchError(() => of([] as ApiTeamMember[])))
        .subscribe((team) => this.team.set(team));
    }
  }

  download(report: ReportJob): void {
    this.api.download(report.id).subscribe({
      next: (blob) => save(blob, this.fileName(report)),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  openDecision(decision: Decision): void {
    this.comment.reset();
    this.error.set('');
    this.decision.set(decision);
  }

  confirmDecision(): void {
    const report = this.selected();
    const decision = this.decision();
    if (!report || !decision) return;

    const comment = this.comment.value;
    if (decision === 'reject' && comment.trim().length < 5) {
      this.error.set('Expliquez ce qui doit être repris.');
      return;
    }

    const calls: Record<Decision, () => Observable<ReportJob>> = {
      submit: () => this.api.submit(report.id, comment),
      approve: () => this.api.approve(report.id, comment),
      reject: () => this.api.reject(report.id, comment),
    };
    this.run(calls[decision](), (updated) => this.open(updated));
  }

  publish(report: ReportJob): void {
    this.run(this.api.publish(report.id), (updated) => this.open(updated));
  }

  share(report: ReportJob): void {
    const { userId, expiresOn, note } = this.shareForm.getRawValue();
    if (!userId) return;
    this.busy.set(true);
    this.api.share(report.id, userId, expiresOn, note).subscribe({
      next: (share) => {
        this.busy.set(false);
        this.shares.update((items) => [share, ...items]);
        this.shareForm.reset();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  revoke(report: ReportJob, share: ReportShare): void {
    this.api.revokeShare(report.id, share.id).subscribe({
      next: (updated) =>
        this.shares.update((items) =>
          items.map((item) => (item.id === updated.id ? updated : item)),
        ),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  // Interne -----------------------------------------------------------------------------------

  private fileName(report: ReportJob): string {
    const extension = report.fileName?.split('.').pop() ?? report.format.toLowerCase();
    const label = this.typeLabel(report.type)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    return `rapport-${label}-${report.createdAt.slice(0, 10)}.${extension}`;
  }

  private load(): void {
    this.loading.set(true);
    this.api.reports().subscribe({
      next: (reports) => {
        this.loading.set(false);
        this.reports.set(reports);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private run(call$: Observable<ReportJob>, after: (report: ReportJob) => void): void {
    this.busy.set(true);
    this.error.set('');
    call$.subscribe({
      next: (report) => {
        this.busy.set(false);
        this.reports.update((items) =>
          items.some((item) => item.id === report.id)
            ? items.map((item) => (item.id === report.id ? report : item))
            : [report, ...items],
        );
        after(report);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

function save(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
