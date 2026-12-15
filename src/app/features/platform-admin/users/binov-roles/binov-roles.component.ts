import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { BinovUserStore } from '../binov-user.store';
import { BINOV_PERMISSIONS, BINOV_ROLES, BINOV_ROLE_RULE } from '../binov-user.model';

@Component({
  selector: 'binov-roles',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, IconComponent],
  templateUrl: './binov-roles.component.html',
  styleUrls: ['../users.shared.scss', './binov-roles.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BinovRolesComponent {
  readonly store = inject(BinovUserStore);
  readonly roles = BINOV_ROLES;
  readonly permissions = BINOV_PERMISSIONS;
  readonly rule = BINOV_ROLE_RULE;
  constructor() {
    this.store.load();
  }
  count(roleId: string): number {
    return this.store
      .users()
      .filter((user) => user.state === 'active' && user.roleIds.some((id) => id === roleId)).length;
  }
  has(roleIndex: number, code: string): boolean {
    return (this.roles[roleIndex]?.permissions ?? []).includes(code);
  }
}
