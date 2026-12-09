/**
 * Clés des zones d'intervention d'un projet.
 *
 * Le backend accepte une zone à n'importe quel niveau (région, département, commune,
 * village) et reconstitue la hiérarchie lui-même. Le front identifie une région par son
 * identifiant brut (déjà utilisé pour les affectations de rôle) et les niveaux inférieurs
 * par un préfixe, afin de savoir quel champ envoyer.
 */
export type ZoneLevel = 'region' | 'district' | 'commune' | 'village';

export interface ApiZoneInput {
  readonly regionId?: string;
  readonly departmentId?: string;
  readonly communeId?: string;
  readonly villageId?: string;
}

interface ApiZoneIds {
  readonly regionId: string | null;
  readonly departmentId: string | null;
  readonly communeId: string | null;
  readonly villageId: string | null;
}

export function zoneKey(level: ZoneLevel, id: string): string {
  return level === 'region' ? id : `${level}:${id}`;
}

/** Clé de la zone la plus précise renvoyée par le serveur. */
export function zoneKeyOf(zone: ApiZoneIds): string | null {
  if (zone.villageId) return zoneKey('village', zone.villageId);
  if (zone.communeId) return zoneKey('commune', zone.communeId);
  if (zone.departmentId) return zoneKey('district', zone.departmentId);
  return zone.regionId;
}

/** Corps attendu par le serveur pour une clé de zone. */
export function zoneInput(key: string): ApiZoneInput {
  const [level, id] = key.includes(':') ? key.split(':') : ['region', key];

  if (level === 'village') return { villageId: id };
  if (level === 'commune') return { communeId: id };
  if (level === 'district') return { departmentId: id };
  return { regionId: id };
}
