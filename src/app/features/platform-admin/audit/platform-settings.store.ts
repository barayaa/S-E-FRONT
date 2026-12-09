import { Injectable, computed, signal } from '@angular/core';

/** Réglages locaux, en mémoire : aucun stockage navigateur ni envoi serveur. */
export interface PlatformSettings {
  readonly productName: string;
  readonly timeZone: string;
  readonly dateFormat: 'dd/MM/yyyy' | 'yyyy-MM-dd';
  readonly language: 'fr';
  readonly invitationValidityDays: number;
  readonly licenseAlertDays: number;
}
export interface UserPreferences {
  readonly pageSize: 10 | 25 | 50;
  readonly showInfoAlerts: boolean;
}
export interface SettingsEvent {
  readonly id: string;
  readonly date: string;
  readonly title: string;
  readonly detail: string;
  readonly before: Readonly<Record<string, string>>;
  readonly after: Readonly<Record<string, string>>;
}
export const TIME_ZONES: readonly { readonly value: string; readonly label: string }[] = [
  { value: 'UTC', label: 'UTC' },
  { value: 'Africa/Dakar', label: 'Dakar (UTC)' },
  { value: 'Africa/Lagos', label: 'Lagos (UTC+1)' },
  { value: 'Africa/Douala', label: 'Douala (UTC+1)' },
  { value: 'Africa/Nairobi', label: 'Nairobi (UTC+3)' },
  { value: 'Europe/Paris', label: 'Paris (UTC+1/+2)' },
];
export const DATE_FORMATS: readonly {
  readonly value: PlatformSettings['dateFormat'];
  readonly label: string;
}[] = [
  { value: 'dd/MM/yyyy', label: 'jj/mm/aaaa' },
  { value: 'yyyy-MM-dd', label: 'aaaa-mm-jj' },
];
export const DEFAULT_SETTINGS: PlatformSettings = {
  productName: 'BINOV',
  timeZone: 'UTC',
  dateFormat: 'dd/MM/yyyy',
  language: 'fr',
  invitationValidityDays: 7,
  licenseAlertDays: 30,
};
const LABELS: Record<keyof PlatformSettings, string> = {
  productName: 'Nom du produit',
  timeZone: 'Fuseau horaire',
  dateFormat: 'Format de date',
  language: 'Langue',
  invitationValidityDays: 'Validité des invitations (jours)',
  licenseAlertDays: 'Seuil d’alerte de licence (jours)',
};

@Injectable({ providedIn: 'root' })
export class PlatformSettingsStore {
  private readonly values = signal<PlatformSettings>(DEFAULT_SETTINGS);
  private readonly prefs = signal<UserPreferences>({ pageSize: 10, showInfoAlerts: true });
  private readonly log = signal<readonly SettingsEvent[]>([]);
  readonly settings = this.values.asReadonly();
  readonly preferences = this.prefs.asReadonly();
  readonly events = this.log.asReadonly();
  readonly dateTimeFormat = computed(() => `${this.values().dateFormat} HH:mm`);
  save(next: PlatformSettings): void {
    const previous = this.values();
    const keys = (Object.keys(LABELS) as (keyof PlatformSettings)[]).filter(
      (key) => previous[key] !== next[key],
    );
    if (!keys.length) return;
    const pick = (source: PlatformSettings) =>
      Object.fromEntries(keys.map((key) => [LABELS[key], String(source[key])]));
    this.values.set({ ...next });
    this.log.update((events) => [
      {
        id: `SET-${events.length + 1}`,
        date: new Date().toISOString(),
        title: 'Paramètres de la plateforme modifiés',
        detail: keys.map((key) => LABELS[key]).join(', '),
        before: pick(previous),
        after: pick(next),
      },
      ...events,
    ]);
  }
  savePreferences(next: UserPreferences): void {
    this.prefs.set({ ...next });
  }
}
