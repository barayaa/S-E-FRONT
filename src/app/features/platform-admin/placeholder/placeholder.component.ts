import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
@Component({
  selector: 'binov-placeholder',
  standalone: true,
  imports: [PageHeaderComponent, EmptyStateComponent, RouterLink, NzButtonModule],
  template:
    '<binov-page-header [title]="title" description="Administration centrale BINOV" /><binov-empty-state title="Un espace en préparation" [description]="description"><a nz-button routerLink="/platform-admin">Revenir au tableau de bord</a></binov-empty-state>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceholderComponent {
  private readonly route = inject(ActivatedRoute);
  readonly title = String(this.route.snapshot.data['breadcrumb']);
  readonly description = String(this.route.snapshot.data['description']);
}
