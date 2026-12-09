# Raccordement du frontend au backend S&E

État au 9 décembre 2026. Contrat de référence : code des contrôleurs du backend
(`S-E-BACKEND/src/main/java/com/ong/se/**/api`) et Swagger `http://localhost:8080/swagger-ui.html`.

## Lancer en local
1. `./start-backend.sh` (racine `suivie_evaluation`) : PostgreSQL 17 dédié sur 55432
   (`.postgres-se-17`), puis backend sur 8080. Le backend exige PostgreSQL ≥ 15
   (`UNIQUE NULLS NOT DISTINCT`) ; l'ancien cluster 14 (`.postgres-se`) est conservé, arrêté.
2. `npm run start:api` dans `suivie_front` : Angular en mode API, proxy `/api` → 8080.
3. Compte de développement : `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` dans
   `suivie_evaluation/.env.backend.local` (hors dépôts). Changement de mot de passe imposé
   à la première connexion.

## Socle livré (tranche 1)
Client HTTP, erreurs normalisées, session JWT, intercepteur, garde de l'espace
organisation, connexion réelle, changement de mot de passe imposé, déconnexion,
pont de permissions, client M6 des tableaux de bord. Voir ADR 0009.
Vérifié contre le backend réel : login, `/auth/me`, rotation du refresh token,
refus du jeton rejoué, 401 sans jeton, proxy Angular.

## Points de vigilance constatés sur le backend réel
- **ADMIN = administrateur du socle** : utilisateurs, rôles, paramètres, audit, imports ;
  **aucun droit métier** (ni `project:read`, ni tableaux de bord). Pour la recette métier,
  créer un utilisateur DIR ou COORD via `/api/v1/users`.
- Pas d'administration SaaS multi-organisations dans le backend : l'espace
  « Administration BINOV » reste en démonstration ; la connexion API ouvre l'espace organisation.
- Pas de licence ni de catalogue commercial côté backend : à arbitrer.

## Tranche 2 — Projets (M01), livrée le 9 décembre 2026
- `projects/http-project.repository.ts` : liste (toutes les pages), fiche complète
  (détail, zones, partenaires, composantes et sous-composantes), création, modification
  avec `If-Match`, zones, partenaires, objectif général, structure, workflow.
- `projects/project-api.model.ts` (contrat) et `project-api.mapper.ts` (traductions pures).
- Statuts front ajoutés : `submitted` (Soumis) et `approved` (Approuvé). Workflow API :
  Brouillon → Soumis → Approuvé → En cours ↔ En pause → Clôturé ; retour pour correction.
- Ce que le backend ne sait pas stocker (programmes, secteurs, plusieurs financements,
  équipe, jalons, axes, budget par composante) est **refusé avec un message clair**,
  jamais ignoré en silence.
- `administration/http-tenant-administration.repository.ts` : lecture seule
  (utilisateur courant et droits effectifs, utilisateurs, régions, bailleurs, partenaires).
- `api-tenant-workspace-source.ts` : espace organisation construit depuis `/auth/me` ;
  menu limité aux modules raccordés (`API_CONNECTED_MODULES`, aujourd'hui M01 à M10).
- `data-source.providers.ts` : `provideDataSource` (démo ou HTTP) et `provideDemoOnly`
  (modules non raccordés : message « pas encore raccordé » en mode API).
- Dépôts et stores M01 et administration désormais asynchrones (`Observable`).

Vérifié contre le backend réel (script de rejeu, mêmes requêtes que le dépôt) :
création, modification, conflit de version 409, zones, partenaires, composantes,
objectif, soumission (COORD), approbation (DIR), démarrage (COORD), tableau de bord.
Tests : 6 nouveaux (`http-project.repository.spec.ts`).

### Jeu de développement local
Comptes `admin@binov.dev` (socle), `dir@binov.dev` (approuve), `coord@binov.dev`
(crée et pilote) ; mots de passe dans `.env.backend.local` (`DEV_*_PASSWORD`).
Régions Niamey, Zinder, Tahoua ; bailleurs UE, AFD ; partenaires Croix-Rouge
nigérienne, ONG Karkara. Pour tester les projets : se connecter avec `coord@binov.dev`.

## Étape 1 terminée — fiche projet complète (9 décembre 2026)
Onglets de la fiche projet, chargés à l'ouverture seulement (`projects/details/`) :
- **Activités** : par sous-composante (obligatoire côté backend), création, modification,
  blocage motivé, annulation, clôture, jalons et livrables (création, atteinte, suppression).
  La clôture exige la quantité validée en M5 : message du serveur affiché tel quel.
- **Budget** : lignes prévu / engagé / réalisé, totaux par devise ; visible avec `budget:read`
  (rôle Finance uniquement), modifiable avec `budget:manage`.
- **Échéances** : calendrier du projet (périodes et jalons), remplacé en bloc.
- **Équipe et partenaires** : affectation et retrait historisé des membres.
- **Historique** : journal du serveur, actions traduites en français.
- Page **Bailleurs et partenaires** (`modules/M01/bailleurs-et-partenaires`) : création,
  modification, types du backend, archivage motivé, restauration.
Vérifié contre le backend réel pour chaque appel ; 4 tests de service ajoutés.
Compte de test finance : `fin@binov.dev` (`DEV_FIN_PASSWORD`).

## Étape 2 terminée — administration (9 décembre 2026)
Chaque écran a son service HTTP (`administration/<domaine>/*.service.ts`) :
- **Utilisateurs** : liste paginée côté serveur (recherche, état), fiche, création avec mot de
  passe temporaire affiché une seule fois (transmis par l'état de navigation, jamais stocké),
  modification, désactivation / réactivation, déverrouillage, rôles avec périmètre
  (organisation, projet via `/projects/metadata`, région), retrait de rôle.
- **Rôles** : rôles système consultables et duplicables, rôles personnalisés modifiables,
  permissions cochées depuis le catalogue `/permissions` (40 domaines, 205 permissions).
- **Référentiel géographique** : région → département → commune → village, création,
  renommage, désactivation (pas de suppression).
- **Paramètres** : préférences d'affichage stockées côté serveur sous les clés `ui.*`
  (nom affiché, couleur, fuseau, format de date) ; onglet Licence retiré.
- **Journal d'audit** : paginé côté serveur, filtres rubrique, résultat et période.
- **Mon profil** : identité, changement de mot de passe, sessions ouvertes (fermeture une à
  une ou toutes les autres), double authentification (activation par clé et code, désactivation).
Vérifié contre le backend réel ; 6 tests de service ajoutés.

## Étape 3 — cadre logique (M2), 9 décembre 2026 : front prêt, bloqué par B18
Nouveau module aligné sur le backend (`logical-framework/logframe.*`) :
- chaîne stricte Impact unique → Effets → Produits ; inspecteur latéral (code, intitulé,
  description, sources de vérification), hypothèses et conditions externes, activités du
  projet rattachées aux Produits ;
- théorie du changement : problème, causes, changements attendus, logique de chaîne,
  conditions externes ; objectifs général et spécifiques du projet (M1) ;
- workflow brouillon → soumis → validé → publié, retour motivé, séparation des tâches
  (le soumissionnaire ne valide pas), nouvelle version par copie ; versions et historique.
- Rôles : SE crée, modifie et soumet ; COORD et DIR valident et publient.
  Compte de test : `se@binov.dev` (`DEV_SE_PASSWORD`).
- Ancien écran supprimé ; `logical-framework.model.ts` et le dépôt « non raccordé » restent
  pour les modules indicateurs, rapports et synthèse jusqu'à leur intégration.
Vérifié contre le backend : création, théorie du changement, ajout de l'impact. **La suite
(lecture d'un cadre avec résultats) est bloquée par l'anomalie backend B18.** 3 tests ajoutés.

## Étape 4 terminée — indicateurs (M3), 9 décembre 2026
Module réécrit sur le contrat backend (`indicators/indicator-api.*`, `indicators-page`,
`indicator-form`, `indicator-view`) :
- registre du projet avec taux d'atteinte calculé par le serveur et synthèse ;
- fiche (type, niveau, unité, référence, sens, méthode de calcul, fréquence, responsable) ;
- mesures : saisie (soumise d'office), validation ou rejet motivé par un autre utilisateur,
  correction et renvoi après rejet, ventilation par désagrégation ;
- cibles par période, désactivation sans effacement ; désagrégations ; historique traduit ;
- courbe cumulée des mesures validées face à la cible.
Rôles : SE crée et mesure ; COORD, DIR et CP valident et gèrent les cibles.
Vérifié contre le backend réel (cycle complet) ; 4 tests ajoutés.

## Étapes 5 à 11 — modules M05 à M10 et synthèse (9 décembre 2026)

Chaque module a son modèle (`*-api.model.ts`, copie du contrat backend) et son service
(`*-api.service.ts`) ; les écrans n'appellent jamais `HttpClient` directement.

| Module | Dossier | Fichiers principaux | Endpoints |
|---|---|---|---|
| M05 Exécution | `execution/` | `execution-api.*`, `activity-execution`, `corrective-action*`, `field-mission*` | `/activities/**`, `/corrective-actions/**`, `/field-missions/**` |
| M09 Risques | `risks/` | `risk-api.*`, `risks-page`, `risk-detail`, `risk-score-picker` | `/risks/**`, `/mitigations/**` |
| M10 Bibliothèque | `documents/` | `document-api.*`, `documents-page`, `evidence-field`, `evidence-list` | `/documents/**` |
| M08 Bénéficiaires | `beneficiaries/` | `beneficiary-api.*`, `beneficiaries-page`, `beneficiary-form`, `beneficiary-detail` | `/beneficiaries/**`, `/interventions/**` |
| M04 Collecte | `collection/` | `collection-api.*`, `collection-page`, `form-designer`, `form-renderer`, `submission-page`, `collection-import*` | `/forms/**`, `/submissions/**`, `/attachments/**`, `/imports/collections` |
| M07 Évaluation | `evaluation/` | `evaluation-api.*`, `evaluations-page`, `evaluation-detail`, `recommendations` | `/evaluations/**`, `/evaluation-*/**`, `/findings/**`, `/recommendations/**` |
| M06 Analyse et reporting | `reporting/` | `reporting-api.*`, `reporting-page`, `analysis`, `reports` | `/dashboards/**`, `/reports/**` |
| Synthèse du projet | `synthesis/` | `project-synthesis` | M01, M02, M03, M05, `/dashboards/projects/{id}`, `/recommendations` |

Points communs :
- **Pièces justificatives** : `binov-evidence-field` dépose un document (catégorie « Pièce
  justificative », confidentialité projet) ou le choisit dans la bibliothèque ; ses
  identifiants partent dans `evidenceDocumentIds`. `binov-evidence-list` les affiche.
- **Droits** : chaque bouton est conditionné par la permission backend
  (`AuthSessionService.has`) ; le serveur reste la seule frontière de sécurité.
- **Paramètres de route** lus par `toSignal(route.paramMap)` (pas de liaison des entrées de
  composant aux paramètres dans cette application).
- **Styles communs** des modules : `workspace-common.scss` (tiroirs, formulaires, étapes,
  chronologie, pastilles d'état).

Particularités :
- **M04** : l'import accepte un export KoboToolbox, ODK, SurveyCTO ou un tableur ; les colonnes
  sont reconnues automatiquement, les valeurs converties, puis le fichier part au format du
  serveur (`clientUuid`, `payloadJson`…). Un identifiant non UUID devient un UUID stable
  (SHA-256) pour que le serveur écarte les doublons à la réimportation. La connexion directe à
  l'API Kobo doit se faire côté serveur (jeton), voir B43. **Pas de saisie hors ligne dans le
  site** : elle relève de l'application Android (`/forms/{id}/offline-package`, `/sync/batch`).
- **M06** : les rapports « Réalisations » et « Bénéficiaires » ne sont pas proposés (B46) ;
  la période est enregistrée mais ignorée par le serveur (B47) ; « Publier » n'apparaît
  qu'après approbation (B48) ; partage nominatif seulement (B49).
- **M07** : la soumission reprend les contrôles du serveur (période, méthode, critère,
  questions obligatoires) dans une liste « Avant de soumettre ».
- **Synthèse** : chaque bloc est chargé séparément ; une source refusée (403) ou en erreur
  n'empêche pas d'afficher les autres.

## État des modules

| Module | État |
|---|---|
| M01, M03, M04, M05, M06, M07, M08, M09, M10 | Raccordés |
| M02 Cadre logique | Raccordé, **bloqué par B18** dès qu'un cadre contient un résultat |
| Budget et finances (`/finances`) | **Masqué** : deviendra le module complémentaire M11, voir `../cadrage/M11_GESTION_FINANCIERE.md` |
| Administration BINOV (console éditeur) | Démonstration en mémoire : pas d'API SaaS côté backend |

## Vérifications

Prettier et `npm run build:development` à chaque module. Sur décision de l'utilisateur,
**aucun test n'a été écrit ni lancé pour les modules M04 à M10 et la synthèse**, et aucune
vérification n'a été faite dans le navigateur : la recette visuelle est faite par
l'utilisateur (`../guide/RECETTE_API.md`).
