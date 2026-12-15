import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { ListToolsComponent } from '../../../../shared/table/list-tools/list-tools.component';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { OrganizationStore } from '../../organizations/organization.store';
import { LicenseStore } from '../license.store';
import { LICENSE_STATUSES, LicenseStatus } from '../license.model';

@Component({
  selector: 'binov-license-list',
  standalone: true,
  imports: [
    TablePagerComponent,
    ListToolsComponent,
    DatePipe,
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
  templateUrl: './license-list.component.html',
  styleUrl: './license-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicenseListComponent {
  readonly store = inject(LicenseStore);
  readonly organizations = inject(OrganizationStore);
  readonly statuses = LICENSE_STATUSES;
  readonly statusKeys = Object.keys(LICENSE_STATUSES) as LicenseStatus[];
  readonly page = signal(1);
  readonly pageSize = 10;
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl<LicenseStatus | ''>(
      inject(ActivatedRoute).snapshot.queryParamMap.get('status') === 'expiring' ? 'expiring' : '',
      { nonNullable: true },
    ),
    organizationId: new FormControl('', { nonNullable: true }),
  });
  private readonly values = toSignal(
    this.filters.valueChanges.pipe(startWith(this.filters.getRawValue())),
  );
  readonly filtered = computed(() => {
    const filter = this.values();
    const normalize = (value: string): string =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('fr')
        .trim();
    const search = normalize(filter?.search ?? '');
    return this.store
      .licenses()
      .filter(
        (item) =>
          (!filter?.status || this.store.status(item) === filter.status) &&
          (!filter?.organizationId || item.organizationId === filter.organizationId) &&
          (!search ||
            normalize(
              `${item.id} ${item.organizationId} ${this.organizations.find(item.organizationId)?.name ?? ''}`,
            ).includes(search)),
      );
  });
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly pager = paginate(() =>
    this.reversed() ? [...this.filtered()].reverse() : this.filtered(),
  );
  readonly rows = this.pager.items;
  constructor() {
    this.organizations.load();
    this.store.load();
    this.filters.valueChanges
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.page.set(1));
  }
  reset(): void {
    this.filters.reset();
  }
  refresh(): void {
    this.organizations.load(true);
    this.store.load(true);
  }
}
