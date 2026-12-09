import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import type { Subscription } from 'rxjs';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { TENANT_ADMINISTRATION_REPOSITORY } from './tenant-administration.repository';
import { type TenantAdministration, type TenantReference } from './tenant-administration.model';

@Injectable()
export class TenantAdministrationStore {
  readonly context = inject(TenantWorkspaceContext);
  private readonly repository = inject(TENANT_ADMINISTRATION_REPOSITORY);
  private readonly data = signal<TenantAdministration | null>(null);
  readonly error = signal('');
  /** Vrai quand le chargement de l'organisation courante est terminé (succès ou échec). */
  readonly settled = signal(false);
  private loading?: Subscription;
  readonly tenantId = computed(() => this.context.organization()?.id ?? '');
  readonly currentUser = computed(
    () => this.data()?.users.find((user) => user.id === this.context.user()?.id) ?? null,
  );
  readonly permissions = computed(() => {
    const data = this.data();
    const user = this.currentUser();
    return data && data.tenantId === this.tenantId() && user?.status === 'active'
      ? [
          ...new Set(
            data.roles
              .filter((role) => user.roleIds.includes(role.id))
              .flatMap((role) => role.permissions),
          ),
        ].filter(
          (permission) =>
            !permission.startsWith('module.') ||
            this.context
              .modules()
              .some((module) => permission.startsWith(`module.${module.code}.`)),
        )
      : [];
  });
  readonly users = computed(() => (this.can('users.read') ? (this.data()?.users ?? []) : []));
  readonly roles = computed(() =>
    this.can('roles.read') || this.can('users.read') ? (this.data()?.roles ?? []) : [],
  );
  readonly references = computed(() =>
    this.can('references.read') || this.can('users.manage') ? (this.data()?.references ?? []) : [],
  );
  readonly executionPeople = computed(() =>
    this.can('module.M05.read')
      ? (this.data()?.users ?? []).map(({ id, name, status }) => ({ id, name, status }))
      : [],
  );
  modulePeople(code: string): readonly { id: string; name: string; status: string }[] {
    return this.can(`module.${code}.read`)
      ? (this.data()?.users ?? []).map(({ id, name, status }) => ({ id, name, status }))
      : [];
  }
  readonly indicatorPeople = computed(() =>
    this.can('module.M03.read')
      ? (this.data()?.users ?? []).map(({ id, name, status }) => ({ id, name, status }))
      : [],
  );
  readonly indicatorReferences = computed(() =>
    this.can('module.M03.read') ? (this.data()?.references ?? []) : [],
  );
  readonly projectPeople = computed(() =>
    this.can('module.M01.read')
      ? (this.data()?.users ?? []).map(({ id, name, status }) => ({ id, name, status }))
      : [],
  );
  readonly projectReferences = computed(() =>
    this.can('module.M01.read') ? (this.data()?.references ?? []) : [],
  );
  readonly settings = computed(() =>
    this.can('settings.read') ? (this.data()?.settings ?? null) : null,
  );
  readonly profile = computed(() => this.data()?.profile ?? null);
  readonly audit = computed(() => (this.can('audit.read') ? (this.data()?.audit ?? []) : []));
  readonly notifications = computed(() => this.data()?.notifications ?? []);
  constructor() {
    effect(() => {
      const id = this.tenantId();
      const accessible = this.context.canWork();
      untracked(() => {
        this.data.set(null);
        this.error.set('');
        if (id && accessible) this.load(id);
        else this.settled.set(true);
      });
    });
    effect(() => {
      const data = this.data();
      const user = this.currentUser();
      const permissions = this.permissions();
      this.context.setAdministration(
        data?.tenantId ?? '',
        permissions,
        user?.name ?? '',
        data?.settings.displayName ?? '',
        user
          ? (data?.roles
              .filter((role) => user.roleIds.includes(role.id))
              .map((role) => role.name)
              .join(', ') ?? '')
          : '',
        this.notifications().filter((item) => !item.read).length,
        data?.settings.primaryColor,
        data?.settings.dateFormat,
        data?.settings.timezone,
        data?.profile.compactTables,
        data?.settings.logoDataUrl,
      );
    });
  }
  refreshCurrent(): void {
    const id = this.tenantId();
    if (id && this.context.canWork()) this.load(id);
  }

  /** Une réponse arrivée après un changement d'organisation est ignorée. */
  private load(tenantId: string): void {
    this.loading?.unsubscribe();
    this.settled.set(false);
    this.loading = this.repository.load(tenantId).subscribe({
      next: (data) => {
        if (tenantId !== this.tenantId()) return;
        this.data.set(data);
        this.settled.set(true);
      },
      error: (error: unknown) => {
        if (tenantId !== this.tenantId()) return;
        this.error.set(error instanceof Error ? error.message : 'Chargement indisponible.');
        this.settled.set(true);
      },
    });
  }
  can(permission: string): boolean {
    return this.context.canWork() && this.permissions().includes(permission);
  }
  private run(operation: (id: string) => TenantAdministration): void {
    const id = this.tenantId();
    if (!id || this.data()?.tenantId !== id)
      throw new Error('Actualisez le contexte avant de poursuivre.');
    const result = operation(id);
    if (id === this.tenantId()) this.data.set(result);
  }
  saveReference(id: string | null, input: Omit<TenantReference, 'id'>): void {
    this.run((tenant) => this.repository.saveReference(tenant, id, input));
  }
  readNotification(id: string): void {
    this.run((tenant) => this.repository.readNotification(tenant, id));
  }
}
