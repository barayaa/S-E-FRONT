import type { InjectionToken, Provider } from '@angular/core';

/**
 * Module pas encore raccordé au backend : chaque appel échoue avec un message clair.
 * Les écrans gèrent déjà ces erreurs, et le module reste absent du menu tant qu'il ne
 * figure pas dans `API_CONNECTED_MODULES`. Retirer cet appel une fois le dépôt HTTP écrit.
 */
export function provideNotConnected<T extends object>(
  token: InjectionToken<T>,
  moduleName: string,
): Provider {
  return { provide: token, useFactory: () => notConnected<T>(moduleName) };
}

function notConnected<T extends object>(moduleName: string): T {
  const message = `Le module « ${moduleName} » n’est pas encore raccordé au serveur.`;

  return new Proxy({} as T, {
    get: () => () => {
      throw new Error(message);
    },
  });
}
