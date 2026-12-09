# Architecture frontend — application unique

## Décision en vigueur
Une seule application Angular `suivie_front`, un manifeste racine, un `node_modules`,
un build et un déploiement. La restructuration multi-projets a été annulée sur demande
explicite de l'utilisateur. Aucun `projects/`, `ng-packagr`, alias `@binov/*` ou
bibliothèque indépendante ne doit être réintroduit sans nouvelle décision.

## Organisation
- `core/services` : configuration et futures infrastructures partagées.
- `core/models` : types transversaux minimaux, pas tous les modèles métier.
- `core/guards`, `core/interceptors` : emplacements réservés, sans faux contrôles permissifs.
- `shared` : UI et utilitaires réutilisables indépendants du contexte SaaS.
- `layouts` : enveloppes minimales distinctes des deux espaces.
- `features/auth` : connexion et récupération locales de démonstration ; authentification réelle à intégrer.
- `features/platform-admin` et `features/tenant-workspace` : routes lazy et présentations minimales.
- `src/environments` : configuration publique centralisée, remplacée en développement.
- `src/styles` : palette, tokens, styles globaux et thème Less.

Dans chaque fonctionnalité future : conserver pages, services, modèles et état ensemble.
Créer des sous-dossiers seulement quand leur contenu le justifie. Les ressources
réellement communes seront extraites après identification de leur propriétaire ; aucun
modèle unique gigantesque. Partager les références, pas les stores internes d'autres features.

## Dépendances et état
Features → core/shared ; layouts → Router/shared ; core et shared ne dépendent pas
des fonctionnalités. Shared reste indépendant de core. Aucun appel direct entre composants
d'espaces différents. Le routing conserve le contexte demandé, revérifié côté serveur.
État local par défaut ; Signals pour les données synchrones et RxJS pour HTTP/annulation.
Pas de NgRx, Nx, service CRUD générique ou bus global prématuré.

Séparer session, identité, appartenances, tenant, projet, licence et permissions effectives.
Backend source de vérité. Caches isolés par session/tenant/paramètres, vidés au changement
de contexte ; réponses anciennes écartées. Les écritures déjà reçues par le serveur ne
sont pas annulées simplement par une navigation. Pas de persistance sensible par défaut.

## Routing et sécurité
`/` redirige vers `/connexion`. `/mot-de-passe-oublie` présente la récupération simulée.
`/platform-admin` utilise un layout et des routes lazy, avec tableau de bord SaaS fictif.
`/tenant-workspace` conserve sa fondation initiale hors du périmètre de cette refonte.
DemoSessionService ne conserve qu'un booléen en mémoire. Le demoAccessGuard guide la
démonstration sans protéger de données réelles. Aucune authentification réelle ni
transport tenant n'est fixé. Les identifiants saisis ne sont jamais transmis ni persistés.

Le catalogue M01–M10 distingue implémentation livrée, publication catalogue,
attribution de licence et actions autorisées. Une licence n'invente pas une route absente.
Les fonctions essentielles ne dépendront pas des modules complémentaires.

## Technique
Cible : Angular 22.2.6, build/CLI 22.2.7 et TypeScript ~6.0.3 ; NG-ZORRO 22.2.1.
Le squelette d'origine était Angular 18.2 hors support ; l'outillage cible est conservé,
seule l'organisation frontend est simplifiée. Node 22.23.5 disponible et recommandé.
Standalone explicite, strict TS/templates, OnPush, configuration zoneless native de la cible.
HttpClient fourni sans interceptor d'authentification ou de tenant inventé.

SCSS pour l'application, Less uniquement pour personnaliser NG-ZORRO. Pas d'ECharts,
Leaflet, Playwright ou framework supplémentaire à cette étape.

## Qualité et validation
Tests structurels Node sans dépendance et tests Angular via le builder unit-test/Vitest.
Le contrôle d'import est limité : il complète mais ne remplace pas le typage et les tests.
Tests Angular : routing lazy, changements d'espace et injection de configuration.
Build production et développement, puis démarrage à vérifier après installation réussie.
Compilation de production et tests Angular réussis ; la recette Chrome est laissée à l'utilisateur.

## Tranche Organisations — 1er décembre 2026

`features/platform-admin/organizations` regroupe modèles provisoires, champs,
repository injectable, fixtures, store et pages liste/création/fiche/modification.
Le dashboard du même espace utilise `OrganizationStore` ; aucune remontée de cette
logique dans core/shared. Les quatre routes Organisations restent lazy. L’adaptateur
mémoire pourra être remplacé via `ORGANIZATION_REPOSITORY` après validation des contrats.
Les flux de lecture/écriture utilisent RxJS, les états et projections utilisent Signals.
Aucune persistance navigateur ni nouvelle dépendance. Voir `../integration/ORGANIZATIONS.md`.

## Tranche Catalogue — 1er décembre 2026

`features/platform-admin/catalog` porte le référentiel unique des modules, le port
CatalogRepository, l’adaptateur mémoire, les règles de graphe, CatalogStore et les trois
pages lazy (grille, formulaire création/édition, fiche). Le dashboard et les libellés
Organisations consomment ce store du même espace, sans déplacement dans core/shared.
Les conditions commerciales restent distinctes du graphe technique et des interactions.
Développement, disponibilité et publication restent distincts et non modifiables par
formulaire ; la déclaration ne crée aucune implémentation. Voir ADR 0003 et CATALOG.md.

## Tranche Licences — étape 02

`features/platform-admin/licenses` contient règles/modèles, horloge civile testable,
port LicenseRepository, adaptateur mémoire, LicenseStore et pages lazy. L’adaptateur
initialise une fois ses exemples depuis les repositories Organisations/Catalogue.
Aucune dépendance à OrganizationStore dans le repository : éviter une boucle d’injection.
OrganizationStore consomme LicenseStore pour projeter les états et modules ; le dashboard
lit cette même source. Les champs bruts des organisations sont des instantanés de migration.
Aucun service générique, backend simulé distant ou nouvelle dépendance. Transitions
licence distinctes du statut tenant ; éligibilité commerciale distincte de la préparation
et disponibilité technique. Voir ADR 0004 et integration/LICENSES.md.

## Politique centrale de simulation et séparation API

AppConfiguration.dataMode et DATA_ACCESS_MODE sélectionnent explicitement demo ou api.
ModuleCommercialPolicy projette les seuls indicateurs commerciaux de démonstration ;
le modèle conserve séparément l’état technique et la publication réels. Les règles
licences et adaptateurs utilisent la même politique ; les composants ne contiennent
pas de dérogations dispersées. Les adaptateurs mémoire, la session et le guard de
démo sont refusés en mode api. Aucun repli en cas d’échec HTTP. Les futurs providers
HTTP et l’authentification réelle seront raccordés avec Spring Boot, qui garde tous
les contrôles effectifs. Voir integration/SIMULATION_POLICY.md et ADR 0005.

## Étape 03 — orchestration de l’ouverture

organization-opening conserve le parcours dans la fonctionnalité Organisations et
réutilise LicenseFormComponent via forOrganization/saved. OrganizationOpeningRepository
est le port de commandes distinct du CRUD ; l’adaptateur mémoire lit les références
et utilise openingIssues puis une écriture limitée dans l’adaptateur Organisations.
OrganizationStore publie les résultats vers les écrans et le dashboard. Aucun store
supplémentaire de parcours, endpoint inventé ou backend simulé. Reprise déduite des
états, données en mémoire, mode API refusant ces adaptateurs. Les étapes 04/05 conservent
leurs parcours de supervision détaillés. Voir integration/ORGANIZATION_OPENING.md.

## Espace tenant — étape 09

Le layout client consomme TenantWorkspaceContext et TENANT_WORKSPACE_SOURCE dans core.
Une composition à la racine `tenant-workspace-source.ts` projette les repositories
existants sans import direct entre espaces. Provider au niveau route client, identités
locales explicites, modèle readonly, aucun backend ni nouveau référentiel dupliqué.
Les pages et routes sont lazy ; Sidebar est paramétrée pour les deux espaces.
Les garde-fous UI ne sont pas une sécurité serveur. Les contrôles complets de contexte
et d’habilitation appartiennent à 10. Voir integration/TENANT_WORKSPACE.md.

## Administration tenant — étapes 10 à 14

Le domaine `tenant-workspace/administration` contient modèle, registre de permissions,
port, adaptateur mémoire par tenant, store et pages lazy. Le provider du repository est
explicitement lié dans les routes clientes, avec le store et les guards. Core ne dépend
pas de ce domaine : le store lui projette droits et présentation. Pas d’import de store
BINOV ou de second référentiel de modules. Les mutations locales sont synchrones ;
le port évoluera en Observable lors de l’intégration HTTP validée. Aucun faux serveur,
transport tenant ou protocole de session créé. Voir integration/TENANT_ADMINISTRATION.md.

## Provisionnement — étape 04

Domaine local platform-admin/provisioning : port Observable list/execute/changes$,
adaptateur mémoire, règles et store, deux pages lazy. L’adaptateur d’ouverture délègue
les commandes de préparation au même repository ; pas de seconde source d’opérations.
La publication d’un résultat actualise aussi OrganizationStore, qui alimente le dashboard.
Le repository mémoire dépend des repositories bruts, jamais d’OrganizationStore, pour
éviter une boucle d’injection. Les capacités manuelles sont réservées à la simulation,
refusée en mode API. Aucun secret ou SQL exposé. Voir integration/PROVISIONING.md.

## Invitation principale et parcours public — étape 05

CentralInvitationRepository et son store vivent dans platform-admin/invitations. Le
repository dépend des sources brutes ; OrganizationStore écoute changes$ sans boucle
de store. L’assistant délègue au registre les invitations et l’activation.
Un DTO/port public dans core et une composition à la racine relient le composant auth
au registre, sans import direct entre espaces. Les secrets ne passent pas dans le port
mémoire. L’identité locale explicite est distincte du contexte tenant et de la licence ;
les changements de personnage invalident ce contexte avant les contrôles. Aucun
protocole réel de session ou de token n’est fixé. Voir integration/ADMINISTRATOR_INVITATIONS.md.

## Cycle de vie des organisations — 06

Règles, port Observable/changes$, adaptateur et composant sont maintenus dans le domaine
Organisations. Le repository s’appuie sur les sources brutes, jamais OrganizationStore,
qui consomme ses événements sans boucle d’injection. L’écriture interne est limitée au
statut, aux métadonnées et à l’historique. Les domaines Licence/Invitations/Provisionnement
restent propriétaires de leurs opérations. Aucun service universel ou backend additionnel.
Voir integration/ORGANIZATION_LIFECYCLE.md pour concurrence et conservation provisoires.
