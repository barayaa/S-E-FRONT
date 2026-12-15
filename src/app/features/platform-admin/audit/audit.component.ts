import { paginate } from '../../../shared/table/paginate';
import { TablePagerComponent } from '../../../shared/table/table-pager/table-pager.component';
import { ListToolsComponent } from '../../../shared/table/list-tools/list-tools.component';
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
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../shared/components/loading-state/loading-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { normalizeText } from '../users/binov-user.rules';
import {
  AUDIT_CATEGORIES,
  auditCsv,
  downloadAuditCsv,
  type AuditCategory,
  type AuditEntry,
} from './audit-entry';
import { CentralAuditStore } from './audit.store';
import { PlatformSettingsStore } from './platform-settings.store';

@Component({
  selector: 'binov-central-audit',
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
  templateUrl: './audit.component.html',
  styleUrls: ['../users/users.shared.scss', './audit.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CentralAuditComponent {
  readonly store = inject(CentralAuditStore);
  private readonly settings = inject(PlatformSettingsStore);
  readonly categories = AUDIT_CATEGORIES;
  readonly categoryKeys = Object.keys(AUDIT_CATEGORIES) as AuditCategory[];
  readonly timeZone = computed(() => this.settings.settings().timeZone);
  readonly dateTime = this.settings.dateTimeFormat;
  readonly page = signal(1);
  readonly newestFirst = signal(true);
  readonly selectedId = signal<string | null>(null);
  readonly pageSize = computed(() => this.settings.preferences().pageSize);
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    category: new FormControl<AuditCategory | ''>('', { nonNullable: true }),
    actor: new FormControl('', { nonNullable: true }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
  });
  private readonly values = toSignal(
    this.filters.valueChanges.pipe(startWith(this.filters.getRawValue())),
  );
  readonly actors = computed(() =>
    [...new Set(this.store.entries().map((entry) => entry.actor))].sort((a, b) =>
      a.localeCompare(b, 'fr'),
    ),
  );
  readonly filtered = computed(() => {
    const filter = this.values();
    const search = normalizeText(filter?.search ?? '');
    const from = filter?.from ?? '';
    const to = filter?.to ?? '';
    const rows = this.store
      .entries()
      .filter(
        (entry) =>
          (!filter?.category || entry.category === filter.category) &&
          (!filter?.actor || entry.actor === filter.actor) &&
          (!from || entry.date.slice(0, 10) >= from) &&
          (!to || entry.date.slice(0, 10) <= to) &&
          (!search ||
            normalizeText(
              `${entry.title} ${entry.detail} ${entry.object} ${entry.actor} ${AUDIT_CATEGORIES[entry.category]}`,
            ).includes(search)),
      );
    return this.newestFirst() ? rows : [...rows].reverse();
  });
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly pager = paginate(() =>
    this.reversed() ? [...this.filtered()].reverse() : this.filtered(),
  );
  readonly rows = this.pager.items;
  readonly selected = computed<AuditEntry | null>(
    () => this.store.entries().find((entry) => entry.id === this.selectedId()) ?? null,
  );
  readonly rangeInvalid = computed(() => {
    const v = this.values();
    return !!v?.from && !!v.to && v.from > v.to;
  });
  constructor() {
    this.store.load();
    this.filters.valueChanges.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(() => {
      this.page.set(1);
    });
  }
  keys(value: Readonly<Record<string, string>> | undefined): string[] {
    return Object.keys(value ?? {});
  }
  reset(): void {
    this.filters.reset();
  }
  export(): void {
    downloadAuditCsv('journal-audit-binov.csv', auditCsv(this.filtered()));
  }
}
