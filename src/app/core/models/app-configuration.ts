/** Configuration publique frontend, sans secrets ni décision d'authentification. */
export interface AppConfiguration {
  readonly dataMode: 'demo' | 'api';
  readonly production: boolean;
  readonly apiBaseUrl: string;
}
