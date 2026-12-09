import { TestBed } from '@angular/core/testing';
import { APP_CONFIGURATION } from './app-configuration';
import { appConfig } from '../../app.config';
import { environment } from '../../../environments/environment';

describe('public application configuration', () => {
  it('provides the centralized immutable environment', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const config = TestBed.inject(APP_CONFIGURATION);
    expect(config).toBe(environment);
    expect(Object.isFrozen(config)).toBe(true);
    expect(config.apiBaseUrl).toBe('/api');
  });
});
