# BINOV — instructions de travail

## Produit et périmètre
BINOV est un produit SaaS de suivi-évaluation pour plusieurs organisations.
Lire `docs/SESSION_HANDOFF.md`, `docs/PROJECT_CONTEXT.md`, `docs/PROJECT_ROADMAP.md` et l'architecture avant
une modification structurante. Les dernières instructions explicites de l'utilisateur
prévalent sur une proposition antérieure. Le cahier des charges backend reste à harmoniser.

## Architecture retenue
Une seule application Angular dans `src/`, un `package.json`, une installation,
un build et un déploiement. Aucun workspace multi-applications, aucune bibliothèque
Angular indépendante, Nx, NgRx, microfrontend ou code distant.
Deux espaces fonctionnels : `features/platform-admin` et `features/tenant-workspace`,
séparés par routes, layouts et futures habilitations serveur. `features/auth`
accueillera les parcours d'authentification après accord backend.

- `core/services`, `guards`, `interceptors`, `models` : infrastructure réellement transversale.
- `shared/components`, `directives`, `pipes`, `utils` : présentation et utilitaires indépendants du métier.
- `layouts` : assemblage de la navigation et du contenu des espaces.
- `features` : organisation par besoin métier ; services et modèles propres restent locaux.
- `src/environments` : configuration publique ; aucun secret.
- `src/styles` : tokens et thème commun NG-ZORRO.

Les fonctionnalités peuvent importer core et shared. Core et shared n'importent
ni features ni layouts. Shared ne dépend pas des habilitations de core.
Pas d'import direct de composants/stores d'un autre espace ; utiliser le Router
ou un service partagé réellement justifié. Ne créer ni service universel ni dossiers
vides de dix modules en anticipation.

## Conventions
Standalone Components, TypeScript strict et templates stricts ; SCSS pour les composants,
Less limité au thème NG-ZORRO. Fichiers kebab-case, classes PascalCase, symboles camelCase.
Composants OnPush ; Signals pour les états synchrones, RxJS pour l'asynchrone.
Reactive Forms typés quand des formulaires seront nécessaires. Ne pas dupliquer les
règles de validation métier et de calcul du backend. Routes de fonctionnalités lazy.
Noms techniques anglais, documentation et textes utilisateur français.
Modifier `src/styles/tokens.json`, puis exécuter `npm run tokens:generate`.

## SaaS, sécurité et modularité
Identités centrales, appartenances multiples et habilitations locales. Une base
centrale et une base par tenant, schéma métier commun indépendamment de la licence.
Le backend authentifie, vérifie l'appartenance, la licence, les permissions et les périmètres.
Guards et masquage des boutons ne sont pas des frontières de sécurité.
Authentification, stockage de session et transport tenant ne sont pas encore arrêtés.
Ne pas inventer un token, un header tenant, un guard permissif ou un accès support.

Distinguer session, identité, tenant, projet, licence, modules et permissions effectives.
Changement de tenant : vider les états/caches, annuler les lectures, écarter les réponses
tardives et traiter les saisies non enregistrées. Toute requête capture son tenant au départ.
Clés de cache isolées par session/tenant et paramètres ; aucune donnée sensible persistée
par défaut. Ne jamais inscrire secrets, données personnelles ou identifiants PostgreSQL
côté frontend ou dans des logs.

Conserver M01, M02, M03, M05 comme noyau et M04, M06, M07, M08, M09, M10 comme compléments.
Dépendances techniques, interactions fonctionnelles, offre commerciale et droits individuels
sont distincts. Désactivation : pas de suppression des historiques ; opérations du module
bloquées ; consultation/export encore à valider. Une entrée catalogue ne génère pas de code.

## Méthode et vérifications
Avancer par tranche validée. La tranche graphique contient une connexion locale simulée et un tableau de bord SaaS
fictif, pas un accès métier sécurisé. Ne pas remplacer la simulation par une authentification
réelle sans contrat backend validé. Ne pas implémenter de métier, d'API simulée ou de session complète
sans nouvelle instruction. Documenter les choix structurants par ADR et maintenir la roadmap.

Commandes depuis la racine `suivie_front` :
- `nvm use` si nvm est disponible, sinon sélectionner un Node compatible avec `.nvmrc`.
- `npm install` : première installation ; versionner le lock généré. `npm ci` ensuite.
- `npm start` : application sur 4200.
- `npm run build` et `npm run build:development`.
- `npm test`, `npm run check:structure`, `npm run verify`.

Avant de conclure : inspecter les changements, lancer les contrôles disponibles, les tests
et le build. Pour un changement de structure, vérifier aussi le démarrage. Rapporter
précisément les vérifications impossibles ; ne jamais annoncer un build ou test Angular
réussi sans exécution. Le contrôle structurel n'est pas un compilateur ni un test navigateur.
Si le réseau manque, ne pas multiplier les installations hors ligne : donner la commande
manuelle et conserver le blocage dans la roadmap. Ne pas créer de dépôt Git ou utiliser
une commande destructive pour masquer l'état existant.

## Ajustements utilisateur à préserver
- Ne pas utiliser ni inspecter le navigateur : l’utilisateur effectue la recette visuelle.
- Les dix modules initiaux sont commercialement disponibles/publiés en simulation,
  mais leurs états techniques réels restent non implémentés. Politique centralisée
  dans ModuleCommercialPolicy et DATA_ACCESS_MODE ; aucun repli mémoire en mode API.
- Appliquer ce principe aux futures étapes sans contourner les contrôles métier.
  Voir docs/integration/SIMULATION_POLICY.md et ADR 0005.
- Interfaces sans bandeaux démo, mentions de données fictives, versions décoratives
  ou explications d’implémentation répétitives. Documenter les limites dans les docs.
- L’étape 03 a été autorisée et implémentée. Le 2 décembre 2026, l’utilisateur donne
  priorité aux implémentations des tenants et reporte les tests/contrôles complets.
  Documenter honnêtement les validations en attente ; ne pas utiliser le navigateur.

- Priorité utilisateur actuelle : espace des tenants, étapes 09–14 avant le reste.
  Étape 09 livrée (layout/accueil/projection readonly), prochaine tranche 10. Ne pas
  confondre les pages d’attente avec les interfaces 11–14. Les appartenances locales
  du personnage client sont explicites, jamais tous les tenants du registre BINOV.

- Dernière autorisation : implémenter toutes les étapes 10–14 ensemble, puis revenir
  aux étapes sautées. Ces interfaces sont maintenant livrées en simulation ; prochaine
  reprise prévue à 04. Lire docs/integration/TENANT_ADMINISTRATION.md. Aucun résultat
  de tests antérieurs ne vaut validation de cette tranche. Tests et navigateur différés.

- Étape 04 reprise et implémentée : registre PROVISIONING_REPOSITORY commun à la
  supervision et à l’assistant. Ne pas réintroduire de mutations concurrentes de
  org.provisioning dans l’assistant. Lire docs/integration/PROVISIONING.md.
  Prochaine tranche centrale : 05. Tests et navigateur toujours différés.

- Étape 05 implémentée : CENTRAL_INVITATION_REPOSITORY commun à l’assistant et au
  registre, parcours destinataire via un port public core. L’acceptation manuelle
  provisoire de l’assistant est refusée. Prochaine tranche : 06. Lire
  docs/integration/ADMINISTRATOR_INVITATIONS.md. Identités locales BINOV/client
  séparées ; aucun mot de passe stocké ni identité/jeton réel fabriqué. Tests différés.

- Étape 06 implémentée : OrganizationLifecycleRepository dédié, statut archived,
  archivage/restauration sans effacement et réactivation conditionnelle. Licence et
  statut administratif restent indépendants. Préconditions d’archive provisoires à
  valider ; consulter docs/integration/ORGANIZATION_LIFECYCLE.md. Prochaine tranche 07.
  Tests/recette différés, aucun navigateur, aucune suppression de données historiques.

- Dernière priorité utilisateur : poursuivre les interfaces tenant, puis revenir aux
  étapes centrales sautées 07–08. Tranche 15/M01 frontend implémentée, En attente de
  recette ; lire docs/integration/M01_PROJECTS.md. 09–14 ne sont pas à recommencer.
  Prochaine proposition tenant : 16/M02. Tests/navigateur toujours différés ; compilation
  et structure exécutées. Catalogue commercial et disponibilité technique restent distincts.

- Dernier retour : améliorer la simplicité ET le design du formulaire projet, puis
  poursuivre M02. Ajustement M01 et tranche 16/M02 maintenant implémentés en frontend
  local ; consulter docs/integration/M02_LOGICAL_FRAMEWORK.md. Recette/tests différés,
  association des indicateurs en attente de M03. Prochaine proposition tenant : 17/M03.
  Le répertoire de contexte projet ne donne pas lecture des dossiers complets M01.

- Dernier retour prioritaire : formulaire projet pleine largeur, aucun contenu étroit
  centré ; assistant étape par étape explicitement demandé. M01 désormais en stepper
  cinq étapes. Ensuite étape 17/M03 implémentée et raccordée à M02 ; lire
  docs/integration/M03_INDICATORS.md. En attente de recette, tests/navigateur différés.
  Prochaine proposition : 18/M05. Ne pas changer artificiellement les états techniques
  du catalogue et ne pas réintroduire les bandeaux démo dans les interfaces.

- Dernière instruction : M05 rapidement, uniquement l’essentiel, puis débrief. Socle
  activités/planning/suivi déclaré livré ; étape 18 En cours, pas terminée intégralement.
  Lire docs/integration/M05_EXECUTION.md. Tests/navigateur toujours différés. Présenter
  le débrief avant toute nouvelle tranche ; ne pas lancer automatiquement l’étape 19.

- 9 décembre 2026 : l'utilisateur autorise le raccordement au backend S&E réel. Tranche 1
  (socle HTTP, session JWT, intercepteur, connexion) livrée ; ADR 0009 et
  docs/integration/API_INTEGRATION.md font foi. Le contrat est le code des contrôleurs
  backend, pas une invention front. Prochaine tranche : M0 puis M01, un dépôt HTTP par
  interface existante, mode démo conservé par défaut.

- Style de code demandé par l'utilisateur (9 décembre 2026) : lisible et aéré, comme son
  projet `pressing` (Prettier largeur 100, guillemets simples, une instruction par ligne,
  méthodes courtes et nommées, commentaires français qui expliquent le pourquoi).
  Lancer `npm run format` avant de conclure ; ne plus produire de lignes compactées.

- 9 décembre 2026 : plus aucune démonstration ni donnée codée en dur dans l'espace
  organisation (ADR 0010). Ne pas en réintroduire ; l'espace Administration BINOV reste
  en démonstration tant que l'utilisateur ne demande pas autre chose.
