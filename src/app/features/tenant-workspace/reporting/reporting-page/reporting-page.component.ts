import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { AnalysisComponent } from '../analysis/analysis.component';
import type { AnalysisFilter } from '../reporting-api.model';
import { ReportsComponent } from '../reports/reports.component';

type View = 'analysis' | 'reports';
type Scope = 'project' | 'all';

/** Analyse consolidée et rapports (M06). */
@Component({
  selector: 'binov-reporting-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, AnalysisComponent, ReportsComponent],
  templateUrl: './reporting-page.component.html',
  styleUrls: ['../../workspace-common.scss', './reporting-page.scss'],
})
export class ReportingPageComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly session = inject(AuthSessionService);

  readonly canReadReports = computed(() => this.session.has('report:read'));
  readonly view = signal<View>('analysis');
  readonly scope = signal<Scope>('project');
  readonly from = signal('');
  readonly to = signal('');

  readonly project = computed(() => this.context.activeProject());

  /** Sans projet choisi, l'analyse porte sur tout le périmètre de l'utilisateur. */
  readonly filter = computed<AnalysisFilter>(() => {
    const project = this.project();
    const single = this.scope() === 'project' && project;
    return {
      projectIds: single ? [project.id] : [],
      from: this.from(),
      to: this.to(),
    };
  });

  readonly scopeLabel = computed(() => {
    const project = this.project();
    if (this.scope() === 'project' && project) return `${project.code} · ${project.name}`;
    return `Tous mes projets (${this.context.projects().length})`;
  });

  chooseProject(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'all') {
      this.scope.set('all');
      return;
    }
    this.scope.set('project');
    this.context.selectProject(value);
  }

  setPeriod(edge: 'from' | 'to', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (edge === 'from') this.from.set(value);
    else this.to.set(value);
  }

  clearPeriod(): void {
    this.from.set('');
    this.to.set('');
  }
}
