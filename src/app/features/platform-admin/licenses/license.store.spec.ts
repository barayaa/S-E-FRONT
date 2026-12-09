import { TestBed } from '@angular/core/testing';
import { Subject, firstValueFrom, of, throwError } from 'rxjs';
import { LICENSE_REPOSITORY } from './license.repository';
import { LicenseStore } from './license.store';
import { LICENSE_DATE } from './license.clock';
import type { License } from './license.model';
import { TEST_LICENSE } from './license.testing';

describe('État central et expiration des licences', () => {
  it('fait évoluer l’alerte et l’expiration à la date courante sans fausse opération enregistrée', () => {
    let today = '2026-12-01';
    const license = { ...TEST_LICENSE, state: 'issued' as const, endDate: '2026-12-31' };
    TestBed.configureTestingModule({
      providers: [
        { provide: LICENSE_DATE, useValue: () => today },
        { provide: LICENSE_REPOSITORY, useValue: { list: () => of([license]) } },
      ],
    });
    const store = TestBed.inject(LicenseStore);
    expect(store.status(license)).toBe('expiring');
    expect(store.remainingDays(license)).toBe(30);
    today = '2026-12-31';
    store.clock.refresh();
    expect(store.status(license)).toBe('expiring');
    today = '2027-01-01';
    store.clock.refresh();
    expect(store.status(license)).toBe('expired');
    expect(store.summary().active).toBe(0);
    expect(store.summary().expired).toBe(1);
    expect(store.find(license.id)?.history.length).toBe(0);
  });
  it('conserve les écritures reçues pendant une lecture tardive', async () => {
    const response = new Subject<readonly License[]>();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LICENSE_REPOSITORY,
          useValue: {
            list: () => response,
            create: () => of(TEST_LICENSE),
          },
        },
      ],
    });
    const store = TestBed.inject(LicenseStore);
    expect(store.loading()).toBe(true);
    await firstValueFrom(store.create(TEST_LICENSE));
    response.next([]);
    response.complete();
    expect(store.find(TEST_LICENSE.id)?.state).toBe('draft');
    expect(store.summary().total).toBe(1);
    expect(store.loading()).toBe(false);
  });
  it('expose une erreur récupérable et un registre vide', () => {
    let fail = true;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LICENSE_REPOSITORY,
          useValue: { list: () => (fail ? throwError(() => new Error()) : of([])) },
        },
      ],
    });
    const store = TestBed.inject(LicenseStore);
    expect(store.error()).toContain('Impossible');
    expect(store.loading()).toBe(false);
    fail = false;
    store.load(true);
    expect(store.loaded()).toBe(true);
    expect(store.error()).toBe('');
    expect(store.licenses()).toEqual([]);
  });
});
