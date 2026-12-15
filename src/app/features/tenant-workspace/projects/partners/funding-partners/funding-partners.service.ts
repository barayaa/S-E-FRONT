import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient } from '../../../../../core/services/api-client';

export type PartnerKind = 'donors' | 'partners' | 'sectors';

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
  sectors: {},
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
  /** Secteurs uniquement. */
  readonly description?: string | null;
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
  readonly description: string;
}

/** Secteur d'intervention renvoyé par `/sectors` (B26). */
interface ApiSector {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly active: boolean;
}

/**
 * Référentiel des bailleurs, des partenaires et des secteurs d'intervention de
 * l'organisation (module M1). Les secteurs n'ont ni archivage ni restauration :
 * on les désactive par modification.
 */
@Injectable({ providedIn: 'root' })
export class FundingPartnersService {
  private readonly api = inject(ApiClient);

  getAll(kind: PartnerKind): Observable<FundingPartner[]> {
    if (kind === 'sectors') {
      return this.api.all<ApiSector>('/sectors').pipe(map((items) => items.map(fromSector)));
    }

    return this.api.all<FundingPartner>(`/${kind}`);
  }

  create(kind: PartnerKind, input: FundingPartnerInput): Observable<FundingPartner> {
    return this.api.post<FundingPartner>(`/${kind}`, toBody(kind, input));
  }

  update(kind: PartnerKind, id: string, input: FundingPartnerInput): Observable<FundingPartner> {
    return this.api.patch<FundingPartner>(`/${kind}/${id}`, toBody(kind, input));
  }

  /** L'archivage conserve l'historique des projets déjà rattachés. */
  archive(kind: PartnerKind, item: FundingPartner, reason: string): Observable<FundingPartner> {
    if (kind === 'sectors') return this.setSectorActive(item, false);

    return this.api.post<FundingPartner>(`/${kind}/${item.id}/archive`, {
      reason: reason.trim() || null,
    });
  }

  restore(kind: PartnerKind, item: FundingPartner): Observable<FundingPartner> {
    if (kind === 'sectors') return this.setSectorActive(item, true);

    return this.api.post<FundingPartner>(`/${kind}/${item.id}/restore`, {});
  }

  /** Le serveur exige le code et le nom à chaque modification d'un secteur. */
  private setSectorActive(item: FundingPartner, active: boolean): Observable<FundingPartner> {
    return this.api.patch<FundingPartner>(`/sectors/${item.id}`, {
      code: item.code,
      name: item.name,
      description: item.description ?? null,
      active,
    });
  }
}

function fromSector(sector: ApiSector): FundingPartner {
  return {
    id: sector.id,
    code: sector.code,
    name: sector.name,
    type: null,
    country: null,
    contactName: null,
    contactEmail: null,
    contactPhone: null,
    website: null,
    active: sector.active,
    archiveReason: null,
    description: sector.description,
  };
}

function toBody(kind: PartnerKind, input: FundingPartnerInput) {
  const clean = (value: string) => value.trim() || null;

  if (kind === 'sectors') {
    return {
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      description: clean(input.description),
    };
  }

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
