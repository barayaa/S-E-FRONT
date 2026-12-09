# BINOV — Frontend de suivi-évaluation

Interface Angular de **BINOV**, plateforme SaaS de suivi-évaluation de projets pour les ONG.
Elle consomme l'API Spring Boot **S&E** ([`S-E-BACKEND`](https://github.com/mbkking/S-E-BACKEND)).

> **Pour le dev backend** : ce document décrit ce qui est branché sur l'API, comment lancer
> le front contre ton backend local, et où trouver nos retours (bugs, écarts, évolutions).
> Le contrat de référence reste le code des contrôleurs backend : le front ne l'invente pas.

---

## Sommaire

1. [Ce qui est implémenté](#1-ce-qui-est-implémenté)
2. [Démarrage rapide](#2-démarrage-rapide)
3. [Comptes de test et rôles](#3-comptes-de-test-et-rôles)
4. [Intégration de l'API](#4-intégration-de-lapi)
5. [Retours pour le backend](#5-retours-pour-le-backend)
6. [Architecture du front](#6-architecture-du-front)
7. [Scripts et conventions](#7-scripts-et-conventions)
8. [Documentation](#8-documentation)

---

## 1. Ce qui est implémenté

L'application a **deux espaces** :

| Espace | Route | Source des données |
|---|---|---|
| **Mon organisation** (espace client) | `/tenant-workspace` | **API S&E réelle**, aucune donnée codée en dur |
| **Administration BINOV** (console éditeur) | `/platform-admin` | Démonstration en mémoire (pas encore d'API côté backend) |

### Modules branchés sur l'API

| Module | Écrans | Endpoints principaux |
|---|---|---|
| **Authentification** | Connexion, changement de mot de passe, sessions, déconnexion | `/auth/login`, `/auth/refresh`, `/auth/me`, `/auth/change-password`, `/auth/logout`, `/auth/sessions` |
| **Administration de l'organisation** | Utilisateurs (création, activation, déverrouillage, rôles), rôles et permissions, référentiel géographique (région → village), paramètres, journal d'audit, profil | `/users`, `/roles`, `/permissions`, `/referentials/*`, `/settings`, `/audit-logs` |
| **M01 Projets** | Portefeuille (cartes / tableau, filtres, pagination), création en 6 étapes avec brouillon local, fiche projet, cycle de vie (soumettre → approuver → démarrer → suspendre → clôturer), structure, activités et jalons, budget, échéances, équipe, historique, bailleurs et partenaires | `/projects/**`, `/components/**`, `/subcomponents/**`, `/activities/**`, `/donors`, `/partners`, `/budget-lines` |
| **M02 Cadre logique** | Chaîne Impact → Effet → Produit, théorie du changement, objectifs, versions, circuit de validation | `/projects/{id}/logframes`, `/logframes/**`, `/results/**` — **bloqué par B18** |
| **M03 Indicateurs** | Registre avec taux d'atteinte, fiche, cibles, mesures (saisie → validation / rejet → correction), désagrégations, historique, courbe cumulée | `/indicators/**`, `/targets/**`, `/realisations/**` |
| **M04 Collecte de données** | Formulaires par projet : concepteur de questions (9 types, options, sections, consignes, questions conditionnelles, réordonnancement, aperçu agent en direct), vérification, publication versionnée, fin de collecte, archivage/réouverture ; saisie terrain (GPS, photo, fichier, brouillon), circuit soumission → vérification superviseur → validation finale, renvoi pour correction ou rejet motivé, historique ; intégration de données externes (exports CSV KoboToolbox / ODK / SurveyCTO / tableur) avec correspondance automatique des colonnes, aperçu et rapport ligne à ligne. La saisie hors ligne relève de l'application Android (`/forms/{id}/offline-package`, `/sync/batch`) | `/forms/**`, `/submissions/**`, `/attachments/**`, `/imports/collections` |
| **M5 Exécution** | Taux d'exécution du projet et par composante, activités (filtres retard / bloquées / terminées), déclaration d'avancement, validation ou rejet motivé, correction et version corrective, jalons, file « À valider », actions correctives (ouverture, affectation, points d'avancement, vérification, clôture, annulation), missions de terrain (préparation, départ, retour avec rapport, validation) | `/projects/{id}/execution`, `/activities/{id}/progress`, `/activities/{id}/timeline`, `/progress/**`, `/corrective-actions/**`, `/projects/{id}/field-missions`, `/field-missions/**` |
| **M09 Risques** | Registre priorisé, matrice probabilité × impact cliquable, signalement avec notation guidée, fiche risque (cycle Ouvert → Sous surveillance → Atténué → Clôturé), réévaluations et risque résiduel, mesures d'atténuation (avancement, vérification), lien vers une action corrective, historique | `/risks/**`, `/mitigations/**` |
| **M06 Analyse et reporting** | Analyse consolidée sur un projet ou tous les projets de l'utilisateur, sur une période : chiffres clés (projets actifs, activités terminées et retards, budget consommé, bénéficiaires uniques, risques, recommandations), répartition au choix (statuts, zones, criticité, sexe, âge, niveau d'indicateur), dynamique mensuelle cumulée, atteinte des indicateurs avec seuils 80 % / 50 %, export CSV ; rapports générés par le serveur (PDF, Excel, CSV), circuit brouillon → revue → approbation → publication avec renvoi motivé, téléchargement, partage nominatif avec échéance et retrait | `/dashboards/**`, `/reports/**` |
| **M07 Évaluation** | Évaluations par projet (initiale, mi-parcours, finale, impact) : termes de référence, équipe d'évaluation, méthodes de collecte, notation des six critères CAD-OCDE (note 1–5, poids, analyse, justification) et note globale pondérée, questions évaluatives (7 types de réponse) et réponses, constats classés par importance avec preuves (documents ou références), liste de contrôle avant soumission, circuit planifiée → en cours → soumise → approuvée → publiée avec retour motivé, export PDF/CSV, historique ; recommandations issues des constats, affectation, points d'avancement, mise en œuvre, vérification, clôture ou abandon motivé, retards, avec preuves | `/evaluations/**`, `/evaluation-*/**`, `/findings/**`, `/recommendations/**` |
| **M08 Bénéficiaires** | Registre par projet ou dédoublonné sur tous les projets (chiffres uniques, directs/indirects, ménages), filtres sexe/vulnérabilité, recherche nominative selon le rôle, enregistrement avec détection des doublons pendant la saisie et inscription au projet, fiche (identité, projets, sorties, historique), interventions avec preuves, soumission, validation et rejet motivé | `/beneficiaries/**`, `/interventions/**` |
| **M10 Bibliothèque documentaire** | Dépôt par glisser-déposer (plusieurs fichiers, contrôle format/taille, progression, empreinte SHA-256), classement (projet, catégorie, confidentialité), aperçu et téléchargement par lien temporaire, versions, reprise d'un envoi incomplet, modification, archivage/restauration, contrôle d'intégrité | `/documents/**` |
| **Tableau de bord et synthèse** | Accueil de l'organisation, synthèse par projet (cadre logique, indicateurs, activités, budget, échéances, bénéficiaires uniques, points d'attention : risques critiques, blocages, retards, recommandations en retard) | Agrégation des endpoints ci-dessus |

### Modules pas encore branchés

Tous les modules M01 à M10 sont branchés. Restent l'écran Budget et finances et la vérification
de la Synthèse du projet ; la collecte hors ligne relève de l'application Android.
Les écrans restants existent mais restent masqués : leurs dépôts lèvent « pas encore raccordé »
(`provideNotConnected`), sans aucune donnée de démonstration.

---

## 2. Démarrage rapide

### Prérequis

- **Node 22.23.5** (voir `.nvmrc`) et npm 10
- Le backend **S-E-BACKEND** lancé sur `http://localhost:8080` (Java 21, PostgreSQL)
- Python 3 (uniquement pour le script de données de développement)

### Étape 1 — Lancer le backend

Le backend lit sa configuration dans des variables d'environnement. Exemple de fichier
`.env.backend.local` (à garder **hors du dépôt**) :

```sh
export DB_URL="jdbc:postgresql://127.0.0.1:5432/se"
export DB_USERNAME="se"
export DB_PASSWORD="..."
export SERVER_PORT="8080"
export CORS_ALLOWED_ORIGINS="http://localhost:4200"

# Création de l'organisation et de l'administrateur au premier démarrage
export BOOTSTRAP_ENABLED="true"
export BOOTSTRAP_ORG_CODE="BINOV"
export BOOTSTRAP_ORG_NAME="ONG Binov"
export BOOTSTRAP_ADMIN_EMAIL="admin@binov.dev"
export BOOTSTRAP_ADMIN_PASSWORD="..."
```

```sh
source .env.backend.local
cd S-E-BACKEND
./mvnw spring-boot:run
```

Vérification : `curl http://localhost:8080/actuator/health` doit répondre `"status":"UP"`.

### Étape 2 — Créer les données de développement

Le script crée, **uniquement via l'API**, un compte par rôle métier, trois régions, deux
bailleurs et deux partenaires. Les mots de passe générés sont ajoutés au fichier
d'environnement (jamais affichés).

```sh
python3 tools/dev/seed-dev-data.py ../.env.backend.local
```

### Étape 3 — Lancer le front

```sh
git clone <url-du-depot-front> suivie_front
cd suivie_front
nvm use          # ou tout Node 22 compatible
npm ci
npm start
```

Ouvrir http://localhost:4200 et choisir **« Mon organisation »** sur l'écran de connexion.

Le serveur de développement relaie `/api` vers `http://localhost:8080` (`proxy.conf.json`) :
pas de CORS à gérer en local. Après une modification du proxy, relancer `npm start`.

---

## 3. Comptes de test et rôles

| Compte | Rôle backend | Utilisé pour |
|---|---|---|
| `admin@binov.dev` | ADMIN | Socle uniquement : comptes, rôles, référentiels, paramètres, audit (**aucun droit métier**, voit 403 sur les projets) |
| `coord@binov.dev` | COORD | Crée et pilote les projets, soumet, démarre, valide les mesures |
| `dir@binov.dev` | DIR | Approuve ou retourne les projets, valide |
| `fin@binov.dev` | FIN | Lignes budgétaires |
| `se@binov.dev` | SE | Cadre logique, indicateurs, saisie des mesures |
| `cp@binov.dev` | CP | Chef de projet : déclare et valide l'avancement des activités |
| `sup@binov.dev` | SUP | Superviseur : déclare et valide l'avancement |
| `agent@binov.dev` | AGENT | Agent de terrain : déclare l'avancement |

Mots de passe : dans le fichier d'environnement (`DEV_*_PASSWORD`), après le script de l'étape 2.

Un parcours de recette complet (de la connexion à la validation d'une mesure) est décrit
dans [`docs/guide/RECETTE_API.md`](docs/guide/RECETTE_API.md).

---

## 4. Intégration de l'API

Le socle HTTP est dans `src/app/core` :

| Élément | Rôle |
|---|---|
| `core/services/api-client.ts` | Client unique : préfixe `/api/v1`, déballe l'enveloppe `{ data, meta }`, `all()` parcourt toutes les pages (taille max 100), `patch(path, body, version)` envoie `If-Match` |
| `core/models/api-response.ts` | Types `ApiResponse`, `ApiPage`, et `ApiError.from()` qui lit les erreurs RFC 7807 (`code`, `detail`, `fieldErrors`) |
| `core/services/auth-session.service.ts` | Connexion, jeton d'accès (15 min) en mémoire, refresh token en `sessionStorage` (limité à l'onglet, survit à F5) avec rotation, profil `/auth/me`, `has(permission)` |
| `core/interceptors/auth.interceptor.ts` | Ajoute `Authorization: Bearer`, rafraîchit une fois sur 401, puis déconnecte |
| `core/services/permission-bridge.ts` | Traduit les permissions backend (`project:update`, `indicator:validate_realisation`…) en droits d'écran (`module.M01.update`…) |
| `api-tenant-workspace-source.ts` | `API_CONNECTED_MODULES` : liste des modules branchés (`M01`, `M02`, `M03`, `M05`, `M09`, `M10`) |

**Règles suivies côté front**

- Le backend reste seul juge : masquer un bouton n'est pas une sécurité, chaque refus serveur
  (403, 409, 422) est affiché tel quel à l'utilisateur.
- Aucune règle de calcul métier dupliquée : taux d'atteinte, performance, transitions
  et contrôles de soumission viennent du serveur.
- Séparation des tâches respectée : l'auteur d'une saisie ne voit pas le bouton de validation.
- Aucun secret côté front ; seule une préférence d'affichage et le brouillon de création de
  projet sont gardés dans le navigateur.

---

## 5. Retours pour le backend

Tous les écarts relevés pendant l'intégration sont tenus à jour dans
**[`docs/integration/BACKEND_TOPO.md`](docs/integration/BACKEND_TOPO.md)** (points B1 à B49).

Les plus importants :

| Point | Sujet | Impact |
|---|---|---|
| **B18** | `LazyInitializationException` sur `LogframeResult.indicatorIds` : 500 sur `GET /logframes/{id}`, `/diagram`, `/theory-of-change`, `GET/PATCH /results/{id}` dès qu'un résultat existe | **Bloque M02**. Correctif proposé : `Set.copyOf(...)` dans `LogframeService` (vers la ligne 1004) |
| B14 | Un admin au périmètre organisation ne peut pas affecter un rôle limité à une région (404) | Affectations régionales impossibles |
| B21 | Une mesure ventilée n'entre pas dans le total de l'indicateur | Règle à confirmer |
| B23 | Pas d'axes stratégiques au-dessus des composantes | Structure de projet incomplète |
| B24 | Pas de budget par composante / sous-composante | Suivi budgétaire par volet impossible |
| B25 | Un seul bailleur par projet | Cofinancements non gérés |
| B26 | Pas de secteurs d'intervention | Champ retiré du formulaire |
| B27 | Aucune suppression d'un projet brouillon | Projet créé par erreur impossible à retirer |
| B28 | M5 : l'auteur peut valider sa propre déclaration d'avancement | Séparation des tâches non garantie côté serveur |
| B29 | M5 : une version corrective validée s'ajoute à l'originale | Avancement surévalué |

Le détail de l'intégration, module par module, est dans
[`docs/integration/API_INTEGRATION.md`](docs/integration/API_INTEGRATION.md).

---

## 6. Architecture du front

Une seule application Angular (standalone, OnPush, signals), organisée par besoin métier.

```
src/
├── app/
│   ├── core/                 Socle transversal : API, session, intercepteur, garde, permissions
│   ├── shared/               Composants et pipes sans logique métier
│   ├── layouts/              Navigation des deux espaces
│   └── features/
│       ├── auth/             Connexion, invitation
│       ├── platform-admin/   Console BINOV (démonstration)
│       └── tenant-workspace/ Espace organisation (API)
│           ├── administration/   Utilisateurs, rôles, géographie, paramètres, audit, profil
│           ├── projects/         M01 : portefeuille, fiche, cycle de vie, onglets de détail
│           ├── logical-framework/ M02
│           ├── indicators/       M03
│           ├── execution/        M05
│           ├── risks/            M09
│           ├── documents/        M10
│           ├── home/             Tableau de bord
│           └── synthesis/        Synthèse par projet
├── environments/             Configuration publique (aucun secret)
└── styles/                   Thème, jetons de design, surfaces communes
```

Chaque module branché suit le même schéma : un **service HTTP** qui parle à l'API
(`*-api.service.ts` ou `http-*.repository.ts`), un **modèle** qui reprend les formes du
backend (`*-api.model.ts`), puis des **composants** qui n'appellent jamais l'API directement.

Choix structurants : [`docs/adr/`](docs/adr) (notamment ADR 0009 « session et socle HTTP »
et ADR 0010 « espace organisation 100 % API »).

---

## 7. Scripts et conventions

| Commande | Effet |
|---|---|
| `npm start` | Serveur de développement sur http://localhost:4200, avec proxy vers le backend |
| `npm run build` | Build de production dans `dist/` |
| `npm run build:development` | Build de développement (plus rapide) |
| `npm test` | Tests de structure et tests unitaires (Vitest) |
| `npm run check:structure` | Vérifie les frontières d'import et l'hygiène des fichiers |
| `npm run format` | Formatage Prettier |
| `npm run verify` | Structure + tests + build |

**Pile** : Angular 22, NG-ZORRO 22, RxJS 7.8, TypeScript strict, SCSS, Vitest.

**Conventions** : composants standalone et OnPush, signals pour l'état, RxJS pour
l'asynchrone, formulaires réactifs typés, Prettier (largeur 100, guillemets simples).
Code et noms techniques en anglais, textes et commentaires en français.

---

## 8. Documentation

| Document | Contenu |
|---|---|
| [`docs/integration/API_INTEGRATION.md`](docs/integration/API_INTEGRATION.md) | Intégration étape par étape, endpoints utilisés |
| [`docs/integration/BACKEND_TOPO.md`](docs/integration/BACKEND_TOPO.md) | Routes du backend et retours B1–B51 |
| [`docs/cadrage/M11_GESTION_FINANCIERE.md`](docs/cadrage/M11_GESTION_FINANCIERE.md) | Cadrage du futur module M11 Gestion financière (SYCEBNL, circuits de validation, exemple complet) |
| [`docs/guide/RECETTE_API.md`](docs/guide/RECETTE_API.md) | Parcours de test complet, rôle par rôle |
| [`docs/SESSION_HANDOFF.md`](docs/SESSION_HANDOFF.md) | Dernier état d'avancement |
| [`docs/architecture/`](docs/architecture) | Architecture front et design system |
| [`docs/adr/`](docs/adr) | Décisions d'architecture |
