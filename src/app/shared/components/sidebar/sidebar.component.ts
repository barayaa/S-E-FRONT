import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { BrandComponent } from '../brand/brand.component';
import { IconComponent } from '../icon/icon.component';
import type { IconName } from '../icon/icon.component';
export interface NavigationGroup {
  readonly label: string;
  readonly items: readonly {
    readonly label: string;
    readonly path: string;
    readonly icon: IconName;
    readonly exact?: boolean;
    /** Pastille (ex. nombre de choses à valider) ; masquée si 0. */
    readonly badge?: number;
  }[];
}
@Component({
  selector: 'binov-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, BrandComponent, IconComponent, CdkTrapFocus],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
  host: { '[class.collapsed]': 'collapsed()', '[class.mobile-open]': 'mobileOpen()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  readonly homePath = input('/platform-admin');
  readonly subtitle = input('CONSOLE D’ADMINISTRATION');
  readonly navigationId = input('platform-navigation');
  readonly groups = input.required<readonly NavigationGroup[]>();
  readonly collapsed = input(false);
  readonly mobileOpen = input(false);
  readonly toggle = output<void>();
  readonly closeMenu = output<void>();
  readonly navigate = output<void>();
  private readonly viewport = toSignal(inject(BreakpointObserver).observe('(max-width: 900px)'), {
    initialValue: { matches: false, breakpoints: {} },
  });
  readonly hiddenOnMobile = computed(() => this.viewport().matches && !this.mobileOpen());

  constructor() {
    effect(() => {
      if (!this.viewport().matches && this.mobileOpen()) this.closeMenu.emit();
    });
  }
}
