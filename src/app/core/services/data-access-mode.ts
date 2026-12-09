import { InjectionToken, inject } from '@angular/core';
import { APP_CONFIGURATION } from './app-configuration';
import { environment } from '../../../environments/environment';

export type DataAccessMode = 'demo' | 'api';
/** Choix de source explicite, indépendant de l'optimisation du build production. */
export const DATA_ACCESS_MODE = new InjectionToken<DataAccessMode>('DataAccessMode', {
  providedIn: 'root',
  factory: () => {
    const configuration = inject(APP_CONFIGURATION, { optional: true }) ?? environment;
    return configuration.dataMode === 'demo' ? 'demo' : 'api';
  },
});
/** Refus explicite : aucun repli vers des fixtures lorsque les API seront sélectionnées. */
export function assertDemoAdapter(): void {
  if (inject(DATA_ACCESS_MODE) !== 'demo')
    throw new Error(
      'Adaptateur de démonstration interdit en mode API. Configurez les providers HTTP.',
    );
}
