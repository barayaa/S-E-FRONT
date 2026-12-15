import { paginate } from '../../../shared/table/paginate';
import { TablePagerComponent } from '../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../shared/table/page-size/page-size.component';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../shared/components/loading-state/loading-state.component';
import { PLATFORM_DEMO } from './dashboard.data';
import { CatalogStore } from '../catalog/catalog.store';
import { OrganizationStore } from '../organizations/organization.store';
import { ORGANIZATION_STATUS } from '../organizations/organization.model';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'binov-dashboard',
  standalone: true,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    DatePipe,
    RouterLink,
    NzButtonModule,
    IconComponent,
    PageHeaderComponent,
    StatCardComponent,
    StatusBadgeComponent,
    LoadingStateComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  readonly organizationPager = paginate(() => this.organizations());
  readonly store = inject(OrganizationStore);
  readonly catalog = inject(CatalogStore);
  readonly licenses = this.store.licenseStore;
  readonly demo = computed(() => {
    const summary = this.store.summary();
    const month = new Date().toISOString().slice(0, 7);
    return {
      ...PLATFORM_DEMO,
      modules: this.catalog.summary(),
      organizations: {
        ...summary,
        newThisMonth: this.store.organizations().filter((org) => org.createdAt.startsWith(month))
          .length,
      },
      licenses: {
        active: this.licenses.summary().active,
        expiringWithin30Days: this.licenses.summary().expiring,
      },
      provisioning: { running: summary.running, failed: summary.failed },
    };
  });
  readonly organizations = computed(() =>
    this.store
      .organizations()
      .slice(0, 5)
      .map((org) => ({
        ...org,
        code: org.id,
        initials: org.name.slice(0, 2).toUpperCase(),
        date: org.createdAt,
        status: ORGANIZATION_STATUS[org.status].label,
        tone: ORGANIZATION_STATUS[org.status].tone,
        color: 'blue',
      })),
  );
  readonly activity = computed(() =>
    this.store
      .organizations()
      .flatMap((org) =>
        org.history.map((event) => ({
          ...event,
          organizationId: org.id,
          detail: org.name + ' · ' + event.detail,
        })),
      )
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4),
  );
  readonly failedOrganization = computed(() =>
    this.store.organizations().find((org) => org.provisioning === 'failed'),
  );
  readonly history = computed(() => {
    const organizations = this.store.organizations();
    const latest = organizations[0]?.createdAt ?? '2026-11-30';
    const end = new Date(latest);
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 5 + index, 1));
      const next = new Date(
        Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1),
      ).toISOString();
      return {
        month: date.toLocaleDateString('fr-FR', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        }),
        total: organizations.filter((org) => org.createdAt < next).length,
      };
    });
  });
  constructor() {
    this.store.load();
    this.catalog.load();
  }
  readonly loading = computed(
    () => this.store.loading() || this.catalog.loading() || this.licenses.loading(),
  );
  private readonly refreshRequested = signal(false);
  readonly refreshed = computed(
    () =>
      this.refreshRequested() &&
      !this.loading() &&
      !this.store.error() &&
      !this.catalog.error() &&
      !this.licenses.error(),
  );
  readonly range = signal<3 | 6>(6);
  readonly chartMaximum = computed(() =>
    Math.max(60, Math.ceil(this.demo().organizations.total / 60) * 60),
  );
  readonly chartTicks = computed(() =>
    [0, 1, 2, 3].map((tick) => (tick * this.chartMaximum()) / 3),
  );
  readonly series = computed(() => this.history().slice(-this.range()));
  readonly points = computed(() =>
    this.series().map((item, index, array) => ({
      ...item,
      x: 48 + index * (550 / (array.length - 1)),
      y: 180 - (item.total / this.chartMaximum()) * 140,
    })),
  );
  readonly line = computed(() => {
    const points = this.points();
    return points
      .map((point, index) => {
        const prev = points[index - 1];
        return prev
          ? `C${(prev.x + point.x) / 2},${prev.y} ${(prev.x + point.x) / 2},${point.y} ${point.x},${point.y}`
          : `M${point.x},${point.y}`;
      })
      .join(' ');
  });
  readonly area = computed(() => `${this.line()} L598,180 L48,180 Z`);
  readonly growth = computed(
    () => this.demo().organizations.total - (this.series()[0]?.total ?? 0),
  );
  refresh(): void {
    if (this.loading()) return;
    this.refreshRequested.set(true);
    this.store.load(true);
    this.catalog.load(true);
    this.licenses.load(true);
  }
}
