import { InjectionToken } from '@angular/core';
import type { AppConfiguration } from '../models/app-configuration';

export const APP_CONFIGURATION = new InjectionToken<Readonly<AppConfiguration>>(
  'APP_CONFIGURATION',
);
