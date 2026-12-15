import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import {
  CentralNotificationStore,
  NOTIFICATION_SEVERITIES,
  type NotificationSeverity,
} from '../notification.store';

@Component({
  selector: 'binov-central-notifications',
  standalone: true,
  imports: [
    RouterLink,
    NzButtonModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    IconComponent,
  ],
  templateUrl: './notifications.component.html',
  styleUrls: ['../../users/users.shared.scss', './notifications.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CentralNotificationsComponent {
  readonly store = inject(CentralNotificationStore);
  readonly severities = NOTIFICATION_SEVERITIES;
  readonly groups = computed(() =>
    (['critical', 'warning', 'info'] as NotificationSeverity[])
      .map((severity) => ({
        severity,
        items: this.store.visible().filter((item) => item.severity === severity),
      }))
      .filter((group) => group.items.length),
  );
  constructor() {
    this.store.load();
  }
}
