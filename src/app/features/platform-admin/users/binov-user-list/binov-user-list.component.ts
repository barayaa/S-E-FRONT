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
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { BinovUserStore } from '../binov-user.store';
import {
  BINOV_ROLES,
  BINOV_USER_STATE,
  roleName,
  type BinovRoleId,
  type BinovUserState,
} from '../binov-user.model';
import { normalizeText } from '../binov-user.rules';

@Component({
  selector: 'binov-user-list',
  standalone: true,
  imports: [
    TablePagerComponent,
    ListToolsComponent,
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    IconComponent,
    DisplayDatePipe,
  ],
  templateUrl: './binov-user-list.component.html',
  styleUrl: '../users.shared.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BinovUserListComponent {
  readonly store = inject(BinovUserStore);
  readonly states = BINOV_USER_STATE;
  readonly roles = BINOV_ROLES;
  readonly roleName = roleName;
  readonly pageSize = 10;
  readonly page = signal(1);
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    state: new FormControl<BinovUserState | ''>('', { nonNullable: true }),
    role: new FormControl<BinovRoleId | ''>('', { nonNullable: true }),
  });
  private readonly values = toSignal(
    this.filters.valueChanges.pipe(startWith(this.filters.getRawValue())),
  );
  readonly filtered = computed(() => {
    const filter = this.values();
    const search = normalizeText(filter?.search ?? '');
    return this.store
      .users()
      .filter(
        (user) =>
          (!filter?.state || user.state === filter.state) &&
          (!filter?.role || user.roleIds.includes(filter.role)) &&
          (!search ||
            normalizeText(
              `${user.name} ${user.email} ${user.id} ${user.roleIds.map(roleName).join(' ')}`,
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
    this.filters.valueChanges
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.page.set(1));
  }
  reset(): void {
    this.filters.reset();
  }
}
