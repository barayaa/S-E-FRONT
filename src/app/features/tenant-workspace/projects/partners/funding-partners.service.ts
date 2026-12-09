import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { ApiClient } from '../../../../core/services/api-client';

export type PartnerKind = 'donors' | 'partners';

/** Types acceptés par le backend (`DonorType`, `PartnerType`). */
export const PARTNER_TYPES: Record<PartnerKind, Readonly<Record<string, string>>> = {
  donors: {
    BILATERAL: 'Coopération bilatérale',
    MULTILATERAL: 'Organisation multilatérale',
    FOUNDATION: 'Fondation',
    PRIVATE: 'Secteur privé',
    NGO: 'ONG',
    GOVERNMENT: 'État ou collectivité',
    INDIVIDUAL: 'Particulier',
    OTHER: 'Autre',
  },
  partners: {
    IMPLEMENTATION: 'Partenaire de mise en œuvre',
    INSTITUTIONAL: 'Partenaire institutionnel',
    OTHER: 'Autre',
  },
};

/** Bailleur ou partenaire, tels que renvoyés par `/donors` et `/partners`. */
export interface FundingPartner {
  readonly id: string;
  readonly code: string | null;
  readonly name: string;
  readonly type: string | null;
  readonly country: string | null;
  readonly contactName: string | null;
  readonly contactEmail: string | null;
  readonly contactPhone: string | null;
  readonly website: string | null;
  readonly active: boolean;
  readonly archiveReason: string | null;
  /** Bailleurs uniquement : nombre de projets financés. */
  readonly projectCount?: number;
}

export interface FundingPartnerInput {
  readonly code: string;
  readonly name: string;
  readonly type: string;
  readonly country: string;
  readonly contactName: string;
  readonly contactEmail: string;
  readonly contactPhone: string;
  readonly website: string;
}

/** Référentiel des bailleurs et des partenaires de l'organisation (module M1). */
@Injectable({ providedIn: 'root' })
export class FundingPartnersService {
  private readonly api = inject(ApiClient);

  getAll(kind: PartnerKind): Observable<FundingPartner[]> {
    return this.api.all<FundingPartner>(`/${kind}`);
  }

  create(kind: PartnerKind, input: FundingPartnerInput): Observable<FundingPartner> {
    return this.api.post<FundingPartner>(`/${kind}`, toBody(input));
  }

  update(kind: PartnerKind, id: string, input: FundingPartnerInput): Observable<FundingPartner> {
    return this.api.patch<FundingPartner>(`/${kind}/${id}`, toBody(input));
  }

  /** L'archivage conserve l'historique des projets déjà rattachés. */
  archive(kind: PartnerKind, id: string, reason: string): Observable<FundingPartner> {
    return this.api.post<FundingPartner>(`/${kind}/${id}/archive`, {
      reason: reason.trim() || null,
    });
  }

  restore(kind: PartnerKind, id: string): Observable<FundingPartner> {
    return this.api.post<FundingPartner>(`/${kind}/${id}/restore`, {});
  }
}

function toBody(input: FundingPartnerInput) {
  const clean = (value: string) => value.trim() || null;

  return {
    code: clean(input.code),
    name: input.name.trim(),
    type: clean(input.type),
    country: clean(input.country),
    contactName: clean(input.contactName),
    contactEmail: clean(input.contactEmail),
    contactPhone: clean(input.contactPhone),
    website: clean(input.website),
  };
}
