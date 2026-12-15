import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { NotificationInboxService } from '../../../../core/services/notification-inbox.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';

/** Page « Mes notifications » : les 50 dernières étapes qui vous concernent. */
@Component({
  selector: 'binov-tenant-notifications',
  standalone: true,
  imports: [DisplayDatePipe, NzButtonModule, PageHeaderComponent],
  template: `
    <binov-page-header
      title="Mes notifications"
      description="Les étapes des circuits de validation qui vous concernent."
    />
    <section class="panel">
      <div class="inbox-head">
        <span>
          {{ inbox.unreadCount() ? inbox.unreadCount() + ' non lue(s)' : 'Vous êtes à jour' }}
        </span>
        @if (inbox.unreadCount()) {
          <button nz-button nzType="link" type="button" (click)="inbox.markAllRead()">
            Tout marquer comme lu
          </button>
        }
      </div>
      <ol class="history">
        @for (item of inbox.items(); track item.id) {
          <li [class.unread]="!item.readAt">
            <strong>{{ item.title }}</strong>
            @if (item.body) {
              <p>{{ item.body }}</p>
            }
            <time>
              {{
                item.createdAt | displayDate: context.dateFormat() + ' à HH:mm' : context.timezone()
              }}
              @if (item.actorName) {
                · par {{ item.actorName }}
              }
            </time>
            <div class="row-actions">
              @if (item.link) {
                <button nz-button nzType="link" type="button" (click)="inbox.open(item)">
                  Ouvrir
                </button>
              }
              @if (!item.readAt) {
                <button nz-button nzType="link" type="button" (click)="inbox.markRead(item)">
                  Marquer comme lue
                </button>
              } @else {
                <span>Lue</span>
              }
            </div>
          </li>
        } @empty {
          <li class="empty">
            {{ inbox.loading() ? 'Chargement…' : 'Aucune notification pour le moment.' }}
          </li>
        }
      </ol>
    </section>
  `,
  styleUrl: '../tenant-administration.scss',
  styles: `
    .inbox-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
      font-size: 13px;
      color: #475569;
    }

    li.unread strong::before {
      content: '';
      display: inline-block;
      width: 8px;
      height: 8px;
      margin-right: 8px;
      border-radius: 50%;
      background: #1f5fd6;
      vertical-align: middle;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TenantNotificationsComponent implements OnInit {
  readonly inbox = inject(NotificationInboxService);
  readonly context = inject(TenantWorkspaceContext);

  ngOnInit(): void {
    this.inbox.load();
  }
}
