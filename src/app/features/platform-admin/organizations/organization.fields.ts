import type { OrganizationInformation } from './organization.model';

interface Field {
  readonly key: Exclude<keyof OrganizationInformation, 'type'>;
  readonly label: string;
  readonly required?: boolean;
  readonly type?: string;
  readonly placeholder?: string;
  readonly autocomplete: string;
}
export const GENERAL_FIELDS: readonly Field[] = [
  {
    key: 'name',
    label: 'Dénomination de l’organisation',
    required: true,
    autocomplete: 'organization',
  },
  { key: 'acronym', label: 'Sigle', placeholder: 'Ex. : BINOV', autocomplete: 'off' },
  { key: 'country', label: 'Pays', required: true, autocomplete: 'country-name' },
  { key: 'city', label: 'Ville', autocomplete: 'address-level2' },
  { key: 'address', label: 'Adresse', autocomplete: 'street-address' },
  {
    key: 'email',
    label: 'Adresse électronique professionnelle',
    required: true,
    type: 'email',
    autocomplete: 'email',
  },
  {
    key: 'phone',
    label: 'Téléphone de l’organisation',
    type: 'tel',
    placeholder: 'Avec indicatif international',
    autocomplete: 'tel',
  },
  {
    key: 'website',
    label: 'Site web',
    type: 'url',
    placeholder: 'https://exemple.org',
    autocomplete: 'url',
  },
];
export const CONTACT_FIELDS: readonly Field[] = [
  { key: 'contactName', label: 'Nom et prénom', required: true, autocomplete: 'name' },
  { key: 'contactRole', label: 'Fonction', autocomplete: 'organization-title' },
  {
    key: 'contactEmail',
    label: 'Adresse électronique du contact',
    required: true,
    type: 'email',
    autocomplete: 'email',
  },
  { key: 'contactPhone', label: 'Téléphone du contact', type: 'tel', autocomplete: 'tel' },
];
