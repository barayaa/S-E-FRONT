export const BENEFICIARY_TYPES = {
  individual: 'Individu',
  household: 'Ménage',
  group: 'Groupement',
} as const;
export type BeneficiaryType = keyof typeof BENEFICIARY_TYPES;
export const SEXES = { female: 'Femme', male: 'Homme', other: 'Autre ou non précisé' } as const;
export type Sex = keyof typeof SEXES;
export const BENEFICIARY_STATUSES = { active: 'Actif', exited: 'Sorti' } as const;
export type BeneficiaryStatus = keyof typeof BENEFICIARY_STATUSES;
export const AGE_BANDS = [
  { key: '0-14', label: '0 à 14 ans', min: 0, max: 14 },
  { key: '15-24', label: '15 à 24 ans', min: 15, max: 24 },
  { key: '25-59', label: '25 à 59 ans', min: 25, max: 59 },
  { key: '60+', label: '60 ans et plus', min: 60, max: 200 },
] as const;
export interface BeneficiaryInput {
  readonly type: BeneficiaryType;
  readonly name: string;
  readonly sex: Sex | '';
  readonly age: number | null;
  readonly size: number | null;
  readonly location: string;
  readonly referenceId: string;
  readonly registeredOn: string;
}
export interface BeneficiaryService {
  readonly id: string;
  readonly type: string;
  readonly date: string;
  readonly quantity: number;
}
export interface BeneficiaryEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}
export interface Beneficiary extends BeneficiaryInput {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly code: string;
  readonly status: BeneficiaryStatus;
  readonly services: readonly BeneficiaryService[];
  readonly revision: number;
  readonly history: readonly BeneficiaryEvent[];
}
export function validBeneficiaryDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
/** Normalisation sans accents, casse ni espaces superflus, partagée par la recherche et la détection de doublons. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
export function maskName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => `${part.slice(0, 1)}***`)
    .join(' ');
}
export function ageBand(item: Pick<Beneficiary, 'type' | 'age'>): string {
  return item.type === 'group' || item.age === null
    ? ''
    : (AGE_BANDS.find((band) => item.age! >= band.min && item.age! <= band.max)?.key ?? '');
}
export function potentialDuplicates(
  items: readonly Beneficiary[],
  name: string,
  location: string,
  excludeId = '',
): readonly Beneficiary[] {
  const key = normalizeText(name);
  const place = normalizeText(location);
  if (key.length < 2 || !place) return [];
  return items.filter(
    (item) =>
      item.id !== excludeId &&
      normalizeText(item.name) === key &&
      normalizeText(item.location) === place,
  );
}
