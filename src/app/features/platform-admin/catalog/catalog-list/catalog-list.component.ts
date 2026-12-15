import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { CatalogStore, filterCatalog } from '../catalog.store';
import {
  DEVELOPMENT_STATUS,
  PUBLICATION_STATUS,
  TECHNICAL_AVAILABILITY,
  DevelopmentStatus,
  ModuleCategory,
  PublicationStatus,
  TechnicalAvailability,
} from '../catalog-module.model';

@Component({
  selector: 'binov-catalog-list',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    IconComponent,
  ],
  templateUrl: './catalog-list.component.html',
  styleUrl: './catalog-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogListComponent {
  readonly store = inject(CatalogStore);
  readonly development = DEVELOPMENT_STATUS;
  readonly publication = PUBLICATION_STATUS;
  readonly availability = TECHNICAL_AVAILABILITY;
  readonly developmentKeys = Object.keys(DEVELOPMENT_STATUS) as DevelopmentStatus[];
  readonly publicationKeys = Object.keys(PUBLICATION_STATUS) as PublicationStatus[];
  readonly availabilityKeys = Object.keys(TECHNICAL_AVAILABILITY) as TechnicalAvailability[];
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    category: new FormControl<ModuleCategory | ''>('', { nonNullable: true }),
    development: new FormControl<DevelopmentStatus | ''>('', { nonNullable: true }),
    publication: new FormControl<PublicationStatus | ''>('', { nonNullable: true }),
    availability: new FormControl<TechnicalAvailability | ''>('', { nonNullable: true }),
  });
  private readonly values = toSignal(
    this.filters.valueChanges.pipe(startWith(this.filters.getRawValue())),
  );
  readonly filtered = computed(() => {
    const values = this.values();
    return filterCatalog(
      this.store.modules(),
      {
        search: values?.search ?? '',
        category: values?.category ?? '',
        development: values?.development ?? '',
        publication: values?.publication ?? '',
        availability: values?.availability ?? '',
      },
      this.store.commercial.mode,
    );
  });
  readonly groups = computed(() =>
    [
      {
        key: 'base',
        title: 'Modules de base',
        description: 'Le noyau fonctionnel du suivi-évaluation.',
        modules: this.filtered().filter((item) => item.category === 'base'),
      },
      {
        key: 'complementary',
        title: 'Modules complémentaires',
        description: 'Des capacités spécialisées pour enrichir le noyau.',
        modules: this.filtered().filter((item) => item.category === 'complementary'),
      },
    ].filter((group) => group.modules.length),
  );
  constructor() {
    this.store.load();
  }
  reset(): void {
    this.filters.reset();
  }
}
