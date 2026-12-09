import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ProjectStore } from '../projects/project.store';
import { LOGICAL_FRAMEWORK_REPOSITORY } from '../logical-framework/logical-framework.repository';
import { INDICATOR_REPOSITORY } from '../indicators/indicator.repository';
import {
  ResultIndicatorLinks,
  type ResultIndicatorLink,
} from '../logical-framework/result-indicator-links';
import { structureOrdered } from '../projects/project-structure';
import { EXECUTION_REPOSITORY } from '../execution/execution.repository';
import type { LogicalFramework } from '../logical-framework/logical-framework.model';
import type { Indicator, Measurement } from '../indicators/indicator.model';
import type { ExecutionActivity } from '../execution/execution.model';
import { buildReportContent, scopeIndicatorIds, type ReportSources } from './reporting.analysis';
import { REPORTING_REPOSITORY } from './reporting.repository';
import type { GeneratedReport, ReportContent, ReportDraft, ReportPeriod } from './reporting.model';
interface Loaded {
  key: string;
  framework: LogicalFramework | null;
  indicators: readonly Indicator[];
  measurements: readonly Measurement[];
  activities: readonly ExecutionActivity[];
  links: readonly ResultIndicatorLink[];
  reports: readonly GeneratedReport[];
  notices: readonly string[];
}
@Injectable()
export class ReportingStore {
  readonly projects = inject(ProjectStore);
  readonly context = this.projects.context;
  private readonly repository = inject(REPORTING_REPOSITORY);
  private readonly frameworks = inject(LOGICAL_FRAMEWORK_REPOSITORY);
  private readonly indicatorRepository = inject(INDICATOR_REPOSITORY);
  private readonly executionRepository = inject(EXECUTION_REPOSITORY);
  private readonly resultLinks = inject(ResultIndicatorLinks);
  private readonly data = signal<Loaded | null>(null);
  readonly error = signal('');
  readonly access = computed(() => ({
    M02: this.context.can('module.M02.read'),
    M03: this.context.can('module.M03.read'),
    M05: this.context.can('module.M05.read'),
  }));
  readonly key = computed(() => {
    const access = this.access();
    return `${this.context.organization()?.id}/${this.context.activeProject()?.id}/${this.context.user()?.id}/${this.can('read')}${access.M02}${access.M03}${access.M05}`;
  });
  private readonly loaded = computed(() =>
    this.data()?.key === this.key() && this.can('read') ? this.data() : null,
  );
  readonly reports = computed(() => this.loaded()?.reports ?? []);
  readonly indicators = computed(() => this.loaded()?.indicators ?? []);
  readonly measurements = computed(() => this.loaded()?.measurements ?? []);
  readonly sources = computed<ReportSources | null>(() => {
    const data = this.loaded();
    const project = this.context.activeProject();
    return data && project
      ? {
          project: {
            name: project.name,
            startDate: project.startDate ?? '',
            endDate: project.endDate ?? '',
            currency: project.currency,
            budget: project.budget,
          },
          structure: project.structure ?? [],
          links: data.links,
          access: this.access(),
          framework: data.framework,
          indicators: data.indicators,
          measurements: data.measurements,
          activities: data.activities,
          notices: data.notices,
        }
      : null;
  });
  /** Éléments de structure du projet actif, dans l'ordre hiérarchique, pour le sélecteur de périmètre (vide : sélecteur masqué). */
  readonly scopeOptions = computed(() =>
    structureOrdered(this.context.activeProject()?.structure).map(({ node, depth }) => ({
      id: node.id,
      text: `${'\u00a0\u00a0\u00a0'.repeat(depth)}${node.code} · ${node.title}`,
    })),
  );
  can(action: string): boolean {
    return (
      this.projects.admin.can('module.M06.read') && this.projects.admin.can(`module.M06.${action}`)
    );
  }
  constructor() {
    effect(() => {
      this.key();
      untracked(() => this.refresh());
    });
  }
  refresh(): void {
    this.data.set(null);
    this.error.set('');
    const tenant = this.context.organization()?.id;
    const project = this.context.activeProject()?.id;
    if (!tenant || !project || !this.can('read')) return;
    const notices: string[] = [];
    const access = this.access();
    const loaded: Loaded = {
      key: this.key(),
      framework: null,
      indicators: [],
      measurements: [],
      activities: [],
      links: [],
      reports: [],
      notices,
    };
    const attempt = (allowed: boolean, label: string, load: () => void) => {
      if (!allowed) return;
      try {
        load();
      } catch (error: unknown) {
        notices.push(
          `${label} : ${error instanceof Error ? error.message : 'lecture impossible.'}`,
        );
      }
    };
    attempt(true, 'Rapports', () => {
      loaded.reports = this.repository.read();
    });
    attempt(access.M02, 'Cadre logique', () => {
      const versions = [...this.frameworks.read(tenant, project)].sort(
        (a, b) => b.version - a.version,
      );
      loaded.framework = versions.find((item) => item.status === 'approved') ?? versions[0] ?? null;
    });
    attempt(access.M02 || access.M03, 'Rattachements des indicateurs', () => {
      loaded.links = this.resultLinks.read(tenant, project);
    });
    attempt(access.M03, 'Indicateurs', () => {
      const result = this.indicatorRepository.read();
      loaded.indicators = result.indicators;
      loaded.measurements = result.measurements;
    });
    attempt(access.M05, 'Exécution', () => {
      loaded.activities = this.executionRepository.read();
    });
    this.data.set(loaded);
  }
  content(period: ReportPeriod, scopeId = ''): ReportContent | null {
    const sources = this.sources();
    return sources ? buildReportContent(sources, period, scopeId) : null;
  }
  /** Indicateurs du périmètre choisi (tous si aucun périmètre). */
  indicatorsIn(scopeId: string): readonly Indicator[] {
    const sources = this.sources();
    const ids = sources ? scopeIndicatorIds(sources, scopeId) : null;
    return ids ? this.indicators().filter((item) => ids.has(item.id)) : this.indicators();
  }
  save(input: ReportDraft): GeneratedReport {
    const result = this.repository.save(input);
    this.refresh();
    return result;
  }
}
