import { Injectable, computed, inject, signal } from '@angular/core';
import { CentralInvitationStore } from '../invitations/invitation/invitation.store';
import { OrganizationStore } from '../organizations/organization.store';
import { ProvisioningStore } from '../provisioning/provisioning.store';
import { PlatformSettingsStore } from './platform-settings.store';

export type NotificationSeverity = 'critical' | 'warning' | 'info';
export const NOTIFICATION_SEVERITIES: Record<
  NotificationSeverity,
  { readonly label: string; readonly tone: 'danger' | 'warning' | 'info' }
> = {
  critical: { label: 'Critique', tone: 'danger' },
  warning: { label: 'À surveiller', tone: 'warning' },
  info: { label: 'Information', tone: 'info' },
};
export interface CentralNotification {
  readonly id: string;
  readonly severity: NotificationSeverity;
  readonly title: string;
  readonly description: string;
  readonly link: readonly string[];
  readonly linkLabel: string;
}

/** Alertes dérivées des stores centraux ; seul l'état lu/non lu est conservé ici, en mémoire. */
@Injectable({ providedIn: 'root' })
export class CentralNotificationStore {
  readonly organizations = inject(OrganizationStore);
  private readonly licenses = this.organizations.licenseStore;
  private readonly provisioning = inject(ProvisioningStore);
  private readonly invitations = inject(CentralInvitationStore);
  private readonly settings = inject(PlatformSettingsStore);
  private readonly readIds = signal<ReadonlySet<string>>(new Set());
  readonly loading = computed(
    () =>
      this.organizations.loading() ||
      this.licenses.loading() ||
      this.provisioning.loading() ||
      this.invitations.loading(),
  );
  readonly error = computed(
    () =>
      this.organizations.error() ||
      this.licenses.error() ||
      this.provisioning.error() ||
      this.invitations.error(),
  );
  readonly all = computed<readonly CentralNotification[]>(() => {
    const out: CentralNotification[] = [];
    const threshold = this.settings.settings().licenseAlertDays;
    const name = (id: string) => this.organizations.find(id)?.name ?? id;
    for (const license of this.licenses.licenses()) {
      const status = this.licenses.status(license);
      const days = this.licenses.remainingDays(license);
      const link = ['/platform-admin', 'licences', license.id];
      if (status === 'expired')
        out.push({
          id: `lic-expired:${license.id}`,
          severity: 'critical',
          title: `Licence expirée : ${name(license.organizationId)}`,
          description: `Expirée depuis ${-days} jour(s) (fin le ${license.endDate}).`,
          link,
          linkLabel: 'Ouvrir la licence',
        });
      else if ((status === 'active' || status === 'expiring') && days <= threshold)
        out.push({
          id: `lic-expiring:${license.id}`,
          severity: 'warning',
          title: `Licence à échéance : ${name(license.organizationId)}`,
          description: `${days} jour(s) restant(s) (fin le ${license.endDate}).`,
          link,
          linkLabel: 'Ouvrir la licence',
        });
    }
    for (const operation of this.provisioning.operations()) {
      const link = ['/platform-admin', 'provisionnement', operation.id];
      if (operation.status === 'failed')
        out.push({
          id: `prov-failed:${operation.id}`,
          severity: 'critical',
          title: `Provisionnement en échec : ${name(operation.organizationId)}`,
          description: operation.error?.message ?? 'La préparation de l’environnement a échoué.',
          link,
          linkLabel: 'Examiner l’opération',
        });
      else if (operation.status === 'running')
        out.push({
          id: `prov-running:${operation.id}`,
          severity: 'info',
          title: `Provisionnement en cours : ${name(operation.organizationId)}`,
          description: `Tentative ${operation.attempt}, ${this.provisioning.progress(operation)} % des étapes terminées.`,
          link,
          linkLabel: 'Suivre l’opération',
        });
    }
    for (const invitation of this.invitations.invitations()) {
      const status = this.invitations.status(invitation);
      const link = ['/platform-admin', 'invitations', invitation.id];
      if (status === 'expired')
        out.push({
          id: `inv-expired:${invitation.id}`,
          severity: 'warning',
          title: `Invitation expirée : ${name(invitation.organizationId)}`,
          description: `Aucune réponse de ${invitation.recipientName}. Le renvoi est possible.`,
          link,
          linkLabel: 'Ouvrir l’invitation',
        });
      else if (status === 'pending')
        out.push({
          id: `inv-pending:${invitation.id}`,
          severity: 'info',
          title: `Invitation en attente : ${name(invitation.organizationId)}`,
          description: `En attente de réponse de ${invitation.recipientName}.`,
          link,
          linkLabel: 'Ouvrir l’invitation',
        });
    }
    for (const org of this.organizations.organizations())
      if (org.status === 'suspended') {
        out.push({
          id: `org-suspended:${org.id}`,
          severity: 'warning',
          title: `Organisation suspendue : ${org.name}`,
          description: org.lifecycle?.reason || 'Opérations bloquées jusqu’à la réactivation.',
          link: ['/platform-admin', 'organisations', org.id],
          linkLabel: 'Ouvrir le dossier',
        });
      }
    return out;
  });
  readonly visible = computed(() =>
    this.settings.preferences().showInfoAlerts
      ? this.all()
      : this.all().filter((item) => item.severity !== 'info'),
  );
  readonly unread = computed(
    () => this.visible().filter((item) => !this.readIds().has(item.id)).length,
  );
  isRead(id: string): boolean {
    return this.readIds().has(id);
  }
  setRead(id: string, read: boolean): void {
    this.readIds.update((ids) => {
      const next = new Set(ids);
      if (read) next.add(id);
      else next.delete(id);
      return next;
    });
  }
  markAllRead(): void {
    this.readIds.update((ids) => new Set([...ids, ...this.visible().map((item) => item.id)]));
  }
  load(force = false): void {
    this.organizations.load(force);
    this.provisioning.load(force);
    this.invitations.load(force);
    if (force) this.licenses.load(true);
  }
}
