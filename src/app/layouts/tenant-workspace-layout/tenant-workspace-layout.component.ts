import {
  DestroyRef,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { filter, startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import {
  SidebarComponent,
  type NavigationGroup,
} from '../../shared/components/sidebar/sidebar.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { TenantWorkspaceContext } from '../../core/services/tenant-workspace-context';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { NotificationInboxService } from '../../core/services/notification-inbox.service';
import { PendingValidationsStore } from '../../core/services/pending-validations.store';

@Component({
  selector: 'binov-tenant-workspace-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterOutlet,
    SidebarComponent,
    IconComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    NzButtonModule,
    NzDropdownModule,
    NzMenuModule,
  ],
  templateUrl: './tenant-workspace-layout.component.html',
  styleUrls: [
    '../platform-admin-layout/platform-admin-layout.component.scss',
    './tenant-workspace-layout.component.scss',
  ],
  host: { '(document:keydown.escape)': 'mobileOpen.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TenantWorkspaceLayoutComponent {
  readonly context = inject(TenantWorkspaceContext);
  readonly inbox = inject(NotificationInboxService);
  readonly pending = inject(PendingValidationsStore);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSessionService);
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);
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
    return String(route.data['breadcrumb'] ?? 'Mon espace');
  });
  readonly pageAllowed = computed(() => {
    this.navigation();
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    const code = route.paramMap.get('code');
    const permission = code
      ? `module.${code}.read`
      : (route.data['permission'] as string | undefined);
    return (
      (!permission || this.context.can(permission)) &&
      (!permission?.startsWith('module.') ||
        this.context.can(permission.split('.').slice(0, 2).join('.') + '.read')) &&
      (!code || this.context.accessibleModules().some((module) => module.code === code))
    );
  });
  readonly initials = computed(
    () =>
      this.context
        .user()
        ?.name.split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2) ?? '',
  );
  readonly groups = computed<readonly NavigationGroup[]>(() => {
    const modules = this.context.accessibleModules();
    return [
      {
        label: 'Mon espace',
        items: [
          { label: 'Vue d’ensemble', path: '/tenant-workspace', icon: 'grid', exact: true },
          { label: 'Synthèse du projet', path: '/tenant-workspace/synthese', icon: 'chart' },
        ],
      },
      ...(['base', 'complementary'] as const).flatMap((category) => {
        const items = modules
          .filter((module) => module.category === category)
          .map((module) => ({
            label: module.name,
            path: `/tenant-workspace/modules/${module.code}`,
            icon: module.icon,
            badge: module.code === 'M03' ? this.pending.count() : 0,
          }));
        return items.length
          ? [
              {
                label: category === 'base' ? 'Pilotage des projets' : 'Outils complémentaires',
                items,
              },
            ]
          : [];
      }),
      {
        label: 'Organisation',
        items: [
          {
            label: 'Utilisateurs',
            path: '/tenant-workspace/utilisateurs',
            icon: 'users',
            permission: 'users.read',
          },
          {
            label: 'Rôles et permissions',
            path: '/tenant-workspace/roles',
            icon: 'shield',
            permission: 'roles.read',
          },
          {
            label: 'Structure et référentiels',
            path: '/tenant-workspace/referentiels',
            icon: 'network',
            permission: 'references.read',
          },
          {
            label: 'Paramètres',
            path: '/tenant-workspace/parametres',
            icon: 'settings',
            permission: 'settings.read',
          },
          {
            label: 'Journal d’audit',
            path: '/tenant-workspace/audit',
            icon: 'clock',
            permission: 'audit.read',
          },
        ].filter((item) => this.context.can(item.permission)) as NavigationGroup['items'],
      },
    ];
  });
  /** Vrai quand l'utilisateur a choisi explicitement « Tous les projets » : on ne lui impose alors plus de projet. */
  private noProjectByChoice = false;
  constructor() {
    this.inbox.watch(inject(DestroyRef));
    // « À valider » : recalculé à chaque changement de page et à chaque nouvelle notification.
    effect(() => {
      this.inbox.unreadCount();
      untracked(() => this.pending.refresh());
    });
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.pending.refresh());
    this.context.load();
    // Projet par défaut : les pages de modules s'ouvrent directement sur des données.
    effect(() => {
      const projects = this.context.projects();
      const tenant = this.context.organization()?.id;
      if (!tenant || this.context.activeProject() || !projects.length || this.noProjectByChoice)
        return;
      untracked(() => {
        this.context.selectProject(projects[0]!.id);
      });
    });
  }
  changeProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.noProjectByChoice = !select.value;
    if (!this.context.selectProject(select.value))
      select.value = this.context.activeProject()?.id ?? '';
  }
  async changeOrganization(event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    const id = select.value;
    if (id === this.context.organization()?.id) return;
    if (!this.context.organizations().some((org) => org.id === id)) {
      select.value = this.context.organization()?.id ?? '';
      return;
    }
    if (this.router.url.split('?')[0] === '/tenant-workspace') {
      this.context.select(id);
      this.mobileOpen.set(false);
      return;
    }
    const navigated = await this.router.navigateByUrl('/tenant-workspace');
    if (navigated) {
      this.context.select(id);
      this.mobileOpen.set(false);
    } else select.value = this.context.organization()?.id ?? '';
  }
  async signOut(): Promise<void> {
    if (await this.router.navigateByUrl('/connexion')) {
      this.context.clear();
      this.auth.logout().subscribe();
    }
  }

  /** Ancienneté lisible d'une notification : « il y a 5 min », « il y a 2 h », « il y a 3 j ». */
  ago(date: string): string {
    const minutes = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 60_000));
    if (minutes < 1) return 'à l’instant';
    if (minutes < 60) return `il y a ${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `il y a ${hours} h`;
    return `il y a ${Math.round(hours / 24)} j`;
  }
}
