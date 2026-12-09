# ADR 0006 — Administration locale des tenants et frontières d’accès

Date : 2 décembre 2026. Décision frontend provisoire, autorisée pour les étapes 10–14.

Une seule application est conservée. L’espace client utilise un domaine d’administration
local (port injectable, adaptateur mémoire, store, pages lazy), séparé des données et
opérations BINOV. Une Map indexée par tenant évite des collections globales non délimitées.
Le contexte core reçoit des projections de droits et de présentation ; il n’importe pas
les stores des fonctionnalités. Le catalogue et les licences ne sont pas dupliqués.

Les permissions locales sont explicites, cumulées depuis plusieurs rôles et croisées
avec la licence. Rôles prédéfinis protégés, dernier administrateur conservé, délégation
limitée aux droits de l’acteur, confirmations et protection des saisies. Ces règles sont
des hypothèses à harmoniser, pas des contrats Spring Boot validés ni une sécurité serveur.
Le mode API refuse tous ces adaptateurs de démonstration, sans repli automatique.

Les actions locales alimentent un journal et des notifications de l’organisation,
sans réutiliser l’audit central. Les paramètres d’apparence ne modifient pas l’identité
contractuelle. Le logo n’est pas recopié en base64 dans les snapshots d’audit.
La projection minimale des projets reste vide jusqu’à M01, sans faux métier anticipé.

Les mutations mémoire synchrones pourront évoluer vers Observable lors du contrat API.
Pas de serveur mock, protocole de tenant, jeton, email, stockage de fichiers ou nouveau
backend créé. Les tests/recettes sont différés à la demande ; compilation exécutée.
Voir ../integration/TENANT_ADMINISTRATION.md pour les limites et décisions ouvertes.
