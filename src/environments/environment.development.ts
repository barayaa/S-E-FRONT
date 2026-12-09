import type { AppConfiguration } from '../app/core/models/app-configuration';

export const environment = Object.freeze({
  production: false,
  dataMode: 'demo',
  apiBaseUrl: '/api',
} satisfies AppConfiguration);
