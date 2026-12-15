import { Injectable, computed, inject } from '@angular/core';
import { CatalogStore } from '../catalog/catalog.store';
import { CentralInvitationStore } from '../invitations/invitation/invitation.store';
import type { LicenseSnapshot } from '../licenses/license.model';
import { OrganizationStore } from '../organizations/organization.store';
import { ProvisioningStore } from '../provisioning/provisioning.store';
import { BinovUserStore } from '../users/binov-user.store';
import { PlatformSettingsStore } from './platform-settings.store';
import { UNRECORDED_ACTOR, type AuditEntry } from './audit-entry';

const root = '/platform-admin';
const STATE_LABEL = { draft: 'Brouillon', issued: 'Émise', suspended: 'Suspendue' } as const;
function licenseView(snapshot: LicenseSnapshot | undefined): Record<string, string> | undefined {
  return snapshot
    ? {
        État: STATE_LABEL[snapshot.state],
        Début: snapshot.startDate,
        Fin: snapshot.endDate,
        'Modules prévus': String(snapshot.moduleIds.length),
      }
    : undefined;
}
/**
 * Vue agrégée en lecture seule. Chaque événement reste détenu par son store d'origine ;
 * rien n'est copié ni recopié dans une source concurrente.
 */
@Injectable({ providedIn: 'root' })
export class CentralAuditStore {
  readonly organizations = inject(OrganizationStore);
  readonly licenses = this.organizations.licenseStore;
  readonly catalog = inject(CatalogStore);
  readonly provisioning = inject(ProvisioningStore);
  readonly invitations = inject(CentralInvitationStore);
  readonly users = inject(BinovUserStore);
  private readonly settings = inject(PlatformSettingsStore);
  readonly loading = computed(
    () =>
      this.organizations.loading() ||
      this.licenses.loading() ||
      this.catalog.loading() ||
      this.provisioning.loading() ||
      this.invitations.loading() ||
      this.users.loading(),
  );
  readonly error = computed(
    () =>
      this.organizations.error() ||
      this.licenses.error() ||
      this.catalog.error() ||
      this.provisioning.error() ||
      this.invitations.error() ||
      this.users.error(),
  );
  readonly entries = computed<readonly AuditEntry[]>(() => {
    const out: AuditEntry[] = [];
    const orgName = (id: string) => this.organizations.find(id)?.name ?? id;
    for (const org of this.organizations.organizations())
      for (const event of org.history) {
        // Les événements « -opening- » reflètent déjà l'historique des invitations ou du provisionnement.
        if (event.id.includes('-opening-')) continue;
        out.push({
          id: `org:${event.id}`,
          date: event.date,
          category: event.transition ? 'lifecycle' : 'organizations',
          actor: UNRECORDED_ACTOR,
          title: event.title,
          detail: event.detail,
          object: org.name,
          link: [root, 'organisations', org.id],
          ...(event.transition
            ? { before: { Statut: event.transition.from }, after: { Statut: event.transition.to } }
            : {}),
        });
      }
    for (const license of this.licenses.licenses())
      for (const event of license.history) {
        const before = licenseView(event.before);
        const after = licenseView(event.after);
        out.push({
          id: `lic:${event.id}`,
          date: event.date,
          category: 'licenses',
          actor: UNRECORDED_ACTOR,
          title: event.title,
          detail: event.detail,
          object: `Licence ${license.id} · ${orgName(license.organizationId)}`,
          link: [root, 'licences', license.id],
          ...(before ? { before } : {}),
          ...(after ? { after } : {}),
        });
      }
    for (const module of this.catalog.modules())
      for (const event of module.history) {
        out.push({
          id: `cat:${event.id}`,
          date: event.date,
          category: 'catalog',
          actor: UNRECORDED_ACTOR,
          title: event.title,
          detail: event.detail,
          object: `${module.code} · ${module.name}`,
          link: [root, 'catalogue', module.id],
        });
      }
    for (const operation of this.provisioning.operations())
      for (const event of operation.history) {
        out.push({
          id: `prov:${event.id}`,
          date: event.date,
          category: 'provisioning',
          actor: UNRECORDED_ACTOR,
          title: event.title,
          detail: event.error ? `${event.detail} ${event.error.message}`.trim() : event.detail,
          object: `Environnement · ${orgName(operation.organizationId)}`,
          link: [root, 'provisionnement', operation.id],
        });
      }
    for (const invitation of this.invitations.invitations())
      for (const event of invitation.history) {
        out.push({
          id: `inv:${event.id}`,
          date: event.date,
          category: 'invitations',
          actor: UNRECORDED_ACTOR,
          title: event.title,
          detail: event.reason,
          object: `Invitation ${invitation.id} · ${orgName(invitation.organizationId)}`,
          link: [root, 'invitations', invitation.id],
        });
      }
    for (const event of this.users.events()) {
      out.push({
        id: `usr:${event.id}`,
        date: event.date,
        category: 'users',
        actor: event.actorName,
        title: event.title,
        detail: event.reason,
        object: this.users.find(event.userId)?.name ?? event.userId,
        link: [root, 'utilisateurs', event.userId],
        ...(event.before ? { before: event.before } : {}),
        ...(event.after ? { after: event.after } : {}),
      });
    }
    for (const event of this.settings.events()) {
      out.push({
        id: `set:${event.id}`,
        date: event.date,
        category: 'settings',
        actor: this.users.currentUser()?.name ?? UNRECORDED_ACTOR,
        title: event.title,
        detail: event.detail,
        object: 'Paramètres de la plateforme',
        link: [root, 'parametres'],
        before: event.before,
        after: event.after,
      });
    }
    return out.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  });
  load(force = false): void {
    this.organizations.load(force);
    this.catalog.load(force);
    this.provisioning.load(force);
    this.invitations.load(force);
    this.users.load(force);
    if (force) {
      this.licenses.load(true);
    }
  }
}
