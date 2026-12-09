import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { IconComponent } from '../icon/icon.component';
@Component({
  selector: 'binov-header',
  standalone: true,
  imports: [RouterLink, NzDropdownModule, NzMenuModule, IconComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  readonly breadcrumb = input('Tableau de bord');
  readonly menuOpen = input(false);
  readonly openMenu = output<void>();
  readonly signOut = output<void>();
}
