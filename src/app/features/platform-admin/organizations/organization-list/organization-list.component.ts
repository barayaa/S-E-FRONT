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
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { OrganizationStore, filterOrganizations } from '../organization.store';
import {
  ORGANIZATION_STATUS,
  LICENSE_STATUS,
  ORGANIZATION_TYPES,
  OrganizationStatus,
  OrganizationType,
  LicenseStatus,
} from '../organization.model';

@Component({
  selector: 'binov-organization-list',
  standalone: true,
  imports: [
    TablePagerComponent,
    ListToolsComponent,
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    NzDropdownModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    IconComponent,
  ],
  templateUrl: './organization-list.component.html',
  styleUrl: './organization-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationListComponent {
  readonly store = inject(OrganizationStore);
  readonly statuses = ORGANIZATION_STATUS;
  readonly licenses = LICENSE_STATUS;
  readonly types = ORGANIZATION_TYPES;
  readonly statusKeys = Object.keys(ORGANIZATION_STATUS) as OrganizationStatus[];
  readonly licenseKeys = Object.keys(LICENSE_STATUS) as LicenseStatus[];
  readonly page = signal(1);
  readonly pageSize = 10;
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl<OrganizationStatus | ''>('', { nonNullable: true }),
    type: new FormControl<OrganizationType | ''>('', { nonNullable: true }),
    license: new FormControl<LicenseStatus | ''>('', { nonNullable: true }),
  });
  private readonly values = toSignal(
    this.filters.valueChanges.pipe(startWith(this.filters.getRawValue())),
  );
  readonly filtered = computed(() => {
    const values = this.values();
    return filterOrganizations(this.store.organizations(), {
      search: values?.search ?? '',
      status: values?.status ?? '',
      type: values?.type ?? '',
      license: values?.license ?? '',
    });
  });
  readonly shownPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.filtered().length / this.pageSize))),
  );
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly pager = paginate(() =>
    this.reversed() ? [...this.filtered()].reverse() : this.filtered(),
  );
  readonly rows = this.pager.items;
  constructor() {
    this.filters.valueChanges
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.page.set(1));
    this.store.load();
  }
  reset(): void {
    this.filters.reset();
  }
}
