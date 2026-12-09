import { Injectable, inject, signal } from '@angular/core';
import { DATA_ACCESS_MODE } from './data-access-mode';

export interface DemoTenantIdentity {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly organizationIds: readonly string[];
  readonly preferredOrganizationId?: string;
  readonly phone?: string;
  readonly jobTitle?: string;
}
const INITIAL_TENANT: DemoTenantIdentity = {
  id: 'CLIENT-001',
  name: 'Mariam Diallo',
  email: 'mariam.diallo@exemple.invalid',
  organizationIds: ['ORG-048', 'ORG-001'],
};
/** Parcours locaux uniquement : aucune vérification de mot de passe, aucun jeton ni stockage. */
@Injectable({ providedIn: 'root' })
export class DemoSessionService {
  private readonly mode = inject(DATA_ACCESS_MODE);
  private readonly active = signal(false);
  private readonly identity = signal<DemoTenantIdentity | null>(null);
  private readonly identities = new Map<string, DemoTenantIdentity>([
    [INITIAL_TENANT.email, INITIAL_TENANT],
  ]);
  readonly isActive = this.active.asReadonly();
  readonly tenantIdentity = this.identity.asReadonly();
  private assertLocal(): void {
    if (this.mode !== 'demo')
      throw new Error('La session de démonstration est interdite en mode API.');
  }
  enter(): void {
    this.assertLocal();
    this.identity.set(null);
    this.active.set(true);
  }
  enterTenant(email = INITIAL_TENANT.email): void {
    this.assertLocal();
    this.identity.set(
      structuredClone(this.identities.get(email.trim().toLowerCase()) ?? INITIAL_TENANT),
    );
    this.active.set(true);
  }
  findTenant(email: string): DemoTenantIdentity | undefined {
    this.assertLocal();
    const identity = this.identities.get(email.trim().toLowerCase());
    return identity ? structuredClone(identity) : undefined;
  }
  registerTenant(identity: DemoTenantIdentity): DemoTenantIdentity {
    this.assertLocal();
    const email = identity.email.trim().toLowerCase();
    const previous = this.identities.get(email);
    const next = {
      ...identity,
      email,
      id: previous?.id ?? identity.id,
      organizationIds: [
        ...new Set([...(previous?.organizationIds ?? []), ...identity.organizationIds]),
      ],
    };
    this.identities.set(email, next);
    return structuredClone(next);
  }
  leave(): void {
    this.active.set(false);
    this.identity.set(null);
  }
}
