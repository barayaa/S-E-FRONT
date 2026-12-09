import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { TenantAdministrationStore } from './tenant-administration.store';
@Component({
  selector: 'binov-tenant-notifications',
  standalone: true,
  imports: [DisplayDatePipe, RouterLink, NzButtonModule, PageHeaderComponent],
  template: ` <binov-page-header
      title="Notifications"
      description="Les changements récents de votre espace."
    />
    <section class="panel">
      <ol class="history">
        @for (item of store.notifications(); track item.id) {
          <li>
            <strong>{{ item.title }}</strong>
            <p>{{ item.description }}</p>
            <time>{{
              item.date
                | displayDate: store.context.dateFormat() + ' à HH:mm' : store.context.timezone()
            }}</time>
            <div class="row-actions">
              <a
                [routerLink]="['/tenant-workspace', item.path]"
                (click)="store.readNotification(item.id)"
                >Consulter</a
              >
              @if (!item.read) {
                <button class="text-action" (click)="store.readNotification(item.id)">
                  Marquer comme lue
                </button>
              } @else {
                <span>Lue</span>
              }
            </div>
          </li>
        } @empty {
          <li class="empty">Aucune nouvelle notification.</li>
        }
      </ol>
    </section>`,
  styleUrl: './tenant-administration.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TenantNotificationsComponent {
  readonly store = inject(TenantAdministrationStore);
}
