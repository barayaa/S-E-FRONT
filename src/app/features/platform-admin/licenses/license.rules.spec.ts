import { createCatalogFixtures } from '../catalog/catalog.data';
import {
  actionIssues,
  addDays,
  configurationIssues,
  daysBetween,
  eligibilityIssues,
  isCivilDate,
  licenseStatus,
} from './license.rules';
import type { LicenseCommand } from './license.model';

import { TEST_LICENSE_INFORMATION, TEST_LICENSE, AVAILABLE_MODULES } from './license.testing';

const command = (action: LicenseCommand['action']): LicenseCommand => ({
  action,
  reason: 'Motif de test',
  expectedRevision: 1,
});

describe('Règles provisoires des licences', () => {
  it('valide les dates civiles réelles, les années bissextiles et les jours inclusifs', () => {
    expect(isCivilDate('2028-02-29')).toBe(true);
    expect(isCivilDate('2026-02-29')).toBe(false);
    expect(isCivilDate('2026-13-01')).toBe(false);
    expect(isCivilDate('2026-02-30')).toBe(false);
    expect(isCivilDate('2026-2-01')).toBe(false);
    expect(daysBetween('2026-12-01', '2026-12-01')).toBe(0);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(
      configurationIssues(
        { ...TEST_LICENSE_INFORMATION, startDate: '2027-01-01', endDate: '2026-12-31' },
        createCatalogFixtures(),
      ).join(' '),
    ).toContain('postérieure');
  });
  it('distingue brouillon, à venir, active, échéance, suspension et expiration', () => {
    const issued = { ...TEST_LICENSE, state: 'issued' as const };
    expect(licenseStatus(TEST_LICENSE, '2030-01-01')).toBe('draft');
    expect(licenseStatus(issued, '2026-11-30')).toBe('scheduled');
    expect(licenseStatus(issued, '2026-12-01')).toBe('active');
    expect(licenseStatus(issued, '2027-10-31')).toBe('expiring');
    expect(licenseStatus(issued, '2027-11-30')).toBe('expiring');
    expect(licenseStatus(issued, '2027-12-01')).toBe('expired');
    expect(licenseStatus({ ...issued, state: 'suspended' }, '2027-01-01')).toBe('suspended');
    expect(licenseStatus({ ...issued, state: 'suspended' }, '2027-12-01')).toBe('expired');
  });
  it('exige les quatre modules de base sans créer un graphe technique commercial', () => {
    expect(configurationIssues(TEST_LICENSE_INFORMATION, createCatalogFixtures())).toEqual([]);
    expect(
      configurationIssues(
        { ...TEST_LICENSE_INFORMATION, moduleIds: ['MOD-001'] },
        createCatalogFixtures(),
      ).join(' '),
    ).toContain('M05');
    expect(
      configurationIssues(
        {
          ...TEST_LICENSE_INFORMATION,
          moduleIds: [...TEST_LICENSE_INFORMATION.moduleIds, 'absent'],
        },
        createCatalogFixtures(),
      ).join(' '),
    ).toContain('n’existe plus');
    expect(
      configurationIssues(
        {
          ...TEST_LICENSE_INFORMATION,
          moduleIds: [...TEST_LICENSE_INFORMATION.moduleIds, 'MOD-001'],
        },
        createCatalogFixtures(),
      ).join(' '),
    ).toContain('double');
  });
  it('contrôle les prérequis transitifs, cycles et versions, sans exiger les échanges facultatifs', () => {
    const modules = createCatalogFixtures().map((module) => ({
      ...module,
      dependencies:
        module.code === 'M04'
          ? [{ moduleId: 'MOD-006', minimumVersion: '1.0.0', validation: 'proposed' as const }]
          : module.code === 'M06'
            ? [{ moduleId: 'MOD-008', minimumVersion: '', validation: 'proposed' as const }]
            : [],
    }));
    const issues = configurationIssues(
      {
        ...TEST_LICENSE_INFORMATION,
        moduleIds: [...TEST_LICENSE_INFORMATION.moduleIds, 'MOD-004'],
      },
      modules,
    ).join(' ');
    expect(issues).toContain('M04 nécessite M06');
    expect(issues).toContain('M06 nécessite M08');
    expect(issues).toContain('version de M06');
    // M06 consomme facultativement M08 dans le référentiel initial : pas de prérequis implicite.
    expect(
      configurationIssues(
        {
          ...TEST_LICENSE_INFORMATION,
          moduleIds: [...TEST_LICENSE_INFORMATION.moduleIds, 'MOD-006'],
        },
        createCatalogFixtures(),
      ),
    ).toEqual([]);
    const cyclic = modules.map((module) =>
      module.code === 'M08'
        ? {
            ...module,
            dependencies: [
              { moduleId: 'MOD-004', minimumVersion: '', validation: 'proposed' as const },
            ],
          }
        : module,
    );
    expect(
      configurationIssues(
        {
          ...TEST_LICENSE_INFORMATION,
          moduleIds: [...TEST_LICENSE_INFORMATION.moduleIds, 'MOD-004'],
        },
        cyclic,
      ).join(' '),
    ).toContain('circulaire');
  });
  it('autorise la préparation mais bloque l’émission des modules non disponibles', () => {
    expect(configurationIssues(TEST_LICENSE_INFORMATION, createCatalogFixtures())).toEqual([]);
    expect(eligibilityIssues(TEST_LICENSE_INFORMATION, createCatalogFixtures()).length).toBe(4);
    expect(
      actionIssues(TEST_LICENSE, command('issue'), '2026-12-01', createCatalogFixtures()).join(' '),
    ).toContain('publié');
    expect(actionIssues(TEST_LICENSE, command('issue'), '2026-12-01', AVAILABLE_MODULES)).toEqual(
      [],
    );
    const proposed = AVAILABLE_MODULES.map((module) =>
      module.code === 'M03'
        ? {
            ...module,
            dependencies: [
              { moduleId: 'MOD-001', minimumVersion: '', validation: 'proposed' as const },
            ],
          }
        : module,
    );
    expect(eligibilityIssues(TEST_LICENSE_INFORMATION, proposed).join(' ')).toContain(
      'propositions',
    );
  });
  it('contrôle motifs, version du dossier et transitions possibles', () => {
    expect(
      actionIssues(
        TEST_LICENSE,
        { ...command('issue'), reason: '   ', expectedRevision: 0 },
        '2026-12-01',
        AVAILABLE_MODULES,
      ).join(' '),
    ).toContain('motif');
    expect(
      actionIssues(
        TEST_LICENSE,
        { ...command('issue'), expectedRevision: 0 },
        '2026-12-01',
        AVAILABLE_MODULES,
      ).join(' '),
    ).toContain('modifié');
    expect(
      actionIssues(TEST_LICENSE, command('suspend'), '2026-12-01', AVAILABLE_MODULES).join(' '),
    ).toContain('émise');
    const suspended = { ...TEST_LICENSE, state: 'suspended' as const, endDate: '2026-11-30' };
    expect(
      actionIssues(suspended, command('reactivate'), '2026-12-01', AVAILABLE_MODULES).join(' '),
    ).toContain('renouvelée');
    expect(
      actionIssues(
        { ...TEST_LICENSE, state: 'issued' },
        { ...command('renew'), endDate: '2027-01-01' },
        '2026-12-01',
        AVAILABLE_MODULES,
      ).join(' '),
    ).toContain('ultérieure');
    expect(
      actionIssues(
        { ...TEST_LICENSE, state: 'issued' },
        command('suspend'),
        '2026-12-01',
        createCatalogFixtures(),
      ),
    ).toEqual([]);
  });
});
