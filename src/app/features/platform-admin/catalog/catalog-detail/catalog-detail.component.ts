import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { CatalogStore } from '../catalog.store';
import {
  DEVELOPMENT_STATUS,
  MODULE_CATEGORY,
  PUBLICATION_STATUS,
  TECHNICAL_AVAILABILITY,
} from '../catalog-module.model';
import { publicationBlockers } from '../catalog.rules';

const SECTIONS = [
  { key: 'overview', label: 'Vue d’ensemble' },
  { key: 'availability', label: 'Version et disponibilité' },
  { key: 'dependencies', label: 'Dépendances' },
  { key: 'permissions', label: 'Permissions' },
  { key: 'history', label: 'Historique' },
] as const;
@Component({
  selector: 'binov-catalog-detail',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    NzButtonModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    LoadingStateComponent,
    EmptyStateComponent,
    IconComponent,
  ],
  templateUrl: './catalog-detail.component.html',
  styleUrl: './catalog-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogDetailComponent {
  readonly store = inject(CatalogStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly module = computed(() => this.store.find(this.params().get('id') ?? ''));
  readonly sections = SECTIONS;
  readonly section = computed(
    () => SECTIONS.find((item) => item.key === this.query().get('section'))?.key ?? 'overview',
  );
  readonly notice = computed(() => this.query().get('notice'));
  readonly categories = MODULE_CATEGORY;
  readonly development = DEVELOPMENT_STATUS;
  readonly availability = TECHNICAL_AVAILABILITY;
  readonly publication = PUBLICATION_STATUS;
  readonly blockers = computed(() => {
    const module = this.module();
    return module ? publicationBlockers(module, this.store.modules()) : [];
  });
  readonly dependents = computed(() =>
    this.store
      .modules()
      .filter((item) =>
        item.dependencies.some((dependency) => dependency.moduleId === this.module()?.id),
      ),
  );
  readonly sources = computed(() => this.interactionsFor('consumes'));
  readonly consumers = computed(() => this.interactionsFor('provides'));
  readonly paths = computed(() => {
    const root = this.module();
    if (!root) return [];
    const paths: string[] = [];
    const visit = (id: string, path: readonly string[]): void => {
      if (path.includes(id)) return;
      const module = this.store.find(id);
      if (!module) return;
      const next = [...path, id];
      if (next.length > 2)
        paths.push(next.map((key) => this.store.find(key)?.code ?? key).join(' vers '));
      for (const dependency of module.dependencies) visit(dependency.moduleId, next);
    };
    visit(root.id, []);
    return paths;
  });
  constructor() {
    this.store.load();
  }
  selectSection(key: (typeof SECTIONS)[number]['key']): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { section: key, notice: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
  private interactionsFor(direction: 'consumes' | 'provides') {
    const root = this.module();
    if (!root) return [];
    const result = this.store.modules().flatMap((owner) =>
      owner.interactions.flatMap((interaction) => {
        const direct = owner.id === root.id && interaction.direction === direction;
        const inverse = interaction.moduleId === root.id && interaction.direction !== direction;
        const target = this.store.find(direct ? interaction.moduleId : owner.id);
        return (direct || inverse) && target
          ? [{ target, description: interaction.description, validation: interaction.validation }]
          : [];
      }),
    );
    return [
      ...new Map(result.map((item) => [`${item.target.id}:${item.description}`, item])).values(),
    ];
  }
}
