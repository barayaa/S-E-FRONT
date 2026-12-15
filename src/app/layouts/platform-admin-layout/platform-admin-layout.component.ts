import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, startWith } from 'rxjs';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { DemoSessionService } from '../../core/services/demo-session.service';
import { PLATFORM_NAVIGATION } from '../platform-navigation';
@Component({
  selector: 'binov-platform-admin-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  templateUrl: './platform-admin-layout.component.html',
  styleUrl: './platform-admin-layout.component.scss',
  host: { '(document:keydown.escape)': 'mobileOpen.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlatformAdminLayoutComponent {
  private readonly router = inject(Router);
  private readonly session = inject(DemoSessionService);
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);
  readonly groups = PLATFORM_NAVIGATION;
  private readonly navigation = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
    ),
  );
  readonly breadcrumb = computed(() => {
    this.navigation();
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return String(route.data['breadcrumb'] ?? 'Tableau de bord');
  });
  signOut(): void {
    this.session.leave();
    void this.router.navigateByUrl('/connexion');
  }
}
