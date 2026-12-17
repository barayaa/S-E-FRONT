import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient } from '../../../../core/services/api-client';

export type GeoLevel = 'country' | 'region' | 'department' | 'commune' | 'village';

export interface GeoItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly active: boolean;
  /** Identifiant du niveau supérieur (vide pour un pays). */
  readonly parentId: string;
}

export interface GeoInput {
  readonly code: string;
  readonly name: string;
  readonly active: boolean;
}

interface LevelConfig {
  readonly path: string;
  readonly parentKey: string | null;
  readonly label: string;
  readonly plural: string;
  readonly child: GeoLevel | null;
}

/** Hiérarchie géographique du backend : pays > région > département > commune > village. */
export const GEO_LEVELS: Record<GeoLevel, LevelConfig> = {
  country: {
    path: 'countries',
    parentKey: null,
    label: 'pays',
    plural: 'Pays',
    child: 'region',
  },
  region: {
    path: 'regions',
    parentKey: 'countryId',
    label: 'région',
    plural: 'Régions',
    child: 'department',
  },
  department: {
    path: 'departments',
    parentKey: 'regionId',
    label: 'département',
    plural: 'Départements',
    child: 'commune',
  },
  commune: {
    path: 'communes',
    parentKey: 'departmentId',
    label: 'commune',
    plural: 'Communes',
    child: 'village',
  },
  village: {
    path: 'villages',
    parentKey: 'communeId',
    label: 'village',
    plural: 'Villages',
    child: null,
  },
};

type ApiGeoItem = Omit<GeoItem, 'parentId'> & Record<string, unknown>;

/** Référentiel géographique (`/api/v1/referentials`). */
@Injectable({ providedIn: 'root' })
export class GeographyService {
  private readonly api = inject(ApiClient);

  /** Éléments d'un niveau ; pour un sous-niveau, ceux du parent donné. */
  getChildren(level: GeoLevel, parentId = ''): Observable<GeoItem[]> {
    const config = GEO_LEVELS[level];
    const query = config.parentKey && parentId ? { [config.parentKey]: parentId } : {};

    return this.api
      .all<ApiGeoItem>(`/referentials/${config.path}`, query)
      .pipe(
        map((items) =>
          items
            .map((item) => toGeoItem(item, config.parentKey))
            .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
        ),
      );
  }

  create(level: GeoLevel, parentId: string, input: GeoInput): Observable<unknown> {
    const config = GEO_LEVELS[level];
    return this.api.post(`/referentials/${config.path}`, toBody(config, parentId, input));
  }

  update(level: GeoLevel, item: GeoItem, input: GeoInput): Observable<unknown> {
    const config = GEO_LEVELS[level];
    return this.api.patch(
      `/referentials/${config.path}/${item.id}`,
      toBody(config, item.parentId, input),
    );
  }
}

function toGeoItem(item: ApiGeoItem, parentKey: string | null): GeoItem {
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    active: item.active,
    parentId: parentKey ? String(item[parentKey] ?? '') : '',
  };
}

function toBody(config: LevelConfig, parentId: string, input: GeoInput) {
  return {
    ...(config.parentKey ? { [config.parentKey]: parentId } : {}),
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    active: input.active,
  };
}
