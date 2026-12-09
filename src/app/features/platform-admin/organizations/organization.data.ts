import { Organization, OrganizationType } from './organization.model';

/** Fixtures entièrement fictives. Aucun contact client réel, aucune donnée métier. */
export function createOrganizationFixtures(): readonly Organization[] {
  const known: Record<
    number,
    { name: string; country: string; type: OrganizationType; date: string }
  > = {
    48: { name: 'ONG Solidarité Sahel', country: 'Niger', type: 'ONG', date: '2026-11-28' },
    47: { name: 'Fondation Horizon', country: 'Sénégal', type: 'Fondation', date: '2026-11-26' },
    46: { name: 'Action Développement', country: 'Burkina Faso', type: 'ONG', date: '2026-11-25' },
    45: {
      name: 'Initiative Terres d’Avenir',
      country: 'Mali',
      type: 'Association',
      date: '2026-11-23',
    },
    44: { name: 'Réseau Santé Niger', country: 'Niger', type: 'Association', date: '2026-11-20' },
    43: { name: 'Association Espoir', country: 'Niger', type: 'Association', date: '2026-11-18' },
  };
  return Array.from({ length: 48 }, (_, index): Organization => {
    const number = index + 1;
    const sample = known[number];
    const id = `ORG-${String(number).padStart(3, '0')}`;
    const month =
      number <= 29
        ? '06'
        : number <= 32
          ? '07'
          : number <= 35
            ? '08'
            : number <= 38
              ? '09'
              : number <= 42
                ? '10'
                : '11';
    const createdAt = `${sample?.date ?? `2026-${month}-${String(1 + (index % 17)).padStart(2, '0')}`}T09:00:00.000Z`;
    const status = [46, 43, 42].includes(number)
      ? 'preparing'
      : [45, 41, 40].includes(number)
        ? 'suspended'
        : 'active';
    const provisioning = number === 43 ? 'failed' : [46, 42].includes(number) ? 'running' : 'ready';
    return {
      id,
      name: sample?.name ?? `Organisation ${String(number).padStart(2, '0')}`,
      acronym: sample ? '' : `OD${number}`,
      type: sample?.type ?? (number % 2 ? 'Programme' : 'Institution publique'),
      country: sample?.country ?? (number % 2 ? 'Niger' : 'Sénégal'),
      city: '',
      address: '',
      email: `contact-${number}@exemple.invalid`,
      phone: '',
      website: '',
      contactName: `Référent ${number}`,
      contactRole: 'Référent administratif',
      contactEmail: `referent-${number}@exemple.invalid`,
      contactPhone: '',
      createdAt,
      updatedAt: createdAt,
      status,
      license:
        status === 'preparing'
          ? 'draft'
          : status === 'suspended'
            ? 'expired'
            : [48, 47, 44, 39, 38].includes(number)
              ? 'expiring'
              : 'active',
      provisioning,
      invitation: status === 'preparing' ? 'not_sent' : 'accepted',
      modules: ['M01', 'M02', 'M03', 'M05', ...(number % 2 ? ['M04', 'M06'] : [])],
      history: [
        {
          id: `${id}-initial`,
          date: createdAt,
          title: 'Organisation enregistrée',
          detail: 'Informations générales enregistrées.',
        },
      ],
    };
  });
}
