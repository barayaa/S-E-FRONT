import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient } from '../../../../core/services/api-client';
import type { TenantSettings } from '../tenant-administration.model';

interface SettingView {
  readonly key: string;
  readonly value: unknown;
  readonly updatedAt: string | null;
}

/**
 * Le backend stocke les paramètres en clé / valeur libres (`/api/v1/settings`).
 * Les préférences d'affichage du front y sont rangées sous le préfixe `ui.`.
 */
const KEYS: Record<keyof TenantSettings, string> = {
  displayName: 'ui.displayName',
  primaryColor: 'ui.primaryColor',
  timezone: 'ui.timezone',
  dateFormat: 'ui.dateFormat',
  digest: 'ui.digest',
  logoDataUrl: 'ui.logo',
};

export const DEFAULT_SETTINGS: TenantSettings = {
  displayName: '',
  primaryColor: '#1f5fd6',
  timezone: 'Africa/Niamey',
  dateFormat: 'dd/MM/yyyy',
  digest: false,
  logoDataUrl: '',
};

@Injectable({ providedIn: 'root' })
export class OrganizationSettingsService {
  private readonly api = inject(ApiClient);

  get(): Observable<TenantSettings> {
    return this.api.get<SettingView[]>('/settings').pipe(map(toTenantSettings));
  }

  save(settings: TenantSettings): Observable<TenantSettings> {
    const body = Object.fromEntries(
      (Object.keys(KEYS) as (keyof TenantSettings)[]).map((field) => [
        KEYS[field],
        settings[field],
      ]),
    );
    return this.api
      .patch<SettingView[]>('/settings', { settings: body })
      .pipe(map(toTenantSettings));
  }
}

function toTenantSettings(views: readonly SettingView[]): TenantSettings {
  const values = new Map(views.map((view) => [view.key, view.value]));
  const read = <K extends keyof TenantSettings>(field: K): TenantSettings[K] =>
    (values.get(KEYS[field]) as TenantSettings[K] | undefined) ?? DEFAULT_SETTINGS[field];

  return {
    displayName: read('displayName'),
    primaryColor: read('primaryColor'),
    timezone: read('timezone'),
    dateFormat: read('dateFormat'),
    digest: read('digest'),
    logoDataUrl: read('logoDataUrl'),
  };
}
