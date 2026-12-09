import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, defer, map, of, throwError, timer } from 'rxjs';
import {
  Organization,
  OrganizationInformation,
  OrganizationLifecycle,
  OrganizationStatus,
} from './organization.model';
import { assertDemoAdapter } from '../../../core/services/data-access-mode';
import { createOrganizationFixtures } from './organization.data';

function copyInformation(value: OrganizationInformation): OrganizationInformation {
  // Liste explicite : une saisie ne peut écraser ni identifiant, ni état, ni historique.
  return {
    name: value.name,
    acronym: value.acronym,
    type: value.type,
    country: value.country,
    city: value.city,
    address: value.address,
    email: value.email,
    phone: value.phone,
    website: value.website,
    contactName: value.contactName,
    contactRole: value.contactRole,
    contactEmail: value.contactEmail,
    contactPhone: value.contactPhone,
  };
}

/** Port de données remplaçable par un adaptateur HTTP Spring Boot. Aucun endpoint présumé. */
export interface OrganizationRepository {
  list(): Observable<readonly Organization[]>;
  create(information: OrganizationInformation): Observable<Organization>;
  update(id: string, information: OrganizationInformation): Observable<Organization>;
}
@Injectable({ providedIn: 'root' })
export class InMemoryOrganizationRepository implements OrganizationRepository {
  private records = createOrganizationFixtures();
  private nextId = 49;
  constructor() {
    assertDemoAdapter();
  }
  list(): Observable<readonly Organization[]> {
    return timer(180).pipe(map(() => this.records));
  }
  create(information: OrganizationInformation): Observable<Organization> {
    return defer(() => {
      const id = `ORG-${String(this.nextId++).padStart(3, '0')}`;
      const now = new Date().toISOString();
      const organization: Organization = {
        ...copyInformation(information),
        id,
        createdAt: now,
        updatedAt: now,
        status: 'preparing',
        license: 'unconfigured',
        provisioning: 'not_started',
        invitation: 'not_sent',
        modules: [],
        history: [
          {
            id: `${id}-created`,
            date: now,
            title: 'Informations générales enregistrées',
            detail: 'Licence et environnement à préparer.',
          },
        ],
      };
      this.records = [...this.records, organization];
      return of(organization);
    });
  }
  /** Écriture interne de l’adaptateur d’ouverture ; ne fait pas partie du port HTTP général. */
  applyOpening(
    id: string,
    expectedHistoryLength: number,
    changes: Partial<
      Pick<
        Organization,
        | 'status'
        | 'provisioning'
        | 'invitation'
        | 'administrator'
        | 'invitationId'
        | 'invitationExpiresAt'
      >
    >,
    title: string,
  ): Organization {
    const previous = this.records.find((item) => item.id === id);
    if (!previous || previous.history.length !== expectedHistoryLength)
      throw new Error('Le dossier a changé. Actualisez le parcours.');
    const now = new Date().toISOString();
    const organization: Organization = {
      ...previous,
      ...changes,
      updatedAt: now,
      history: [
        {
          id: `${id}-opening-${previous.history.length}`,
          date: now,
          title,
          detail:
            title === 'Invitation administrateur enregistrée'
              ? (changes.administrator?.email ?? '')
              : 'Parcours d’ouverture mis à jour.',
        },
        ...previous.history,
      ],
    };
    this.records = this.records.map((item) => (item.id === id ? organization : item));
    return organization;
  }
  applyLifecycle(
    id: string,
    expectedHistoryLength: number,
    status: OrganizationStatus,
    lifecycle: OrganizationLifecycle,
    title: string,
  ): Organization {
    const previous = this.records.find((item) => item.id === id);
    if (!previous || previous.history.length !== expectedHistoryLength)
      throw new Error('Le dossier a changé. Actualisez avant de confirmer.');
    const organization: Organization = {
      ...previous,
      status,
      lifecycle,
      updatedAt: lifecycle.changedAt,
      history: [
        {
          id: `${id}-lifecycle-${previous.history.length}`,
          date: lifecycle.changedAt,
          title,
          detail: lifecycle.reason,
          transition: { from: previous.status, to: status },
        },
        ...previous.history,
      ],
    };
    this.records = this.records.map((item) => (item.id === id ? organization : item));
    return organization;
  }
  update(id: string, information: OrganizationInformation): Observable<Organization> {
    return defer(() => {
      const previous = this.records.find((item) => item.id === id);
      if (!previous) return throwError(() => new Error('Organisation introuvable.'));
      if (previous.status === 'archived')
        return throwError(
          () => new Error('Restaurez le dossier avant de modifier ses informations.'),
        );
      const now = new Date().toISOString();
      const organization: Organization = {
        ...previous,
        ...copyInformation(information),
        updatedAt: now,
        history: [
          {
            id: `${id}-edit-${previous.history.length}`,
            date: now,
            title: 'Informations générales modifiées',
            detail: 'Informations générales mises à jour.',
          },
          ...previous.history,
        ],
      };
      this.records = this.records.map((item) => (item.id === id ? organization : item));
      return of(organization);
    });
  }
}
export const ORGANIZATION_REPOSITORY = new InjectionToken<OrganizationRepository>(
  'OrganizationRepository',
  {
    providedIn: 'root',
    factory: () => inject(InMemoryOrganizationRepository),
  },
);
