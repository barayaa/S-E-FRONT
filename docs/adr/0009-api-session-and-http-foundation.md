# ADR 0009 — Session API et socle HTTP

Date : 9 décembre 2026. Statut : **accepté en développement, à valider avant production**.

## Contexte
Le backend S&E (Spring Boot) est disponible : JWT RS256 de 15 minutes, refresh token
opaque à rotation (réutilisation = révocation de la famille), erreurs RFC 7807 avec
`code`, enveloppe `ApiResponse<T>`, pages `{content, page}`. Le tenant (organisation)
est porté par le JWT ; aucun en-tête tenant n'existe.

## Décision
- `core/services/api-client.ts` : seul point d'accès HTTP des dépôts API (préfixe
  `/api/v1`, déballage, pagination, `ApiError`).
- `core/services/auth-session.service.ts` : access token **en mémoire uniquement** ;
  refresh token en **`sessionStorage`** (limité à l'onglet, effacé à la fermeture)
  pour survivre à un rechargement. Un seul renouvellement en vol (rotation stricte).
- `core/interceptors/auth.interceptor.ts` : Bearer sur les seuls appels du backend,
  renouvellement unique sur 401, retour à `/connexion?session=expiree` sinon.
- `core/services/permission-bridge.ts` : traduction des permissions backend vers le
  vocabulaire d'affichage (`module.Mxx.action`). Affichage uniquement, jamais une
  frontière de sécurité.
- Mode choisi par `DATA_ACCESS_MODE` ; `npm run start:api` (environnement `api`).
  Le mode démo reste le défaut et ne touche pas au réseau.

## Alternatives écartées
- Jetons en `localStorage` : exposés à toute XSS et persistants entre onglets.
- Refresh token en cookie `HttpOnly` : préférable en production mais exige une
  évolution backend (émission du cookie, CSRF). **Recommandé pour la mise en production.**

## Conséquences
Fermer l'onglet déconnecte. Le compte bootstrap doit changer son mot de passe
(`mustChangePassword`) : étape gérée dans l'écran de connexion.
