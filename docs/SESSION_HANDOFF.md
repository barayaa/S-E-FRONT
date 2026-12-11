# Point de reprise — 11 décembre 2026 (M11 lots 3 à 5, veille de présentation)

- Backend (`binov/retours-integration`, `e3df0cf`, V83–V85, non poussé) : trésorerie
  (comptes, virements via 585, arrêtés de caisse, rapprochements), conventions bailleurs
  (tranches, réception D 52x / C 458, situation des fonds, rapport financier), clôture
  (immobilisations, dotations, clôture annuelle, bilan et compte de résultat, export CSV).
  Vérifié : 58/58 (`scratchpad/m11/lot345_check.py`), clôture 14/14 sur une copie de la base.
- Front : onglets Trésorerie, Bailleurs, Clôture et états ; choix « Payé depuis » dans le
  paiement d'une dépense. Build OK. Recette visuelle à faire par l'utilisateur.
- Base locale : décembre 2026 reste ouvert (ne pas clôturer 2026 avant la présentation).
- Prochaine étape : point du matin et préparation de la présentation (projet de démonstration
  propre, déroulé d'une page) ; validation des montages par l'expert-comptable.

---

# Point de reprise — 11 décembre 2026 (M11 lot 2 et écran des dépenses)

- Backend (`binov/retours-integration`) : lot 2 chaîne de la dépense (V80, `f1f4624`),
  vérifié 67/67 deux fois (`scratchpad/m11/lot2_check.py`) ; V81 : COMPTA lit les projets,
  COMPTA et FIN lisent et déposent des documents (pièces).
- Front : module M11 « Finances et comptabilité » visible des demandeurs ; onglets Dépenses
  (corbeille « À traiter par moi »), Écritures, Balance, Grand livre, Plan de comptes,
  Périodes, Paramètres et fournisseurs ; formulaire de demande (disponible de la ligne,
  plafond, devis) ; fiche avec frise, pièces, trace, écritures et panneau « À faire »
  piloté par `availableActions`.
- Guide pas à pas : `guide/GUIDE_PAS_A_PAS.md` (à jour).
- Comptes de test en base locale : cp, coord, dir, compta, fin `.test@binov.local`.

---

# Point de reprise — 11 décembre 2026 (M11 lot 1)

M11 lot 1 « socle comptable » livré et vérifié de bout en bout.
- Backend (`binov/retours-integration`, commits `16eb0a0`, `1140f74`, V79) : rôle COMPTA,
  plan de comptes, journaux, périodes, écritures, extourne, grand livre, balance ; R5, R6,
  R7 vérifiés en conditions réelles (14/14 contrôles, script
  `scratchpad/m11/lot1_check.py`). Comptes de test en base locale :
  `compta.test@binov.local` (COMPTA) et `fin.test@binov.local` (FIN).
- Front : module M11 « Gestion financière et comptable » au catalogue, raccordé ; route
  `/tenant-workspace/modules/M11` (`features/tenant-workspace/accounting/`) : onglets
  Écritures, Balance, Grand livre, Plan de comptes, Périodes ; éditeur d'écriture
  (brouillon, équilibre en direct, validation par un tiers, extourne, suppression).
  Les boutons suivent `availableActions` renvoyé par le serveur.
- L'ancien écran `/finances` (démonstration) reste masqué.
- Données de test laissées en base locale : plan de comptes par défaut, deux écritures
  « [TEST M11] », novembre 2026 clôturé.

Suite : recette de l'écran par l'utilisateur, puis M11 lot 2 (chaîne de la dépense,
validation par le coordinateur).

---

# Point de reprise — 11 décembre 2026 (connecteurs)

B43 livré : connecteurs KoboToolbox / ODK Central.
- Backend (`binov/retours-integration`, commit `ac7b9d8`, V78) : le serveur récupère les
  soumissions (bouton ou toutes les 30 min), les crée soumises au nom de l'auteur du
  connecteur ; jeton chiffré, jamais renvoyé ; HTTPS et adresse publique obligatoires.
- Front : page Collecte → « Connecteurs Kobo / ODK » (`collection/connectors-panel.*`) :
  créer, tester et relier les champs, synchroniser, suspendre, supprimer.
- B41 côté front : un agent (`submission:read_own`) voit maintenant ses collectes.
- Non testé contre un vrai serveur Kobo / ODK : à faire par l'utilisateur avec un compte
  Kobo (jeton dans « Account settings ») ou un compte de service ODK Central.

---

# Point de reprise — 11 décembre 2026 (suite)

Décision de l'utilisateur : on corrige nous-mêmes le backend sur la branche locale
`binov/retours-integration` (dépôt `S-E-BACKEND`), sans pousser sans son accord.
Bilan : `integration/BACKEND_TOPO.md` § 7. B31 à B54 traités ou arbitrés, sauf B43.

Front adapté (même jour) : boutons masqués selon les règles serveur (évaluation soumise par
soi, intervention créée par soi, rapport demandé par soi, vérification d'une mesure),
connexion qui demande le code sur `MFA_REQUIRED` en gardant le mot de passe, structure
du projet déplaçable (détacher une composante, déplacer une sous-composante), courbe
budgétaire dans la devise du projet.

Suite : recette par l'utilisateur sur le backend local (`./start-backend.sh`),
connecteur Kobo/ODK (B43), puis M11 lot par lot.

---

# Point de reprise — 11 décembre 2026

Pull du backend (23 commits, V69 à V75). Bilan détaillé : `integration/BACKEND_TOPO.md` § 6.
B1 à B30 sont traités ; B31 à B51 ne le sont pas ; une « chaîne financière » a été ajoutée
dans la base sous l'étiquette B31-B36, hors cadrage M11 (à trancher avec le développeur).

Front, lot M01 raccordé aux évolutions du backend :
- Fiche projet chargée en un appel (`?expand=zones,partners,structure,team`) + calendrier.
- Programmes, rattachement à un programme, secteurs et financements multiples enregistrés
  (plus de blocage `unsupportedFields`, sauf budget d'axe ≠ somme de ses composantes).
- Structure : axes, budgets des composantes et sous-composantes, suppressions.
  Logique dans `projects/project-structure-plan.ts` (suppressions des feuilles vers les axes,
  baisses de budget d'abord, puis créations du haut vers le bas). Limites : B52.
- Onglet « Secteurs » dans la page Bailleurs, partenaires et secteurs.
- Annuaire `/users/directory` pour composer les équipes sans `user:read` (B10) ;
  paramètres d'affichage lus par tous (B15) ; contournement de l'objectif général retiré (B2).

Vérification : Prettier et `build:development` OK. Pas de test lancé. Les specs ne compilent
plus (`http-project.repository.spec.ts`, `project-details.service.spec.ts`, et
`login.component.spec.ts` déjà en retard) : à mettre à jour si l'utilisateur demande les tests.

Lot M05 (même jour), onglet Activités de la fiche projet :
- Budget prévu par activité (V75), dans la devise du projet, avec le disponible de la
  sous-composante et le même contrôle que le serveur (BUDGET_OVERFLOW). Vider le champ
  envoie 0 : le serveur ignore un montant absent.
- Quantité validée, taux de réalisation ; « Terminer » désactivé tant que la quantité
  prévue n'est pas validée, avec la quantité manquante affichée (B13).

Lot M03 (même jour) :
- Listes fermées alignées sur les codes du serveur (B22) : types QUANTITATIVE, PERCENTAGE,
  RATIO, QUALITATIVE ; niveaux IMPACT, OUTCOME, OUTPUT, ACTIVITY ; fréquences WEEKLY à AD_HOC.
- Saisie d'une mesure selon le type : texte (qualitatif), valeur, ou numérateur et
  dénominateur (ratio, pourcentage) ; contrôles annoncés avant l'envoi ; tableau et courbe
  adaptés (une mesure qualitative n'entre pas dans la courbe).
- **Bloqué par B53** (régression serveur) : mesures qualitatives et fractions refusées ou
  ignorées tant que le backend n'est pas corrigé. Les mesures quantitatives fonctionnent.
- Supprimé : `execution/structure-budget.component.ts` et `.scss` (reste de la démo, inutilisé).

Lot M06 (même jour) : vue d'ensemble du projet, onglet Finances, sélecteur « Par zone /
Dans le temps ». Courbe prévu / engagé / dépensé cumulés (séries `BUDGET_*`), un seul projet,
dans sa devise, masquée tant que rien n'est engagé ni dépensé. Limites : B54. La page
d'analyse consolidée (plusieurs projets) ne l'affiche pas, faute de séparation des devises.

Lot M0 et M01 (même jour) :
- Nom de l'organisation lu dans `/auth/me` (B1) au lieu de « Mon organisation ».
- « Mon profil » : prénom, nom et téléphone modifiables (`PATCH /auth/me`, B17). Le nom
  affiché dans l'en-tête ne change qu'au rechargement de l'espace.
- Suppression d'un projet ou programme en préparation jamais soumis (B27), bouton
  « Supprimer » de la fiche, permission `project:delete` traduite en `module.M01.delete`.

Tous les apports backend du 9-10 décembre sont raccordés au front, sauf la chaîne
financière V72 (en attente d'arbitrage M11).

Suite possible : retours backend B31-B54 (priorité B53 et B46), arbitrage finance avec le
développeur, recette par l'utilisateur (`guide/RECETTE_API.md`), cadrage de l'app Android.

---

# Point de reprise — 10 décembre 2026

Branche de travail : `feat/modules-m04-m10`, poussée sur `origin`, **pas encore fusionnée
dans `main`**.

Fait en dernier :
- **Spec backend M11** : `cadrage/M11_SPEC_BACKEND.md` (tables, états, API, droits,
  écritures, exemples JSON, critères d'acceptation, lots). À transmettre au développeur
  backend avec `cadrage/M11_GESTION_FINANCIERE.md`.
- **Authentification** : page `/reinitialiser-mot-de-passe` (lien reçu par e-mail), chemins
  publics de l'intercepteur corrigés, message clair si l'envoi d'e-mails n'est pas configuré,
  saisie facultative du code de double authentification à la connexion. « Mon profil »
  (mot de passe, sessions, double authentification) existait déjà. Retours **B50** et **B51**.

En attente :
- L'utilisateur attend que le backend intègre les retours B1 à B51 pour faire sa recette
  complète, de la création d'un projet aux rapports (`guide/RECETTE_API.md`).
- Idée de l'utilisateur, non décidée : proposer au développeur backend de prendre lui-même
  quelques petites corrections sur une branche à lui, avec relecture par PR. **Ne pas toucher
  au backend sans son accord.**

Pistes pour la suite (au choix de l'utilisateur) :
1. Spec backend de la **console d'administration BINOV** (comptes BINOV, organisations
   clientes, licences par module, suspension) : la console reste une démonstration faute
   d'API.
2. Cadrage de l'**application Android** de collecte hors ligne.
3. Quelques tests ciblés du front, si l'utilisateur le demande.

---

# Dernière intervention — 9 décembre 2026, modules M04 à M10, synthèse et cadrage M11

**Tous les modules M01 à M10 sont raccordés à l'API** (`API_CONNECTED_MODULES`).
Seul l'écran Budget et finances (`/finances`) reste masqué : il attend le futur module M11.

Livré depuis l'étape 4 (M3) :
- **M05 Exécution, M09 Risques, M10 Bibliothèque** : voir `integration/API_INTEGRATION.md`.
- **Pièces justificatives** : `documents/evidence-field` (dépôt ou choix dans la bibliothèque)
  et `documents/evidence-list`, branchés sur l'avancement des activités, les actions
  correctives, les missions, les interventions et les recommandations.
- **M08 Bénéficiaires** : registre dédoublonné, détection des doublons à la saisie,
  inscriptions, interventions avec validation.
- **M04 Collecte** : concepteur de formulaires, saisie, circuit de validation, import
  KoboToolbox / ODK / CSV. La saisie hors ligne relève de l'**application Android** (décision
  de l'utilisateur) : aucun mode hors ligne dans le site web.
- **M07 Évaluation** : critères CAD-OCDE, questions, constats et preuves, circuit jusqu'à la
  publication, export, recommandations et leur suivi.
- **M06 Analyse et reporting** : analyse consolidée (`/dashboards`), rapports générés par le
  serveur avec circuit revue → approbation → publication et partage nominatif.
- **Synthèse du projet** : comptage des activités corrigé (une activité n'est plus comptée à
  la fois en cours et en retard), points d'attention (risques critiques, blocages, retards,
  recommandations en retard), bénéficiaires uniques, devises jamais additionnées.
- Anciens fichiers de démonstration des modules supprimés ; styles communs dans
  `features/tenant-workspace/workspace-common.scss`.
- Retours backend **B38 à B49** dans `integration/BACKEND_TOPO.md` (dont B46 : données
  nominatives exposées par les rapports, à traiter en priorité).

Décisions de l'utilisateur à préserver :
- **Finance = module complémentaire M11**, vendu en option, tenant une vraie comptabilité
  conforme SYCEBNL sur le modèle de TOM²PRO ; **toute dépense validée par le coordinateur**
  avant paiement ; rôles financier (FIN) et comptable (COMPTA, à créer). Cadrage complet avec
  un exemple chiffré : `cadrage/M11_GESTION_FINANCIERE.md`. Ne pas brancher `/finances` avant
  sa validation par la direction et un expert-comptable.
- Collecte hors ligne : uniquement dans l'application Android (projet séparé, technologie à
  choisir).
- Pas de tests à ce stade (demande de l'utilisateur, coût) : vérification par Prettier et
  `npm run build:development` uniquement. **Aucun test n'a été écrit ni lancé pour ces
  modules** ; aucune vérification dans le navigateur (recette faite par l'utilisateur).

Prochaines étapes :
1. Recette visuelle des modules M04 à M10 et de la synthèse (`guide/RECETTE_API.md`).
2. Validation du cadrage M11, puis découpage backend.
3. Correctifs backend attendus, en priorité B18 (M2) et B46 (rapports).
4. Application Android de collecte.

---

# Dernière intervention — 9 décembre 2026, étape 4 : indicateurs (M3)

M3 raccordé et vérifié contre le backend ; M2 en attente du correctif backend B18.
Modules raccordés : M01, M02, M03. 121/121 tests, Prettier, build OK.
Prochaine étape proposée : M5 exécution (avancement validé des activités).

---

# Dernière intervention — 9 décembre 2026, étape 3 : cadre logique (M2)

Front M2 réécrit sur le contrat backend (logframe.*), M2 ajouté aux modules raccordés.
Bloqué par l'anomalie backend B18 (500 à la lecture d'un cadre contenant un résultat ;
correctif d'une ligne décrit dans BACKEND_TOPO.md). 117/117 tests, Prettier, build OK.
Décision en attente de l'utilisateur : corriger localement le backend ou attendre l'équipe.

---

# Dernière intervention — 9 décembre 2026, étape 2 : administration

Utilisateurs, rôles, référentiel géographique, paramètres, audit et profil raccordés au
backend, chacun avec son service. Méthodes d'écriture inutilisées retirées du store
d'administration. Retours backend B14–B17 (dont l'anomalie d'affectation par région).
Vérifications : 114/114 tests, 7/7 structurels, Prettier, build production ; chaque appel
rejoué contre le backend réel. Prochaine étape : M2 cadre logique, puis M3 indicateurs.

---

# Dernière intervention — 9 décembre 2026, étape 1 : fiche projet complète

Activités et jalons, budget, échéances, équipe, historique et page Bailleurs et
partenaires raccordés au backend (`projects/details/`, `projects/partners/`).
Chaque appel rejoué contre le backend réel. Retours backend B10–B13 ajoutés.
Vérifications : 108/108 tests, 7/7 structurels, Prettier, build production.
Prochaine étape : administration (utilisateurs, rôles, affectations, paramètres).

---

# Dernière intervention — 9 décembre 2026, suppression de la démonstration côté client

- Espace organisation 100 % backend (ADR 0010) : dépôts mémoire, jeu `demo/`, source
  d'espace simulée et graphe de planning local supprimés ; contexte, garde, connexion et
  vue d'ensemble réécrits sur la session et le tableau de bord M6.
- Modules non raccordés : écrans conservés, masqués, dépôts `provideNotConnected`.
- Administration BINOV inchangée (démonstration).
- `npm start` lance désormais le front raccordé (backend requis sur 8080).
- Vérifications : 104/104 tests, 7/7 structurels, Prettier, build production.

---

# Dernière intervention — 9 décembre 2026, style de code et intégration M01

- Style : Prettier ajouté (configuration du projet `pressing` de l'utilisateur : largeur 100,
  guillemets simples). Tout `src` reformaté (`npm run format`, `npm run format:check`).
  Sauvegarde préalable : `sauvegardes/binov-frontend-2026-12-09-avant-format.tar.gz`.
  Fichiers générés (`_colors.*`) exclus. Écrire désormais du code aéré et commenté.
- Projets (M01) raccordés au backend en mode API ; administration en lecture seule ;
  espace organisation construit depuis `/auth/me`. Détails : integration/API_INTEGRATION.md.
- Retours backend B1–B9 : integration/BACKEND_TOPO.md §5.
- Vérifications : 103/103 tests Angular, 7/7 structurels, Prettier, builds démo et API,
  workflow M01 rejoué contre le backend réel. Recette visuelle en mode API par
  l'utilisateur (`npm run start:api`, compte coord@binov.dev).

---

# Dernière intervention — 9 décembre 2026, socle d'intégration backend (tranche 1)

Backend S&E démarré pour la première fois (PostgreSQL 17 dédié, 68 migrations).
Livré : ApiClient, ApiError (RFC 7807), AuthSessionService (JWT mémoire, refresh en
sessionStorage, rotation), authInterceptor, garde organisation en mode API, connexion
réelle avec changement de mot de passe imposé, déconnexion, pont de permissions,
`npm run start:api`. Lire docs/integration/API_INTEGRATION.md et ADR 0009.
Limite : en mode API l'espace organisation ne s'ouvre pas encore (dépôts en mémoire) ;
prochaine tranche = M0 (administration) puis M01. Le mode démo reste le défaut.

Vérifications : 97/97 tests Angular (5 nouveaux), 7/7 structurels, builds démo et API,
parcours d'authentification testé contre le backend réel (curl) et via le proxy Angular.

---

# Dernière intervention — 9 décembre 2026, tableau de bord client refondu + préparation API M6

Retour DG : vue d'ensemble trop plate pour la prise de décision. Refonte complète de
`tenant-workspace/home` : bandeau avec rythme d'exécution, 4 jauges de santé, KPI
cliquables, courbe de tendance, donut des activités, atteinte des indicateurs par
niveau de performance, points d'attention triés, budget + répartition, matrice des
risques, Gantt, portefeuille. Couche de données alignée sur le contrat backend M6
(`/api/v1/dashboards`) avec bascule par `DATA_ACCESS_MODE` ; proxy de dev vers 8080.
Détails et limites : docs/integration/M06_DASHBOARD.md. Reste bloquant pour le mode
API : intercepteur d'authentification (JWT). Saut de ligne final ajouté à 6 fichiers
finance pour le contrôle de structure.

Vérifications : build production OK, 92/92 tests Angular, 7/7 structurels, contrôle
de frontières OK. Recette visuelle par l'utilisateur ; aucun navigateur piloté.

---

# Dernière intervention — 4 décembre 2026, création 100 % modale et graphes de pilotage

Retour utilisateur après la refonte de l'accueil : la création de projet doit se
faire entièrement dans la modale, pas dans une page séparée, et le dashboard doit
comporter de vrais graphes pour les indicateurs et les étapes.

- La modale `project-quick-create` devient le parcours complet en 6 étapes
  (5 pour un programme) : informations générales, périmètre, ressources/équipe,
  structure et budget, échéances, récapitulatif. Navigation Précédent/Continuer,
  validation par étape, indicateur d'étape cliquable, création uniquement à la fin.
  Les routes `/modules/M01/projets/nouveau` et `/programmes/nouveau` redirigent
  désormais vers la liste avec `?nouveau=project|program` ; la modale s'ouvre au
  chargement, y compris avec `?programme=...` depuis une fiche programme. Le
  paramètre est nettoyé à la fermeture. L'éditeur pleine page reste pour la
  modification des dossiers existants.
- Dashboard : bandeau bleu plus contrasté (dégradé plus clair, texte blanc, code
  en pastille, sélecteur blanc lisible). Deux graphes ajoutés :
  `indicator-achievement-chart` (barres d'atteinte des cibles, mesures validées)
  et `activity-timeline-chart` (planning des activités avec avancement, planning
  initial, jalons, retard et repère du jour). Les anciennes lignes texte
  d'indicateurs sont remplacées par ces graphes.

Vérifications : build production, contrôle de structure, tests Angular. Recette
visuelle par l'utilisateur ; aucun navigateur piloté.

---

# Dernière intervention — 4 décembre 2026, retour DG : pilotage et création rapide

Retour de la présentation au DG : tableau de bord client jugé trop plat et
formulaire de création trop espacé, avec suggestion de modale.

- Vue d'ensemble (`tenant-workspace/home/home.component.ts/html/scss`) refondue
  autour du pilotage : bandeau du projet suivi, 4 KPI (projets en cours, activités
  terminées/retards, indicateurs renseignés/cibles atteintes, budget exécuté),
  points d'attention actionnables (retards, blocages, dépassements, réalisations
  à corriger, indicateurs sans mesure, cibles intermédiaires, tranches bailleurs
  non reçues), performance des indicateurs, situation des projets, exécution
  budgétaire (validé/en attente/disponible/reçu) et agenda des 45 jours.
  Les données finance sont lues depuis FINANCE_REPOSITORY quand M05 est autorisé.
  Styles répartis en deux feuilles pour respecter les budgets (home.component.scss
  et home-panels.component.scss). DonutChart n'est plus utilisé par l'accueil.
- Création rapide : `project-quick-create.component.*` (modale 860 px, dense).
  Champs essentiels visibles, compléments repliables, accès à l'éditeur complet.
  Raccordée à la liste M01 et à la vue d'ensemble. Les routes `/nouveau` restent
  pour l'éditeur complet (structure budgétaire, jalons, programme).
- Qualité : 3 tests corrigés (locale fr dans testing/setup-dom.ts ; ActivatedRoute
  mocké pour la récupération ; attente du chargement des invitations dans
  organization-opening.spec, timeout 20 s sur le long parcours). Test palette
  aligné sur le token #1f5fd6 et anciens bleus #2563eb/#245dc3 harmonisés.
  Roadmap resynchronisée : 07/08 et M04/M06–M10 sont « En attente de recette »
  (ils étaient restés « Non commencée »), 19/26 En cours.

Vérifications : 92/92 tests Angular, 7/7 tests structurels, contrôle de frontières,
build production. Aucun navigateur piloté ; recette visuelle/métier par
l'utilisateur. Prochaine proposition : recette de ces deux écrans, puis reprise
M05/compléments/backend.

---

# Dernière intervention — 3 décembre 2026, collecte de données dans la présentation DG

Demande : expliquer que la collecte se fera sur une application mobile à partir de formulaires
dynamiques définis sur la plateforme, avec une intégration prévue d'outils existants (KoboToolbox).
Fait : diapo 4 refondue (étapes Disponible / Prévu, capture réelle de la définition d'un formulaire,
maquette de principe étiquetée, orientation Kobo « à valider »), les trois mesures passent en bandeau
de la diapo 5. M04 : repository fourni à la racine de l'espace (comme M05 et finance) et jeu de
présentation étendu (formulaire publié, campagne, 8 soumissions) ; aucun avertissement au chargement.
NON implémenté : application mobile, synchronisation hors connexion, connecteur KoboToolbox,
rattachement automatique des soumissions validées aux mesures M03 (étapes 27 à 29 de la roadmap).
Guide : section M04 de la partie B complétée. Build production réussi.

---

# Dernière intervention — 3 décembre 2026, présentation à la Direction Générale

Diaporama de 5 pages : docs/presentation/PRESENTATION_DG_BINOV.pdf (captures dans docs/presentation/captures).
Les captures ont été prises à la demande de l'utilisateur avec un Chrome sans interface séparé
(serveur statique local sur le build de production), sans toucher à son navigateur ; la règle
« ne pas utiliser le navigateur » reste valable pour la recette. Correctifs visuels découverts
à cette occasion : sélecteurs de projet qui affichaient « Choisir un projet » (option [selected]
ajoutée dans 13 gabarits), axe du Gantt, marqueurs de légende du Gantt positionnés hors flux,
boutons « Replier » du cadre logique. Capture Postman fournie par un collègue : identifiants et
jetons masqués dans le PDF ; l'image d'origine n'est pas dans le dépôt.

---

# Dernière intervention — 3 décembre 2026, budget et finances de A à Z, guide utilisateur

Retour de réunion : BINOV doit gérer le budget et les finances d'un projet de bout en bout
(référence citée : Tom²Pro, logiciel de comptabilité et gestion financière de projets). Livré :
- Nouveau menu « Budget et finances » (route /tenant-workspace/finances, droits M05, dossier
  tenant-workspace/finance/) : conventions des bailleurs avec tranches, lignes budgétaires
  rattachées à la structure (axe/composante/sous-composante) et à un bailleur, réallocations
  motivées, engagements, dépenses avec pièce et validation, états (situation budgétaire,
  rapport bailleur imprimable, CSV). Niveau gestion, PAS comptabilité générale. Repository
  mémoire FINANCE_REPOSITORY fourni à la racine de l'espace ; règles bloquantes dans
  finance.repository.ts (enveloppes de structure, plafond de convention, disponible des lignes,
  dépassement de dépense seulement s'il est justifié).
- Layout client : projet par défaut sélectionné à l'entrée (sauf choix explicite « Tous les projets »).
- Jeu de présentation étendu (2 conventions, 11 lignes, 6 engagements, 26 dépenses) ; exécuté
  dans un test temporaire (aucune erreur ; pages finances, M05, synthèse, M01, M02 rendues).
- Guide utilisateur : docs/guide/ (parties A, B, C, D) et GUIDE_UTILISATEUR_BINOV.pdf (77 pages,
  généré hors projet avec Python/markdown et Chrome headless). Les docs/integration sont en
  partie périmées pour M01, M03, M05 : le code et le guide font foi.
Build production réussi ; suite de tests non relancée (2 échecs antérieurs : login et assistant d'ouverture).

---

# Dernière intervention — 3 décembre 2026, structure budgétaire du projet

Retour de présentation : manque de budgétisation, de composantes et de lecture par axe.
Choix (laissés à l'assistant par l'utilisateur) : structure Axe (facultatif) > Composante >
Sous-composante portée par M01 (`projects/project-structure.ts`, type StructureNode dans
core/models/tenant-workspace.ts, exposée via le directory du contexte). Règles bloquantes :
budgets d'un niveau <= budget du parent, premier niveau <= budget du projet, codes uniques,
composantes sous un axe si le projet a des axes. Les dépassements de DÉPENSES restent signalés.
- M01 : étape « Structure et budget » (6 étapes pour un projet) et onglet de fiche avec
  budget alloué, budget des activités et dépenses déclarées par élément.
- M02 : champ Rattachement (structureId), filtre axe/composante, arbre repliable, recherche.
- M05 : rattachement budgétaire obligatoire si le projet a une structure, contrôle de
  l'enveloppe (devise du projet), filtre et export. Bloc « Budget par axe et composante »
  sur l'accueil et la synthèse.
- M06 : sélecteur de périmètre (tout le projet, axe, composante, sous-composante) dans le
  tableau de bord et les rapports.
- Jeu de présentation : structure de 9 éléments ; exécuté dans un test temporaire (aucune
  erreur, données visibles sur l'accueil). Un identifiant de structure supprimé ensuite n'est
  pas empêché côté M05/M02 : l'interface affiche « Non rattachée ».
Build production réussi ; tests complets non relancés.

---

# Dernière intervention — 3 décembre 2026, écrans restants et jeu de présentation

Écrans frontend locaux ajoutés (données en mémoire, mode API refusé, aucun test, navigateur
non utilisé) : M04 collection/, M06 reporting/, M07 evaluation/, M08 beneficiaries/,
M09 risks/, M10 documents/ ; administration BINOV 07 (platform-admin/users) et 08
(platform-admin/audit : journal agrégé, notifications dérivées, paramètres, environnements).
Chaque module est en attente de recette ; règles et seuils proposés (criticité M09,
confidentialité M08, clôture M07) sont provisoires. Plus aucun module n'est « page d'attente ».

Jeu de présentation : tenant-workspace/demo/demo-project-seed.ts charge un projet complet
(équipe, référentiels, M01 à M05) une fois par organisation, en mode demo, si le portefeuille
est vide. Désactivation : ENABLE_DEMO_PROJECT = false. Non exécuté en navigateur : à vérifier.
Refonte visuelle : sidebar bleu nuit à libellés multilignes (260 px), Inter embarquée.
Build production réussi (958 kB initiaux), structure OK, tests non relancés.

---

# Dernière intervention — 3 décembre 2026 (soir), préparation de présentation

Demande : écrans nécessaires pour une présentation, design plus sobre, tests ignorés.
Fait : police Inter embarquée (dépendance `@fontsource-variable/inter`, autorisée par la
demande utilisateur sur la police), tokens et lisibilité (gris, tailles, boutons, badges),
jalons/livrables et lien M02 dans M05, synthèse du projet. Build réussi, structure OK ;
tests non relancés après ces ajouts. Aucune donnée d'exemple ajoutée : les écrans
démarrent vides, la règle « pas de données projet inventées » est conservée.

---

# Dernière intervention — 3 décembre 2026, complément M05 et guide Théorie du changement

Reprise par un nouvel assistant sur demande de l'utilisateur. Ajouts M05 : Gantt,
validation des réalisations (permission validate), export CSV ; guide de lecture dans
Théorie du changement (M02). Voir integration/M05_EXECUTION.md. Build production réussi
(955,59 kB initiaux), structure OK. Tests unitaires : 90/92, les 2 échecs préexistants
(login.component.spec : ActivatedRoute non fourni ; organization-opening.spec : parcours
complet) ne sont pas liés à cette tranche. Navigateur non utilisé. Étape 18 reste En cours :
plans annuels, tâches, jalons/livrables, calendrier mensuel, fichiers, liens M02 restent à faire.

---

# Dernière intervention — étape 18 / M05, socle essentiel puis débrief

L’utilisateur demande de ne pas durer : faire l’essentiel important puis débriefer.
Socle M05 implémenté en frontend local ; **étape 18 En cours**, recette en attente.
Ne pas confondre ce socle avec l’ensemble du module. Ne pas démarrer 19 automatiquement.

Nouveau dossier tenant-workspace/execution : modèle, port/repository mémoire par
projet/tenant, store, routes lazy et workspace. Liste/recherche/filtres/pagination,
vue Échéances ; création/modification de planning, responsable, budget/devise ; fiche,
suivi déclaré, dates réelles, avancement physique, dépenses cumulées, actions correctives,
lien justificatif et historique. Planning initial conservé et replanification motivée.
Aucun pourcentage global arbitraire ni mélange de devises. Retards et dépassements visibles.
Les données ne sont pas présentées comme validées officiellement.

Personnes issues de l’administration tenant existante. Contexte partagé M01/M02/M03 ;
liens M01 vers M05 maintenant opérationnels dans cette tranche. Contrôles de contexte,
droits/révision, dates, valeurs, états et confirmation des saisies. Source mémoire unique,
mode API refusé, aucune persistance au rechargement. Aucun navigateur utilisé.

Lire integration/M05_EXECUTION.md. Restent : plans annuels/périodiques complets, tâches,
jalons/livrables, calendrier/Gantt, validation des réalisations, fichiers justificatifs
(seuls les liens HTTP(S) sont proposés), export, liens activités M02 et intégration 19.
Ces fonctions ne doivent pas être annoncées terminées. Backend/recette restent à faire.
Les étapes centrales 07–08 et les six modules complémentaires restent reportés.

Compilation production réussie après les derniers ajustements (955,59 kB initiaux) ;
contrôle structurel réussi. Budgets inchangés, avertissements antérieurs de taille
conservés ; aucun dépassement de styles M05. Tests et navigateur non exécutés.
Pas de dépendance, backend, dépôt/commit ou déploiement ajouté. Formulaire M01 toujours
pleine largeur et en stepper ; ne pas le recentrer. Débrief demandé à présenter avant
une nouvelle tranche de travail.

---

# Dernière intervention — stepper M01 pleine largeur et étape 17 / M03

Dernier retour utilisateur : le formulaire centré est rejeté. Ne pas revenir à une
feuille étroite centrée ou à des accordéons comme parcours principal. Le formulaire
projet/programme est maintenant **pleine largeur**, avec NZ-Steps en cinq étapes :
informations générales, périmètre, ressources/équipe, échéances, récapitulatif.
Navigation Précédent/Continuer/clic d’étape, contrôles avant progression, conservation
des saisies et liens Modifier depuis le récapitulatif. Création uniquement à la fin ;
modèles/repos et guard des modifications conservés. Design responsive sans max-width
ni margin auto du formulaire. Recette visuelle à effectuer par l’utilisateur.

Conformément à « ensuite continue », étape 17 / M03 implémentée en frontend local :
registre filtrable/paginé, performances, formulaire guidé, fiche, référence/cibles et
révisions motivées, quatre natures d’indicateur, méthodes adaptées, désagrégations,
mesures périodiques et validation, corrections conservant l’original, graphique SVG,
alertes à la consultation, import CSV atomique avec aperçu, export CSV et justificatifs
réels en mémoire (5 × 2 Mo maximum). Les mesures non validées/remplacées ne contribuent
pas aux performances ; absence distincte de zéro, pas de formule universelle.

Nouveau dossier indicators : modèles/calculs, port/repository mémoire, store, routes,
registre, éditeur, détail, graphique et utilitaire CSV. Utilisateurs/référentiels communs
réutilisés ; création rapide d’une première unité sous references.manage. Données par
tenant/projet. Lectures fichier/import tardives écartées par contexte et génération.

Lien M02/M03 maintenant effectif via ResultIndicatorLinks, propriétaire unique des
associations. Références visibles depuis un résultat M02, création préremplie, export
M02 enrichi. Identifiants de liens figés sous revue/approuvés ; liens recopiés lors d’une
révision M02 ; suppression d’un résultat lié refusée. Repositories M02/M03 au scope
commun tenant, stores/pages lazy. Pas de duplication des jeux de données ou des droits.

Lire integration/M03_INDICATORS.md et les ajouts M01/M02. Règles et formules provisoires
à harmoniser avec Spring Boot ; backend, persistance, audit général et sécurité réelle
non intégrés. M04/M05/M08/M10 non développés. 07–08 centraux restent reportés.
Compilation production réussie après les derniers ajustements (955,58 kB initiaux).
Contrôle de structure réussi. Budgets inchangés ; avertissements antérieurs de taille
conservés, aucun nouveau dépassement de styles M01/M03. Tests et navigateur non
exécutés sur instruction utilisateur ; En attente de recette, pas de validation
visuelle/métier revendiquée. Aucune dépendance, dépôt/commit ou déploiement ajouté.
Prochaine proposition : étape 18 / M05 Suivi de l’exécution, sans démarrer ici.

---

# Dernière intervention — formulaire M01 et étape 16 / M02

Instruction utilisateur : rendre la création de projet plus intuitive, améliorer aussi
son design, puis poursuivre l’étape suivante. Formulaire M01 revu et tranche frontend
M02 Cadre logique implémentée ; **En attente de recette**, association M03 à compléter.
Ne pas recommencer 09–14 ou M01. Étapes centrales 07–08 toujours reportées.

M01 : nouvelle feuille continue centrée, champs plus confortables, essentiels visibles,
compléments dépliables, référence proposée unique, responsable initial, devises proposées,
erreurs ciblées et période contrôlée dans Reactive Forms. Même éditeur pour programmes
et modifications, champs/validations/persistance mémoire conservés.

M02 : nouveau dossier tenant-workspace/logical-framework avec modèle, validation du graphe,
port/repository/store, routes lazy, workspace, arbre des résultats et tableau de théorie.
Choix du projet partagé, objectifs, impacts/effets/résultats/produits/activités, parentage,
hypothèses/risques/sources, contributions justifiées. Refus des liens inexistants, vers
soi-même, en doublon ou circulaires (parentage inclus). Versions brouillon/en revue/
approuvées ; soumission/retour/approbation selon droits, révisions motivées préservant
les versions approuvées, historique horodaté, export CSV échappé et permissionné.
L’association aux indicateurs est explicitement indisponible en attendant M03.

Données uniques en mémoire par tenant/projet. Le répertoire projet minimal est accessible
aux modules autorisés indépendamment des dossiers complets M01. Les usages de références
sont projetés aussi pour leur administration sans lecture M01. Aucun droit M01 implicite.
Les saisies sont protégées lors de navigation/changement d’onglet/version/élément/projet ;
le header respecte l’annulation du changement de projet. Réinitialisation au changement
de contexte/identité, commandes avec contrôles de périmètre, droits, révision et état.

Lire integration/M02_LOGICAL_FRAMEWORK.md et l’ajout à integration/M01_PROJECTS.md :
hiérarchie et complétude/revue restent des propositions à harmoniser ; pas de séparation
auteur/validateur imposée. Pas d’intégration aux activités M05 ni au journal général,
pas de backend/persistance ni disponibilité technique catalogue artificiellement changée.

Compilation production réussie après les derniers ajustements : 955,45 kB initiaux.
Contrôle structurel réussi ; budgets inchangés et avertissements antérieurs de taille
initiaux/SCSS conservés. Aucun avertissement de style des nouveaux écrans M01/M02. Aucun
test ni navigateur exécuté conformément à la priorité utilisateur. Aucun dépôt/commit,
dépendance ou déploiement ajouté. Prochaine proposition tenant : 17 / M03 Indicateurs,
avec raccordement des indicateurs aux résultats M02.

---

# Dernière intervention — espace tenant, étape 15 / M01

Dernière instruction utilisateur : poursuivre les interfaces des tenants, puis revenir
au reste. Les étapes centrales 07–08 restent non commencées et sont reportées. Les
interfaces 09–14 existent déjà ; ne pas les recommencer. Cette tranche ajoute M01 —
Projets et programmes, frontend local **En attente de recette**.

Nouveau dossier features/tenant-workspace/projects : modèle, port PROJECT_REPOSITORY,
adaptateur mémoire par tenant, store, liste, éditeur et fiche. Routes M01 spécifiques
avant modules/:code ; pages lazy, permissions et guard des saisies non enregistrées.
Listes/recherche/filtres/pagination ; programmes/projets, objectifs, période, programme,
zones/secteurs, partenaires/financements, budget/devise, bénéficiaires agrégés,
responsable/équipe, jalons. Synthèse dossier, projets d’un programme, budgets par devise,
historique et cycle brouillon/planifié/en cours/pause/clôturé/archive/restauration.
Règles provisoires et limites détaillées dans integration/M01_PROJECTS.md.

Source unique du portefeuille ; projection minimale dans TenantWorkspaceContext pour
le header, l’accueil et les affectations utilisateurs. Référentiels/utilisateurs existants
réutilisés. Les archives gardent dossiers, historiques et affectations antérieures ;
aucune nouvelle attribution/sélection d’une archive. Les états/caches se vident au
changement de contexte ; vérifications tenant/permission/révision dans l’adaptateur.
Pas de données projet initiales inventées, pas de persistance au rechargement.

Compilation production réussie (955,07 kB initiaux), contrôle structurel réussi.
Budgets inchangés, avertissements initiaux et styles existants. Tests et navigateur
non exécutés conformément aux instructions utilisateur ; recette visuelle/métier en
attente. Aucun backend, dépendance, dépôt/commit ou déploiement ajouté.

M02/M03/M05 restent des pages d’attente ; les liens depuis un projet sélectionnent son
contexte sans inventer leur implémentation. Pas de réalisation/dépense/performance
fictive. Composantes/exercices/approbation, intégrité exhaustive des usages de références,
périmètres projet et agrégation au journal général restent à coordonner. L’équipe M01
et les affectations administratives sont deux relations à harmoniser, sans octroi de
droits implicite. Ne pas déclarer cette tranche validée techniquement de bout en bout.
Prochaine tranche tenant proposée après retour utilisateur : 16 / M02 Cadre logique.

---

# Dernière intervention — étape 06 Cycle de vie

L’utilisateur a autorisé la poursuite après 05. Étape 06 maintenant implémentée en
frontend local, En attente de recette. Prochaine tranche : 07 Utilisateurs BINOV,
distincte des utilisateurs clients (11) déjà livrés. Tests toujours différés ; aucun navigateur.

Nouveaux fichiers organizations/organization-lifecycle.rules.ts, .repository.ts,
.component.ts/html/scss et organization-detail-unsaved.guard.ts. La fiche dispose de la
section Cycle de vie ; la liste propose des liens d’action selon le statut. Suspension,
réactivation sous conditions, archivage et restauration inactive, motif obligatoire,
confirmation exacte de l’identifiant pour archive. Gardes des saisies en quittant section/dossier.

Nouveau statut archived, métadonnées lifecycle (action/motif/date/état avant archivage),
événements avec transition avant/après. OrganizationStore suit changes$ du port dédié.
L’adaptateur relit org/licence/catalogue/invitation et contrôle statut/historique/révisions.
La suspension ne change pas la licence ; la restauration ne réactive pas le client.
Réactivation : licence valide/éligible, environnement prêt, administrateur configuré.
Archive : preparing/suspended, licence non active/non future, pas de provisionnement
running ni invitation utilisable. Ces conditions sont provisoires, conservatrices.
Aucune donnée/compte/base supprimé ; mode API et session cliente refusent les commandes.

Les archives restent consultables. Écritures générales/commerciales/invitations bloquées
jusqu’à restauration, y compris dans les adaptateurs. organizationLicenseIssues partage
la règle Licence. Les liens commerciaux réutilisent l’éditeur et la modale de renouvellement
existants (query operation=renew) ; les historiques Organisation/Licence sont réunis à
l’affichage, sans recopier les événements. Le compteur et filtre Archivée sont disponibles.

Les données clientes et définitions de droits sont conservées après retrait d’un module.
À la relecture, les rôles prédéfinis Administration/Consultation incluent les nouvelles
attributions conformément à leur portée ; les rôles personnalisés restent explicites.
Les permissions effectives restent soumises à la licence. Client non actif/archivé bloqué
à l’actualisation/nouvelle entrée, aucun mécanisme de révocation serveur réel revendiqué.

Compilation production exécutée et réussie (~946,91 kB initiaux), budgets inchangés,
avertissements connus. Aucun test/navigateur. Ancien timeout du parcours d’ouverture
à examiner lors de la reprise qualité ; aucun ancien résultat ne valide cette tranche.
Lire integration/ORGANIZATION_LIFECYCLE.md pour décisions backend et recette différée.
Pas de dépôt/commit, dépendance, backend ou déploiement ajouté.

---

# Dernière intervention — étape 05 Invitations et activation

L’utilisateur a demandé de continuer après 04. Étape 05 implémentée en frontend local ;
En attente de recette, tests complets toujours différés, aucun navigateur. Prochaine
tranche : 06 Cycle de vie des organisations. Ne pas recommencer 09–14 ou 04.

Nouveau domaine platform-admin/invitations : modèles/horloge/règles, repository Observable,
store, composant registre/création/dossier et guard de saisies. Routes invitations,
/nouvelle, /:id, /organisation/:organizationId. Recherche/filtre/pagination, renvoi,
révocation, expiration dérivée, profil initial, historique et activation conditionnelle.
L’assistant délègue invite/activate au même registre ; l’ancien accept_invitation manuel
est refusé au profit du parcours destinataire. OrganizationStore suit changes$ et projette
l’échéance via invitationId/invitationExpiresAt. Le statut revoked est désormais distinct.

Nouveau parcours auth/invitation/accept-invitation, route /invitation/:id/:revision.
Port public limité dans core/models/administrator-invitation.ts ; composition racine
administrator-invitation-access.ts ; aucun import direct auth→platform-admin. Formulaire
nom/fonction/téléphone et proposition de mot de passe/confirmation (12–128 caractères).
Les secrets sont validés puis effacés sans transmission au repository, sans stockage,
historique, hachage ou vérification d’authentification. Aucun email/token sécurisé envoyé.

DemoSessionService distingue désormais BINOV et identité cliente explicite. Un petit
registre mémoire de personnages par email conserve les appartenances acceptées, sans
mot de passe. CLIENT-001/Mariam reste limité à ORG-048/ORG-001 ; une acceptation ajoute
uniquement l’organisation visée et la préfère à la prochaine entrée. Login Mon organisation
avec l’adresse acceptée retrouve ce personnage dans la même instance. Adresse de test
inconnue : personnage initial, comme avant. Ce n’est PAS une authentification réelle.
Les guards refusent l’accès implicite d’une session BINOV au tenant et inversement.
Le mode API refuse tous ces parcours/adaptateurs de simulation.

Le contexte synchronise l’identité et les appartenances avant les guards, annule les
lectures et vide les anciens états. Un tenant non activé reste indisponible ; son
sélecteur de contexte reste utilisable pour d’autres appartenances valides. Le premier
accès client d’un nouveau tenant initialise son administrateur depuis le profil accepté,
avec identifiant/email courants (plus de USR-001/Mariam codé en dur). L’email du compte
courant n’est pas modifiable sans futur parcours de vérification.

Recette prévue : créer → licence → environnement → invitation → accepter/configurer →
connexion BINOV → activer → connexion Mon organisation avec l’email accepté. Utiliser le
bouton de parcours sans recharger : URL id/révision n’est qu’une référence locale, ancien
lien invalidé au renvoi et à l’acceptation. Données perdues au rechargement. Le futur backend
assurera preuve email, jetons, mots de passe, sessions et autorisations effectives.

Compilation production exécutée et réussie (~945,93 kB initiaux) ; budgets inchangés, avertissements connus
et nouveau style Invitations au-dessus du seuil d’avertissement. Aucun test/navigateur.
Le test d’ouverture et le test de navigation cliente ont été adaptés sans exécution ;
le timeout antérieur reste à examiner. Lire integration/ADMINISTRATOR_INVITATIONS.md.
Aucun dépôt/commit, dépendance, backend réel ou déploiement créé.

---

# Dernière intervention — étape 04 Provisionnement

Après la tranche 10–14, l’utilisateur a confirmé la reprise des étapes centrales
sautées. Étape 04 maintenant implémentée en frontend local, En attente de recette.
Prochaine tranche : 05 Invitations et activation centrale. Ne pas recommencer 09–14.
Priorité aux implémentations, tests complets différés, aucun navigateur.

Nouveau domaine features/platform-admin/provisioning : modèles et règles, repository
Observable mémoire, store, registre et fiche avec styles communs/spécifiques.
Routes /platform-admin/provisionnement, /:id et /organisation/:organizationId.
Recherche/filtre/pagination, nouvelle demande, cinq étapes, progression, erreurs
contrôlées, tentatives et historique, relance depuis la première étape non terminée.

L’adaptateur d’ouverture délègue request_provisioning et confirm_environment au même
PROVISIONING_REPOSITORY. Une écriture actualise org.provisioning via l’adaptateur
Organisations puis émet opération+organisation. ProvisioningStore écoute changes$ et
applique le résultat dans OrganizationStore ; l’assistant traite aussi son retour.
Dashboard et Organisations ne possèdent pas de source concurrente. Les confirmations
capturent révisions d’opération/licence et historique d’organisation ; les écritures
concurrentes obsolètes sont refusées. Aucun statut administratif activé implicitement.

Les 48 opérations initiales dérivent des organisations : 45 prêtes, 2 en cours,
1 en échec (ORG-043). Les licences brouillons des anciennes préparations doivent être
émises avant poursuite/relance. Les étapes historiques restent des instantanés locaux,
aucune version SQL ou date d’étape inconnue inventée. L’adaptateur refuse le mode API ;
manualProgress ne sera pas activé pour l’orchestrateur réel. Pas de SQL, base, email,
secret ou nouveau backend. Voir integration/PROVISIONING.md pour toutes les limites.

Compilation production exécutée et réussie (~935,22 kB initiaux), seuils inchangés et
avertissements connus. Les styles ont été répartis entre commun, registre et fiche
pour retirer les styles inutiles de chaque écran. Aucun test ni navigateur lancé.
Deux anciens attendus de routes ajustés sans exécution ; le timeout du test d’ouverture
précédemment signalé reste à examiner. Aucun dépôt/commit, déploiement ou dépendance ajouté.

---

# Dernière tranche — étapes 10 à 14 implémentées

L’utilisateur a explicitement autorisé de poursuivre toutes les étapes clientes jusqu’à
14, puis de revenir aux étapes sautées. Les mentions antérieures « prochaine étape 10 »
et « ne pas traiter plusieurs tranches » sont remplacées par cette nouvelle autorisation.
Priorité aux implémentations, tests complets reportés, aucun navigateur.

Implémenté sous `features/tenant-workspace/administration` : modèles et validations,
repository injectable en mémoire par tenant, store, guard d’accès et de saisies, pages
Utilisateurs (liste/nouveau/fiche/modifier), Rôles (prédéfinis protégés/personnalisés,
matrice et CSV), Référentiels (12 types), Paramètres, Profil, Audit et Notifications.
Voir integration/TENANT_ADMINISTRATION.md pour le périmètre et les limites détaillées.

Core TenantWorkspaceContext projette licence, modules autorisés, permissions, identité,
préférences, projet actif et notifications. Changement de tenant après le guard de saisies,
réinitialisation des projections, annulation des lectures à la déconnexion, contrôles
sur les commandes locales. Appartenances explicitement limitées à ORG-048/ORG-001 pour
USR-001/Mariam. Ne pas attribuer implicitement tous les tenants ou un accès support BINOV.
Aucun backend réel, email, compte authentifiable, token ou transport tenant inventé.

Les utilisateurs partagent les départements/rôles ; derniers administrateurs protégés,
pas de délégation de droits supérieurs aux siens. Licence commerciale distincte des droits
et du code métier réel. Sélecteur/affectations de projets prêts sur la projection id/nom,
mais liste vide tant que M01 n’est pas réalisé. Logo borné, préférences et profil en mémoire,
audit local avant/après, aucune donnée centrale confidentielle dans le journal client.
DisplayDatePipe commun pour fuseaux IANA et formats ; dates civiles de licence en UTC.

Validation de cette tranche : compilation production exécutée et réussie (~935,22 kB
initiaux), avertissements de budgets conservés. Aucun test ni navigateur. Les anciens résultats 84 puis 91/92
concernent les tranches précédentes ; ne pas les présenter comme tests des étapes 10–14.
Le timeout du parcours d’ouverture reste à examiner lors de la reprise qualité.

Prochaine intervention prévue : revenir à 04 Provisionnement, puis 05–08. Les étapes
09–14 restent En attente de recette, pas Validées. Les modules M01–M10 restent à venir.
Pas de dépôt/commit, nouvelle dépendance, restructuration ou déploiement ajouté.

---

# Priorité courante — espace tenant, étape 09 livrée

L’utilisateur a explicitement choisi les étapes 09 à 14 et reporte le reste.
Commencer chaque tranche sur l’existant, privilégier les implémentations. Pas de
navigateur, tests complets reportés. Prochaine tranche : 10 Contexte SaaS et accès.
Ne pas lancer simultanément utilisateurs, permissions et référentiels.

Étape 09 implémentée : `/tenant-workspace`, nouvelle interface de TenantWorkspaceLayout,
sidebar existante paramétrée (homePath/subtitle/navigationId + projection), header client,
sélecteur de deux organisations, profil Mariam Diallo et notifications vides. Accueil
HomeComponent remplacé : portefeuille vide, outils souscrits, raccourcis et abonnement.
À la connexion, choisir « Mon organisation » ; le défaut Administration BINOV est conservé.
Le guard de parcours local s’applique désormais aussi à la route client.

Nouveaux fichiers core/models/tenant-workspace.ts, core/services/tenant-workspace-context.ts,
composition racine tenant-workspace-source.ts. Projection en lecture seule des repositories
existants, jamais import d’un store admin dans l’espace client. Appartenances locales
explicitement limitées à ORG-048/ORG-001 ; aucune appartenance créée par l’ouverture
jusqu’au futur raccordement 10/11. Identité locale ne constituant aucune preuve de droit.
Contexte vidé sur déconnexion, relecture à l’entrée/Actualiser, retour accueil au changement
d’organisation. Pas encore de données métier/projets ni d’autorisations effectives.

Les routes utilisateurs/roles/referentiels/parametres/profil/modules existent comme pages
d’attente honnêtes. Ne pas déclarer 10–14 implémentées à cause de ces seules routes.
Licences/modules proviennent des sources centrales. Mode API refusant le provider mémoire.
Aucun audit confidentiel BINOV ni lien d’accès implicite depuis l’administration.

Compilation production exécutée et réussie pour cette tranche, bundle ~930,94 kB et
avertissements de budgets inchangés. Aucun test exécuté pour 09 ; ancien test de fondation
client ajusté sans exécution. Aucun navigateur utilisé. Voir integration/TENANT_WORKSPACE.md.
Le timeout du test de parcours d’ouverture précédemment signalé reste à examiner.

---

# Reprise prioritaire — 2 décembre 2026

Instruction actuelle : privilégier les implémentations, particulièrement les tenants ;
reporter les tests et contrôles complets. Ne pas utiliser le navigateur. Pas de commit,
déploiement, dépendance supplémentaire ni nouvelle application.

Étape 03 implémentée : nouvelle route organisations/:id/ouverture, création redirigée
vers l’assistant, reprise dans liste/fiche, formulaire Licence existant intégré avec
organisation fixée. Récapitulatif/émission, demande et confirmation de préparation,
invitation/acceptation locales et activation sous conditions. Voir
integration/ORGANIZATION_OPENING.md pour fichiers, architecture, limites et hypothèses.

Nouveaux fichiers : organization-opening.component.ts/html/scss,
organization-opening.rules.ts, organization-opening.repository.ts et spec.ts dans
features/platform-admin/organizations. OrganizationStore intègre les résultats ; pas de
second référentiel. L’adaptateur d’ouverture relit les sources avant mutation et refuse
le mode API. Le formulaire Licence accepte un contexte d’organisation et un événement
saved pour sa réutilisation. États et destinataire sont indépendants des coordonnées.
Les confirmations capturent tenant/révisions ; les changements de tenant réinitialisent
le formulaire et les confirmations. Données enregistrées reprises pendant la session,
sans persistance au rechargement. Aucun compte, base ou email réel.

Étapes 04/05 non réalisées intégralement : supervision, erreurs/reprises, migrations,
registre des invitations, renvoi/révocation/expiration, acceptation sécurisée et compte.
Étape 06 cycle complet des organisations non réalisée ; pas de suspension/réactivation
administrative ajoutée par l’assistant. Ne pas confondre ces fonctionnalités avec les
transitions minimales nécessaires au parcours d’ouverture.

Validation : les 84 tests antérieurs ont réussi après le premier raccordement. Dernière
suite augmentée : compilation de tests réussie, 91/92 tests réussis, parcours complet
expiré après 5 secondes. À examiner sans le déclarer réussi. Dernières protections de
changement de tenant et liens non retestés. Pas de build final validé ; tests/contrôles
complémentaires reportés à la demande utilisateur. Aucun navigateur utilisé.

Le contenu ci-dessous conserve l’historique de la tranche précédente ; ses mentions
« étape 03 non commencée » sont remplacées par l’état courant ci-dessus.

---

# Point de reprise — 1er décembre 2026

## Dernière instruction et périmètre

L’utilisateur a autorisé la poursuite avec « continuons là où on s’était arrêté »,
après identification de l’étape 02 Gestion des licences comme prochaine étape.
L’étape 02 est implémentée en frontend/simulation ; statut « En attente de recette ».
Le catalogue n’a pas été recommencé. Les 35 étapes et T01–T04 restent conservés dans
PROJECT_ROADMAP.md et l’archive antérieure reste disponible.

Ne pas commencer automatiquement l’étape 03, le provisionnement ou les invitations.
Attendre les retours/validation utilisateur avant la prochaine étape. Ni le catalogue
ni les licences ne sont déclarés validés visuellement ou métier par simple succès technique.
L’utilisateur conserve la main sur son navigateur : ne pas le piloter ni l’inspecter,
ne pas ouvrir d’application/onglet à sa place. Aucun navigateur utilisé dans cette tranche.

## Décisions à préserver

- Une application Angular classique : core/shared/layouts/features. Pas de Nx, NgRx,
  workspace multi-applications, bibliothèque indépendante ou microfrontend.
- Identité centrale, appartenances multiples, droits locaux, base centrale et base
  métier par tenant à schéma commun. Spring Boot est la source de vérité future.
- Authentification et transport tenant réels non fixés ; connexion de démonstration
  inchangée, booléen en mémoire, aucun identifiant transmis ou persisté.
- Aucun accès implicite aux données métier clientes depuis l’administration BINOV.
- Aucune nouvelle dépendance ni modification des budgets pour masquer les avertissements.
- Aucun dépôt Git détecté, aucun dépôt ou commit créé. Les fichiers sont sur disque.

## Travail disponible

Socle Angular 22, TypeScript strict, NG-ZORRO, Signals/RxJS et SCSS. Connexion et
récupération simulées ; sidebar mobile/rétractable, header, profil, notifications ;
tableau de bord SaaS. Les finitions antérieures de contraste, inertie du tiroir mobile,
noms accessibles et comportement desktop sont conservées.

### Organisations

Répertoire : `/platform-admin/organisations`. Création : `/nouvelle` ; détail :
`/:id` ; modification : `/:id/modifier`. Routes lazy sous le layout existant.
Recherche nom/sigle/identifiant sans accents, filtres statut/type/licence, pagination
10 lignes, chargement, erreur avec réessai, répertoire vide et aucun résultat.
Menus : consultation, modification et consultation du provisionnement disponibles ;
liens vers la licence ou sa préparation disponibles ; suspension/réactivation/activation
de l’organisation toujours désactivées. Ne pas les confondre avec les opérations de licence.

Assistant : seule la première étape enregistre ; licence/modules, provisionnement,
invitation/activation visibles mais indisponibles. Reactive Forms typés ; champs
obligatoires proposés : nom, type, pays, email professionnel, nom/email du contact.
Validation des espaces, longueurs, emails, téléphones et site HTTP(S). Contact principal
sans compte ni invitation implicite. Aucun identifiant PostgreSQL demandé.

Fiche : vue d’ensemble, informations générales, licence, modules, provisionnement,
administrateurs et historique. Informations générales modifiables ; les autres sections
présentent les états de démonstration et les limites ; la section Licence pointe
désormais vers le registre central opérationnel en simulation. Historique local des créations
et modifications, sans prétendre fournir un audit sécurisé ni opérations serveur.

Création : identifiant généré ORG-049 et suivants, statut `preparing`, licence
`unconfigured`, provisionnement `not_started`, invitation `not_sent`, aucun module.
Modification : seuls les champs administratifs sont copiés ; identifiant, création,
attributions et quatre états conservés, même en présence de propriétés supplémentaires.
Aucune transition du cycle administratif de l’organisation n’est exposée. Les états
licence/modules sont désormais projetés depuis LicenseStore, pas modifiés par ce formulaire.

### Données communes

Modèles, fixtures, repository injectable, store et pages dans
`src/app/features/platform-admin/organizations/`. `ORGANIZATION_REPOSITORY` fournit
l’adaptateur mémoire ; opérations Observable list/create/update, sans endpoint inventé.
`OrganizationStore` fournit l’état réactif commun au dashboard. Il protège aussi les
écritures locales contre les résultats de lectures commencées avant celles-ci.

48 organisations fictives : 42 actives, 3 suspendues, 3 en préparation ; initialement
42 licences actives dont 5 à échéance, suivies dans LicenseStore ; 2 préparations en
cours et 1 en échec (Association Espoir ORG-043).
Contacts fictifs sur exemple.invalid. Suppression des fixtures contradictoires du
dashboard ; chiffres, récents, activités et historique mensuel dérivés du répertoire.
Le graphique se décale sur six mois selon la dernière création ; son échelle s’adapte.
Le mois courant UTC est utilisé pour « ce mois-ci ». Les compteurs catalogue proviennent
désormais de CatalogStore, sans objet statique de modules publiés.

### Catalogue central des modules

Routes lazy : `/platform-admin/catalogue`, `/nouveau`, `/:id`, `/:id/modifier`.
Domaine local `features/platform-admin/catalog` : modèles, fixtures uniques, règles,
repository Observable list/create/update, adaptateur mémoire injectable via
CATALOG_REPOSITORY, CatalogStore et pages. Aucune dépendance supplémentaire.

Grille propre au catalogue, deux groupes, dix icônes adaptées ; recherche et filtres
catégorie/développement/publication/disponibilité. Formulaire en deux sections pour les
informations et les relations. Fiche : rôle/objectifs/capacités prévues, trois états,
cycle cible, graphe des prérequis directs/indirects, liens entrants, données facultatives
consommées/fournies, permissions vides et historique local sans fausses opérations.

Dix modules demandés : M01/M02/M03/M05 de base, six compléments. États techniques réels : declared,
unavailable, unpublished ; version déclarée 0.1.0. Commercialement disponibles et publiés
en mode demo via demoCommercial, sans altérer ces états réels. Aucun module métier effectivement
implémenté. Aucune transition de développement/publication disponible. Les boutons de
publication restent désactivés et les conditions affichées. Aucun code distant chargé.

Prérequis obligatoires initiaux vides pour ne pas inventer une matrice technique ;
absence de lien ≠ indépendance validée. Échanges facultatifs proposés : M04 → M03,
M06 exploite M03/M08, M07 exploite M02. Les liens inverses sont calculés, non dupliqués.
Les relations ajoutées/modifiées sont toujours des propositions, jamais confirmées
par l’éditeur. Les offres commerciales ne créent aucun prérequis technique implicite.

Contrôles avant écriture : unicité du code normalisé, références existantes, pas
d’auto-dépendance, doublons ou cycles obligatoires ; versions minimales compatibles
avec les versions déclarées ; aucun module de base dépendant d’un complément, même
indirectement. Les versions/catégories modifiées recontrôlent tous les liens entrants.
Cycles d’échanges facultatifs autorisés. Une erreur ne modifie pas le référentiel.
Codes immuables après déclaration ; classification des dix modules initiaux verrouillée.
Ce choix conservateur, le format de version x.y.z et les règles restent à valider avec
Spring Boot. Les états techniques/commerciaux ne peuvent être écrasés par le formulaire.

Dashboard : initialement 10 référencés, 4 de base, 6 complémentaires, 10 publiés commercialement en simulation et
0 disponibles/validés techniquement, calculés depuis CatalogStore. Les créations sont immédiatement
prises en compte. MODULE_NAMES supprimé ; libellés des modules Organisations tirés du
catalogue. Les attributions existantes restent fictives et inchangées ; colonne nommée
« Modules attribués » pour ne pas prétendre à une activation métier réelle.

Détails, hypothèses et recette : docs/integration/CATALOG.md ; ADR 0003 ; architecture,
design system, contrats et README mis à jour.

### Étape 02 — Licences SaaS

Domaine `features/platform-admin/licenses` : modèles/règles, horloge UTC injectable,
repository Observable list/create/update/execute, adaptateur mémoire, store et pages.
Routes `/platform-admin/licences`, `/nouvelle`, `/:id`, `/:id/modifier`. Liste avec
recherche/filtres/pagination et échéances ; formulaire de brouillon associé à une
organisation, dates, socle 4 modules, compléments, dépendances, notes et récapitulatif ;
fiche avec validité, modules/éligibilité, historique avant/après et confirmation par motif.

LicenceState stocké draft/issued/suspended ; statut effectif dérivé draft/scheduled/
active/expiring/suspended/expired. Dates civiles UTC, fin inclusive, durée écart+1,
alerte à 30 jours. Expiration calculée, sans faux événement d’écriture. Horloge mise
à jour toutes les minutes et lors des lectures/opérations. Hypothèses à harmoniser.

Un seul dossier par organisation, association stable ; édition des brouillons et des licences
émises/suspendues, avec motif obligatoire pour ces dernières. Motifs 1–500 caractères, notes facultatives 3 000 max ; aucune durée, grâce,
prix ou facturation imposée. Émission conditionnelle, suspension restrictive, réactivation
conditionnelle et renouvellement par prolongation de la date de fin sont implémentés.
Une prolongation conserve début/modules et ne lève pas une suspension. Révisions contre
les modifications obsolètes, conservation d’historique et refus sans faux succès.

Les données ordinaires autorisent désormais émission/activation selon les dates,
prolongation et réactivation via une politique commerciale centralisée. Les dix modules
restent techniquement non implémentés. Dates, socle, références, versions, cycles,
transitions et révisions demeurent contrôlés. Une modification émise conserve l’état,
notamment la suspension, et ajoute un historique avant/après. Pas de tenant activé.

Les exemples de licences sont initialisés UNE SEULE FOIS depuis les anciens instantanés
organisations et le catalogue, sans dupliquer leurs référentiels. Initialement 48
licences : 42 actives dont 5 à échéance, 3 expirées, 3 brouillons. Dates relatives au
jour UTC initial puis stables dans la session. Les nouveaux dossiers organisations
sans licence permettent une création. Les instantanés licence/modules de la fixture
Organisation restent uniquement une source de migration, pas la vérité après lecture.

OrganizationStore projette licence/modules depuis LicenseStore et CatalogStore. Les
listes/fiches et retours d’écriture suivent cette projection. Dashboard lit les compteurs
licences depuis LicenseStore. Suspendre LIC-048 donne 41 licences actives/4 échéances,
mais ORG-048 reste administrativement active. Les autres dimensions ne sont jamais
modifiées. Publication, droits utilisateur, données métier, provisioning et invitations
ne sont pas implémentés par cette tranche.

Documentation complète : `docs/integration/LICENSES.md`, ADR 0004. API_CONTRACTS,
architecture, design system, README et roadmap mis à jour. Aucune nouvelle dépendance.

Créations/modifications conservées pendant les navigations et actualisations internes,
puis perdues au rechargement du navigateur. Aucun localStorage/sessionStorage/IndexedDB,
API métier, backend ou persistance réelle. Le build de production reste une démonstration.

Documentation complète des champs, limites et états/transitions provisoires :
`docs/integration/ORGANIZATIONS.md`. Architecture, design system, contrats et roadmap mis à jour.

## Vérifications de l’étape 02

- Vérification finale npm run verify réussie : contrôle des frontières/hygiène,
  7 tests structurels, 84 tests Angular dans 15 fichiers et build de production.
- Bundle initial final ~903,26 kB. Avertissements de bundle et de styles connus,
  sans dépassement des limites bloquantes.
- Aucun navigateur utilisé ni serveur local relancé ; recette visuelle à l’utilisateur.
- Aucun backend, nouvelle dépendance, commit ou déploiement ajouté.
- Avertissements non bloquants de bundle et CSS conservés ; limites bloquantes inchangées.
- Correction limitée des sauts de ligne finaux signalés par le contrôle structurel,
  notamment sur le template Catalogue ; contenu utilisateur et mise en forme préservés.

Commandes ayant fonctionné pour build/tests :

```sh
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
CI=1 NG_BUILD_MAX_WORKERS=1 NG_BUILD_SASS_EMBEDDED=0 npm run build -- --progress=false
CI=1 NG_BUILD_MAX_WORKERS=1 NG_BUILD_SASS_EMBEDDED=0 npm run test:unit -- --progress=false
npm run check:structure
npm run test:structure
```

Conserver src/**/*.ts hors spec dans tsconfig.app ; conserver NzDropdownModule et le
thème Less complet. Les anciennes optimisations Less sélectives avaient cassé le build.
L’archive du squelette initial reste dans docs/architecture/migrations/.

## Prochaine reprise

1. Lire roadmap, AGENTS.md, LICENSES.md et les contrats concernés ; conserver une application.
2. Recueillir les retours de recette utilisateur des licences et valider les hypothèses
   (un dossier, UTC/fin inclusive, prolongation, éligibilité et révisions) avec Spring Boot.
3. Attendre l’autorisation avant étape 03 Finalisation de l’assistant d’ouverture.
   Réutiliser les informations générales, le catalogue et les licences existants.
4. Ne pas présenter comme disponibles les opérations de provisioning/invitation/activation
   qui restent hors périmètre. Appliquer lors de leur développement la simulation centralisée
   documentée, sans modifier les attestations techniques réelles.
5. Intégrer progressivement les API disponibles, sans faux backend complexe.

Préserver les travaux utilisateur et les ADR. Aucun navigateur, dépôt/commit, nouvelle
application, projet mobile ou déploiement sans l’autorisation applicable. Maintenir
séparément simulation, intégration et validations technique/visuelle/métier.

## Dernier ajustement — disponibilité commerciale et interfaces

Décision explicite utilisateur : permettre les parcours commerciaux durant le frontend
simulé. Lire docs/integration/SIMULATION_POLICY.md et ADR 0005, qui remplacent les anciens
blocages commerciaux des ADR 0003/0004 sans changer les règles de production.
DATA_ACCESS_MODE (AppConfiguration.dataMode) centralise demo/api. Les environnements
actuels choisissent demo. En mode api, les adaptateurs mémoire et la connexion locale
refusent leur utilisation ; fournir les adaptateurs HTTP et l’authentification convenus.

ModuleCommercialPolicy fournit les états et l’éligibilité partagés. Dix modules initiaux
commercialement disponibles/publiés, aucun réellement implémenté. Les nouveaux modules
restent non publiés par défaut. Les prérequis proposés restent testables en demo, mais
graphe, versions et sélection sont validés ; le mode api exige les validations réelles.
Données initiales : licences avec 4, 6 et 10 modules, périodes actives/à échéance/expirées,
organisations actives/suspendues/en préparation. Persistance uniquement en mémoire.

Finitions demandées : suppression des mentions de démo/données fictives, des estampilles
v0.1 et notes techniques répétitives dans les interfaces ; navigation et header allégés,
hiérarchie et densité des tableaux/cartes améliorées. Les versions métier des modules
restent disponibles dans la fiche et le formulaire. Les limites restent dans les docs.

84 tests Angular dans 15 fichiers : parcours réel des formulaires organisation → licence
→ émission → édition active ; cohérence des écrans ; politique commerciale ; refus du
mode API pour les adaptateurs/session locaux ; contrôles de dépendances et dates.
Aucun navigateur utilisé. Recette visuelle à l’utilisateur. Étape 03 non commencée.
