# BINOV — Feuille de route générale et instructions de développement

Référence générale adoptée le 1er décembre 2026, à partir de la feuille de route fournie
par l’utilisateur. Cette version couvre tout le produit et confronte les étapes à
l’état réel du frontend. Elle ne vaut ni autorisation de réaliser toutes les étapes
à la fois, ni validation des interfaces déjà livrées.

## 1. Sources et décisions conservées

Avant toute reprise, lire AGENTS.md, README.md, SESSION_HANDOFF.md, PROJECT_CONTEXT.md,
la présente feuille de route, les documents d’architecture et d’intégration concernés,
et le cahier des charges `plateforme_suivi_evaluation.pdf` (document externe, non versionné).
Le dossier v1.1 comporte des propositions et maquettes, pas un contrat d’API définitif.
Une règle insuffisamment définie est une hypothèse à valider. Informer l’utilisateur
avant tout choix contradictoire avec une orientation déjà validée.

Références détaillées conservées :

- [Contexte produit et règles transversales](PROJECT_CONTEXT.md).
- [Architecture frontend](architecture/FRONTEND_ARCHITECTURE.md) et [design system](architecture/DESIGN_SYSTEM.md).
- [ADR 0001 : application unique](adr/0001-single-angular-application.md).
- [ADR 0002 : source Organisations](adr/0002-organizations-demo-repository.md).
- [ADR 0003 : catalogue et disponibilité](adr/0003-central-module-catalog.md).
- [Contrats et sujets Spring Boot ouverts](integration/API_CONTRACTS.md).
- [Organisations : périmètre et états provisoires](integration/ORGANIZATIONS.md).
- [Catalogue : modèle et règles de dépendances](integration/CATALOG.md).
- [Licences : source, cycle simulé et hypothèses](integration/LICENSES.md).
- [ADR 0004 : licences](adr/0004-license-source-and-provisional-lifecycle.md).
- [État détaillé avant cette feuille de route générale](PROJECT_ROADMAP_PRE_GENERAL.md),
  conservé sans effacer les travaux et décisions antérieurs.

## 2. Architecture impérative et responsabilités

Frontend principal : une application Angular, TypeScript strict, composants standalone
OnPush, NG-ZORRO, SCSS, fonctionnalités lazy, français intégral. Conserver l’organisation
core/shared/layouts/features ; partager des composants quand la réutilisation est réelle
et centraliser les données dans les services propriétaires des fonctionnalités.
Signals pour l’état synchrone, RxJS pour les opérations asynchrones, Reactive Forms typés.
Pas de services universels ou de référentiels dupliqués.

Backend séparé, développé par le collègue : Spring Boot modulaire et PostgreSQL,
avec base centrale SaaS et base métier dédiée à chaque organisation, schéma métier
commun et isolation stricte. L’agent travaille principalement sur Angular ; ne créer
ni second backend ni architecture Spring Boot définitive sans coordination.

Ne créer ni plusieurs applications Angular, ni bibliothèque Angular indépendante,
ni Nx, NgRx, microfrontend ou chargement de code distant. Pas de dépendance inutile,
de restructuration sans nécessité, de réécriture d’une fonctionnalité qui fonctionne,
ou de sur-ingénierie. Préserver les modèles validés d’identité centrale, appartenances
multiples, habilitations locales et absence d’accès implicite BINOV aux données clientes.

Spring Boot authentifie et vérifie appartenance, tenant, licence, permissions et
périmètres. L’affichage et les guards Angular ne constituent pas une sécurité serveur.
Ne fixer ni jeton, cookie, header tenant ni mécanisme de session sans contrat partagé.
Aucun secret, identifiant PostgreSQL ou mot de passe dans les sources, logs ou interfaces.

## 3. Règles de progression et états de suivi

Statuts utilisés : **Non commencée**, **En cours**, **Implémentée**, **En attente de
recette**, **Validée**, **Bloquée**. « Implémentée » signifie que le périmètre frontend
sélectionné existe ; « Validée » exige la recette utilisateur/métier correspondante.
Une compilation réussie n’est pas une validation complète et une simulation n’est
pas une intégration backend. Documenter la cause et la portée d’un blocage réel.

Pour chaque étape, distinguer six dimensions : implémentation frontend, simulation
fonctionnelle, intégration backend, validation technique, validation visuelle et
validation métier. La présence d’une route provisoire ou d’une fixture ne suffit
pas à déclarer une fonctionnalité développée.

Une seule étape de développement fonctionnel à la fois. Les tests et la documentation
accompagnent cette étape ; l’intégration API progresse dès qu’un contrat validé existe.
À la fin, présenter le résultat et attendre la validation de l’utilisateur avant de
commencer l’étape suivante.

**Décision courante :** l’utilisateur a autorisé la poursuite après l’étape 02, puis
la priorité à l’espace tenant 09–14 et enfin l’implémentation groupée de 10–14. Ces
interfaces sont livrées en simulation locale, sans validation métier automatique.
Les étapes centrales 04–08 ont été reportées ; leur reprise commence par 04 après la
tranche cliente. Les tests complets sont reportés à sa demande. Aucun déploiement autorisé.

**Navigateur :** l’utilisateur a explicitement demandé d’en conserver la main. Il assure
lui-même la recette visuelle. Ne pas piloter ni inspecter son navigateur, ni ouvrir
une application ou un onglet à sa place. Cette préférence spécifique reste applicable
malgré la recommandation générale de vérifier graphiquement les interfaces.

## 4. État réel confronté au code

### Fondations déjà réalisées

- Architecture Angular classique unique, installation et lock présents.
- Design system, identité graphique, tokens et thème NG-ZORRO centralisés.
- Connexion et récupération simulées ; aucun identifiant transmis ou persisté.
- Layout central, sidebar rétractable/mobile, header, profil et notifications de démonstration.
- Dashboard central alimenté par OrganizationStore et CatalogStore pour leurs données.
- Organisations : liste, recherche/filtres/pagination, création et modification des
  informations générales, fiche détaillée, quatre états distincts et historique local.
- Catalogue : grille des dix modules, recherche/filtres, création/édition, fiche,
  version et capacités prévues, trois états, graphe et échanges facultatifs, historique.
- Licences : liste et filtres, dates/échéances, création/édition des licences, socle
  commercial, compléments, dépendances, notes, fiche, confirmations et historique.
- Source Licences partagée avec les Organisations et le dashboard ; expiration calculée,
  opérations d’émission/prolongation/réactivation conditionnées au catalogue éligible.
- Sources en mémoire cohérentes, partagées avec les écrans concernés. Rechargement
  du navigateur = réinitialisation ; aucun stockage persistant ni backend métier.

### Tableau de validation des périmètres livrés

| Périmètre | Frontend | Simulation fonctionnelle | Backend | Technique | Visuel | Métier |
|---|---|---|---|---|---|---|
| Fondations, connexion, layout central | Implémenté | Locale uniquement | Non intégré | Build/tests disponibles | Recette utilisateur à compléter | Validation finale non consignée |
| Dashboard central | Implémenté | Stores communs et fixtures | Non intégré | Tests de cohérence disponibles | En attente de recette | En attente de recette |
| Organisations : informations générales | Implémenté | Création/édition en mémoire | Non intégré | Parcours et invariants testés | En attente de recette | En attente de recette |
| Étape 01 : catalogue central | Implémenté | Métadonnées et relations en mémoire | Non intégré | Parcours, unicité, graphe et états testés | En attente de recette | En attente de recette |
| Étape 02 : licences | Implémenté dans le périmètre documenté | Cycle local complet ; disponibilité commerciale simulée | Non intégré | Règles et parcours testés | En attente de recette | Hypothèses à valider |
| Autres fonctions centrales 07–08 | Implémenté le 3 décembre 2026 | Utilisateurs BINOV, audit, notifications, paramètres et environnements locaux | Non intégré côté Angular | Build/structure ; tests différés | En attente de recette | Règles provisoires |
| Espace client 09–14 | Frontend implémenté | Administration tenant locale | Non intégré | Compilation réussie ; tests reportés | En attente de recette | Hypothèses à confirmer |
| M01/M02/M03 métier | Interfaces frontend implémentées | Projets/programmes, cadre logique et indicateurs locaux reliés | Non intégré | Build/structure ; tests différés | En attente de recette | Règles provisoires |
| M05 métier | Socle frontend partiel | Activités, planning/suivi déclaré, retards et dépenses ; reste du module à faire | Non intégré | Build/structure ; tests différés | En attente de recette | Règles provisoires |
| M04/M06–M10 métier | Interfaces implémentées le 3 décembre 2026 | Écrans locaux M04/M06–M10 | Non intégré | Build/structure ; tests différés | En attente de recette | Seuils et workflows provisoires |

Dans le catalogue : 10 référencés, 4 de base, 6 complémentaires, **0 disponibles et
validés techniquement, 10 publiés commercialement en simulation**. Les dix entrées ne sont pas dix modules métier
réalisés. Les transitions de développement/publication sont indisponibles. Les
attributions de modules des fixtures Organisations sont fictives, sans activation réelle.

### Index des étapes

| Étape | Objet | Statut actuel | Preuve ou limite |
|---|---|---|---|
| 01 | Catalogue central | En attente de recette | Frontend/simulation implémentés, tests techniques ; validation utilisateur attendue |
| 02 | Licences | En attente de recette | Frontend/simulation implémentés ; émission, édition, renouvellement et réactivation accessibles avec les données initiales |
| 03 | Finalisation assistant d’ouverture | Implémentée | Parcours local raccordé ; validation technique complète et recette en attente |
| 04 | Provisionnement | En attente de recette | Registre, étapes, erreurs, historique et relance implémentés ; source commune avec l’assistant |
| 05 | Invitations et activation | En attente de recette | Registre central, renvoi/révocation/expiration, profil invité, activation et identités locales explicites implémentés ; sécurité API à intégrer |
| 06 | Cycle de vie des organisations | En attente de recette | Suspension/réactivation, archivage/restauration, contrôles et historique implémentés ; API et recette à faire |
| 07 | Utilisateurs BINOV | En attente de recette | Interfaces livrées le 3 décembre 2026 ; tests et recette différés |
| 08 | Audit, notifications, paramètres BINOV | En attente de recette | Interfaces livrées le 3 décembre 2026 ; tests et recette différés |
| 09 | Interface et accueil client | En attente de recette | Layout, accueil, navigation et projection readonly implémentés ; compilation réussie |
| 10 | Contexte SaaS et accès | En attente de recette | Contrôles locaux tenant/licence/permissions, guards et sélection de contexte implémentés ; sécurité API à intégrer |
| 11 | Utilisateurs de l’organisation | En attente de recette | CRUD, invitations locales, rôles multiples, états et fiche ; projets branchés lors de M01 |
| 12 | Rôles et permissions | En attente de recette | Rôles protégés/personnalisés, matrice, droits effectifs et export CSV implémentés |
| 13 | Structure et référentiels | En attente de recette | Douze référentiels locaux, hiérarchie, unicité, archivage et rattachements implémentés |
| 14 | Paramètres, profil et audit client | En attente de recette | Identité visuelle, préférences, profil, licence readonly, audit et notifications locales implémentés |
| 15 | M01 Projets et programmes | En attente de recette | Interfaces portefeuille/formulaires/dossiers, source tenant, historique et cycle local ; build/structure OK, tests et recette différés |
| 16 | M02 Cadre logique | En attente de recette | Chaîne, théorie, versions/revue/export locaux et association effective aux indicateurs M03 |
| 17 | M03 Indicateurs | En attente de recette | Registre, cibles, mesures/validation/corrections, calculs, graphique, CSV, justificatifs locaux et liens M02 ; tests/recette différés |
| 18 | M05 Exécution | En cours | Socle essentiel implémenté ; Gantt, validation des réalisations et export ajoutés ; plans complets/tâches/jalons/fichiers/intégration à compléter |
| 19 | Intégration du noyau | En cours | Synthèse du projet livrée ; tableau de bord organisation refondu le 4 décembre ; intégration globale à terminer |
| 20 | M04 Collecte avancée | En attente de recette | Écrans frontend locaux livrés le 3 décembre 2026 ; backend, tests et règles à valider |
| 21 | M06 Analyse/reporting | En attente de recette | Écrans frontend locaux livrés le 3 décembre 2026 ; backend, tests et règles à valider |
| 22 | M07 Évaluation | En attente de recette | Écrans frontend locaux livrés le 3 décembre 2026 ; backend, tests et règles à valider |
| 23 | M08 Bénéficiaires | En attente de recette | Écrans frontend locaux livrés le 3 décembre 2026 ; backend, tests et règles à valider |
| 24 | M09 Risques/incidents | En attente de recette | Écrans frontend locaux livrés le 3 décembre 2026 ; backend, tests et règles à valider |
| 25 | M10 Documents avancés | En attente de recette | Écrans frontend locaux livrés le 3 décembre 2026 ; backend, tests et règles à valider |
| 26 | Intégration des compléments | En cours | Écrans livrés ; rattachements M04→M03, M08→M03 et M10 à compléter |
| 27 | Conception mobile | Non commencée | Choix technologique à valider, aucun projet à créer automatiquement |
| 28 | Développement mobile | Non commencée | Conditionné à la validation de la conception |
| 29 | Intégration mobile/web | Non commencée | Contrats, synchronisation et collecte à réaliser |
| T01 | Harmonisation API | Non commencée | Orientations documentées, aucun contrat OpenAPI convenu/intégré |
| T02 | Authentification réelle | Non commencée | Démonstration locale seulement |
| T03 | Remplacement des simulations | Non commencée | Ports de repository prêts, aucun adaptateur métier HTTP intégré |
| T04 | Isolation multi-tenant | Non commencée | Pas de contexte réel ni de recette croisée avec le backend |
| 30 | Harmonisation graphique finale | Non commencée | Design system et finitions locales existent, revue globale à faire |
| 31 | Optimisation finale | Non commencée | Lazy loading présent ; avertissements de budgets encore ouverts |
| 32 | Tests et recette globale | Non commencée | Tests incrémentaux existants ; recette complète du produit à faire |
| 33 | Guides et assistance | Non commencée | Documentation technique évolutive présente ; guides complets à rédiger |
| 34 | Déploiement | Non commencée | Build disponible ; aucun déploiement autorisé/effectué |
| 35 | Pilote et corrections finales | Non commencée | Aucun pilote métier organisé |

« Non commencée » vise le périmètre complet de l’étape nommée, sans nier les fondations
et éléments partiels expressément indiqués. Aucun statut « Validée » n’est déduit
automatiquement des déclarations antérieures de réalisation technique.

## PHASE 1 — Finalisation de l’administration centrale BINOV

### Étape 01 — Catalogue central des modules

Statut : **En attente de recette**. Frontend et simulation déjà implémentés.

Périmètre : consultation, recherche/filtres, classification base/complémentaire, fiche,
déclaration, modification, versions et fonctionnalités, développement, disponibilité
technique, publication commerciale, historique, dépendances obligatoires et échanges
facultatifs, prévention des cycles. Initialiser les dix modules du dossier sans
présenter leur déclaration comme une génération de code métier.

Disponible : grille, formulaire en deux sections, fiche en cinq sections, contrôles
d’unicité des codes, références, auto-dépendances, doublons, cycles et versions ;
préservation de l’autonomie du noyau et cohérence des compteurs du dashboard.
Prérequis initiaux non renseignés plutôt que matrice arbitraire ; échanges proposés
identifiés comme tels. Publication désactivée et permissions non encore définies.

Restant pour la validation de cette tranche : recette visuelle et métier utilisateur,
ajustements éventuels et validation des hypothèses documentées. Ne pas redévelopper
le catalogue pour satisfaire à nouveau cette étape.

### Étape 02 — Gestion des licences

Statut : **En attente de recette**. Frontend/simulation implémentés après autorisation
de reprise ; aucun contrat réel ni accès métier ouvert.

- Liste, recherche/filtres, création et association à une organisation.
- Dates de début/expiration, durée, conditions commerciales et fiche détaillée.
- Attribution des modules à partir du catalogue central, contrôle des dépendances.
- Renouvellement, suspension, réactivation, expiration et historique des modifications.
- Alertes avant expiration et cohérence avec dashboard, organisations et assistant.

Socle commercial initial : M01 Projets et programmes, M02 Cadre logique et théorie du
changement, M03 Gestion des indicateurs, M05 Suivi de l’exécution. Compléments selon
les besoins et souscriptions. Ce regroupement n’est pas une dépendance technique.
Ne fixer ni tarifs ni conditions contractuelles définitives arbitrairement ; aucun
paiement ou système de facturation automatique sans validation préalable.

Décision utilisateur : les dix modules sont commercialement disponibles et publiés en
simulation, sans modifier leurs états techniques réels. La politique centrale distingue
explicitement demo et api ; les adaptateurs mémoire et la session locale refusent le
mode api. Ce principe s’applique aux prochaines étapes, sans les démarrer maintenant.
Voir [Politique de simulation](integration/SIMULATION_POLICY.md).

Implémenté : routes liste/nouvelle/fiche/édition, filtres/pagination, dates civiles,
alertes, brouillons, socle et sélection, contrôles transitifs, notes sans tarif imposé,
confirmations motivées, suspension, émission/réactivation/prolongation sous conditions,
historique avant/après et révisions. Les opérations relisent les référentiels.
Les exemples historiques sont migrés une seule fois depuis les anciennes fixtures ;
LicenseStore devient la source des états/modules projetés dans les organisations et
des chiffres licences du dashboard. Aucun changement du statut administratif du tenant.

Limites explicites : un dossier par organisation, association stable ; les licences
émises/suspendues peuvent être modifiées avec motif et historique avant/après. Le
renouvellement prolonge la même licence, conserve début/modules et ne lève pas une
suspension. Ces hypothèses restent à valider avec Spring Boot. Les contrôles dates,
socle commercial, dépendances, versions, transitions et révisions restent effectifs.
Les données couvrent base seule, compléments et les dix modules ; les sources restent
communes aux licences, organisations et dashboard. Aucun tenant activé implicitement.
Voir [Licences](integration/LICENSES.md). Recette visuelle et métier à réaliser par l’utilisateur.

### Étape 03 — Finalisation de l’assistant d’ouverture d’une organisation

Statut : **Implémentée** en frontend local ; validation technique complète et recette
visuelle/métier en attente. Autorisation utilisateur de poursuite, puis priorité donnée
à l’implémentation des tenants le 2 décembre 2026, avec report des tests et contrôles.

Parcours raccordé : informations administratives → formulaire Licence réutilisé →
modules et dépendances → récapitulatif et émission → demande/confirmation de préparation
→ invitation/acceptation locales → activation explicite sous conditions. Reprise depuis
liste et fiche selon les états enregistrés. Pas de persistance au rechargement.

Les transitions minimales sont implémentées dans un adaptateur d’ouverture distinct,
refusé en mode API. Aucun provisionnement réel, email ou compte sécurisé. Les étapes
04/05 conservent la supervision et les parcours détaillés ; elles ne sont pas déclarées
réalisées par l’existence de l’assistant. Voir [Assistant d’ouverture](integration/ORGANIZATION_OPENING.md).

### Étape 04 — Gestion du provisionnement

Statut : **En attente de recette**. Frontend local implémenté après autorisation de
reprendre les étapes sautées. Registre et fiche lazy, recherche/filtre/pagination,
étapes, progression, erreurs, historique et relance motivée. Compilation réussie ;
tests et recette reportés, aucun navigateur. Voir [Provisionnement](integration/PROVISIONING.md).

L’assistant délègue ses demandes/confirmations au même registre. Les résultats mettent
à jour les organisations et leurs compteurs ; aucune activation automatique du tenant.
Les reprises et confirmations de progression restent simulées. Dates historiques et
versions de schéma inconnues ne sont pas inventées. Le mode API refuse l’adaptateur local.

- Liste des opérations et organisation concernée, état de préparation et disponibilité.
- Progression, étapes techniques, migrations, historique et erreurs.
- Relance contrôlée d’une opération échouée et demandes autorisées.

Le frontend présente les états et transmet les demandes. Spring Boot provisionne
réellement les bases et orchestre les migrations. Ne jamais exposer paramètres
PostgreSQL, identifiants, mots de passe ou autres secrets. Un échec n’active pas le tenant.

### Étape 05 — Invitations et activation

Statut : **En attente de recette**. Frontend local implémenté après autorisation de
poursuite. Registre, création, renvoi, révocation, échéance, historique, parcours invité,
configuration du profil et activation sous conditions. Source commune avec l’assistant.
Sessions BINOV/client séparées et appartenance locale limitée au destinataire accepté.
Compilation réussie ; tests et navigateur différés. Voir [Invitations centrales](integration/ADMINISTRATOR_INVITATIONS.md).

Les liens id/révision ne sont pas des jetons de sécurité ; aucun email, mot de passe
persisté ou compte authentifiable réellement créé. En mode API, ces adaptateurs/parcours
locaux sont refusés. Le contrat sécurisé Spring Boot reste à intégrer.

Invitation de l’administrateur principal ; liste et statuts, expiration, renvoi,
révocation, acceptation, configuration initiale du compte et activation de l’organisation
lorsque les conditions sont remplies. Concevoir aussi les écrans de l’administrateur
invité. Emails réels et jetons sécurisés relèvent du backend. Ne pas envoyer de mot
de passe en clair. Le lien exact entre invitation acceptée et activation reste à valider.

### Étape 06 — Cycle de vie des organisations

Statut : **En attente de recette**. Frontend local implémenté après autorisation.
Section Cycle de vie en fiche, actions dans la liste, motifs et confirmation d’archive,
réactivation conditionnelle, archive réversible vers un état non actif, consultation
et historiques conservés. Sources communes, versions contrôlées, mode API refusé.
Renouvellement et modules réutilisent le domaine Licence existant. L’activation initiale
reste dans Invitations. Compilation exécutée ; tests et navigateur différés.
Voir [Cycle de vie](integration/ORGANIZATION_LIFECYCLE.md).

Les préconditions d’archivage sont conservatrices et provisoires : état non actif,
licence non active/non à venir, aucune préparation en cours ni invitation utilisable.
Conservation/export/purge réels demeurent à valider avec le backend.

Activation, suspension, réactivation, renouvellement de licence, modification des modules
autorisés, historique et archivage selon les règles validées. Conserver les quatre
dimensions distinctes : organisation, licence, provisionnement et invitation.
Une désactivation de module ne supprime pas ses historiques. Valider consultation,
conservation et export après expiration/désactivation. Les anciennes actions désactivées
ne constituent pas un parcours fonctionnel à conserver comme « réussi ».

### Étape 07 — Administration des utilisateurs BINOV

Statut : **En attente de recette**. Interfaces livrées le 3 décembre 2026
(`platform-admin/users` : liste, invitation, fiche, modification, rôles, états et
historique). Tests et recette différés ; aucun accès implicite aux données métier
clientes n'est introduit.

Liste, création/invitation, modification, activation/désactivation, attribution/retrait
des rôles, permissions administratives, sessions si le backend le permet et historique
des actions. Un administrateur central n’a aucun accès implicite aux données métier
confidentielles des organisations clientes.

### Étape 08 — Audit, notifications et paramètres BINOV

Statut : **En attente de recette**. Interfaces livrées le 3 décembre 2026
(`platform-admin/audit` : journal agrégé, notifications dérivées, paramètres et
supervision des environnements). Audit local, pas d'audit serveur sécurisé revendiqué.

Journal d’audit central, recherche/filtres et détails d’opérations ; notifications
administratives ; alertes licences et provisionnement ; paramètres généraux ; profil
et préférences ; supervision des environnements/opérations disponibles. Actualiser le
dashboard depuis les sources réellement disponibles, sans fixtures contradictoires.
Réutiliser header, profil/notifications de démonstration et historiques locaux existants,
sans les confondre avec un audit serveur sécurisé ou de vraies notifications.

**Jalon 1 :** parcours complet d’ouverture et d’administration d’une organisation.
Il reste une simulation fonctionnelle tant que le backend n’est pas intégré.

## PHASE 2 — Espace et administration des organisations clientes

### Étape 09 — Layout de l’espace client

Statut : **En attente de recette**. Implémentation frontend et compilation réalisées.
Priorité utilisateur du 2 décembre 2026 : traiter 09–14, les autres étapes attendront.
Tests/recette complète reportés ; navigateur réservé à l’utilisateur.

Livré : layout dédié responsive, sidebar réutilisée et paramétrable, choix d’organisation,
header et compte client, notifications vides, accueil sans faux chiffres métier, modules
souscrits et abonnement readonly depuis les sources communes. Connexion : choix « Mon
organisation ». À cette livraison initiale, les entrées administratives étaient provisoires ; elles
sont complétées par la tranche 10–14 ci-dessous. Les modules métier restent des pages d’attente. Voir [Espace client](integration/TENANT_WORKSPACE.md).

Base de contexte et projection des sources préparées pour 10 ; pas d’authentification,
appartenances ou permissions réelles, ni interfaces M01–M10 implémentées.

Sidebar/header dédiés, identité de l’organisation, contexte de travail, projet actif
lorsque nécessaire, menu utilisateur, notifications, navigation dynamique, dashboard
organisation et adaptation mobile. Distinguer clairement cet espace de la console
BINOV en réutilisant la même identité graphique. Préserver et étendre la route/layout
de fondation existants plutôt que créer une seconde application.

### Étape 10 — Contexte SaaS et accès aux fonctionnalités

Statut : **En attente de recette**. Frontend et simulation locale implémentés le
2 décembre 2026, dans la tranche 10–14 explicitement autorisée. Compilation effectuée ;
tests et recette reportés à la demande. Intégration backend non réalisée.
Voir [Administration tenant](integration/TENANT_ADMINISTRATION.md).

Organisation active, appartenances multiples et changement d’organisation ; licence,
modules autorisés, rôles/permissions, projet actif ; guards, interceptors, sessions et
accès refusés. La navigation ne montre que des modules réellement disponibles et
autorisés. Spring Boot contrôle toutes les autorisations et appartenances.

Au changement d’organisation : vider les états/caches, annuler les lectures, écarter
les réponses tardives et traiter les saisies non enregistrées. Clés de cache isolées
par session/tenant/paramètres ; aucune donnée du contexte précédent ne doit réapparaître.
Ne pas inventer un transport tenant avant T01/T02.

### Étape 11 — Gestion des utilisateurs de l’organisation

Statut : **En attente de recette**. Frontend et simulation locale implémentés le
2 décembre 2026, dans la tranche 10–14 explicitement autorisée. Compilation effectuée ;
tests et recette reportés à la demande. Intégration backend non réalisée.
Voir [Administration tenant](integration/TENANT_ADMINISTRATION.md).

Personnel, invitations, création/modification selon règles convenues, activation et
désactivation, plusieurs rôles si nécessaire, retrait des rôles, affectations projets,
recherche/filtres, fiche et historique. Interdire l’administration des utilisateurs ou
données d’une autre organisation sans autorisation appropriée et contrôle serveur.

### Étape 12 — Rôles et permissions

Statut : **En attente de recette**. Frontend et simulation locale implémentés le
2 décembre 2026, dans la tranche 10–14 explicitement autorisée. Compilation effectuée ;
tests et recette reportés à la demande. Intégration backend non réalisée.
Voir [Administration tenant](integration/TENANT_ADMINISTRATION.md).

Rôles prédéfinis ; rôles personnalisés si autorisés ; matrice par module ; actions de
consultation, création, modification, validation, export et administration ; attribution
aux utilisateurs, retrait des permissions et droits effectifs. Distinguer disponibilité
technique, autorisation commerciale de licence et permission fonctionnelle utilisateur.

### Étape 13 — Structure organisationnelle et référentiels

Statut : **En attente de recette**. Frontend et simulation locale implémentés le
2 décembre 2026, dans la tranche 10–14 explicitement autorisée. Compilation effectuée ;
tests et recette reportés à la demande. Intégration backend non réalisée.
Voir [Administration tenant](integration/TENANT_ADMINISTRATION.md).

Selon besoins validés : départements, services, équipes, bureaux/antennes, zones
géographiques, pays/régions/communes, secteurs d’intervention, unités de mesure,
types d’indicateurs, sources de financement, partenaires et référentiels communs.
Réutiliser les référentiels dans les modules et supprimer les duplications à mesure
que leurs contrats communs sont fixés, sans créer prématurément de service universel.

### Étape 14 — Paramètres, profil et audit de l’organisation

Statut : **En attente de recette**. Frontend et simulation locale implémentés le
2 décembre 2026, dans la tranche 10–14 explicitement autorisée. Compilation effectuée ;
tests et recette reportés à la demande. Intégration backend non réalisée.
Voir [Administration tenant](integration/TENANT_ADMINISTRATION.md).

Informations générales, identité visuelle, préférences, paramètres métier, profil,
notifications, audit interne, consultation licence et modules souscrits. Un administrateur
client ne modifie pas les conditions commerciales fixées par BINOV. Distinguer audit
central et audit métier dans les bases clientes.

**Jalon 2 :** organisation dotée de son environnement, utilisateurs, habilitations,
paramètres et fonctionnalités autorisées.

## PHASE 3 — Développement des quatre modules métier de base

Les modules partagent le contexte organisation/projet et les référentiels nécessaires.
Le noyau M01/M02/M03/M05 doit être utilisable sans les compléments.

### Étape 15 — M01 : Gestion des projets et programmes

Statut : **En attente de recette** pour la tranche frontend locale. Portefeuille, formulaires,
fiches, historique et cycle de vie implémentés ; accueil/sélecteur/affectations raccordés.
Build et structure vérifiés ; tests, recette visuelle/métier et backend non réalisés.
Voir [M01 : périmètre et règles provisoires](integration/M01_PROJECTS.md).
Composantes/exercices/approbation du dossier de conception restent à détailler ; la
synthèse projet n’invente pas de performances avant M03/M05.

- Listes, création et modification des programmes et projets ; fiche projet.
- Objectifs, description, dates de début/fin, zones d’intervention et secteurs.
- Partenaires, bailleurs, sources de financement et budget prévisionnel.
- Équipes, responsables, bénéficiaires cibles agrégés et jalons.
- Cycle de vie, dashboard projet, historique, archivage et entrées vers les autres modules.

La finance vise le suivi budgétaire et les dépenses agrégées ; ne pas transformer
ce module en comptabilité sans validation.

### Étape 16 — M02 : Cadre logique et théorie du changement

Statut : **En attente de recette** de la tranche frontend locale. Chaîne hiérarchique,
théorie du changement, objectifs, hypothèses/risques/sources, contributions et cycles,
versions/revue/approbation/révision, historique et export CSV implémentés. L’association
aux indicateurs est maintenant raccordée à M03 (étape 17). Backend, tests et recette non réalisés.
Voir [M02 : règles et limites provisoires](integration/M02_LOGICAL_FRAMEWORK.md).

Cadre logique par projet ; objectifs globaux/spécifiques, impacts, effets, résultats,
produits, activités, hypothèses, risques/facteurs externes et sources de vérification ;
association des indicateurs ; chaîne hiérarchique des résultats et théorie du changement ;
modification/versionnement, validation selon habilitations, historique, consultation
et export. Une version approuvée est immuable ; révision justifiée. Concevoir une
représentation hiérarchique compréhensible, pas un simple CRUD ou formulaire.

### Étape 17 — M03 : Gestion des indicateurs

Statut : **En attente de recette** de la tranche frontend locale. Registre, formulaire,
fiche/performances, cibles et historique de révision, saisie/CSV/justificatifs, validation
et correction des mesures, calculs adaptés et graphique, associations M02 implémentés.
Voir [M03 : périmètre, formules et limites](integration/M03_INDICATORS.md).
Intégration backend, tests et recette visuelle/métier non réalisés.

- Registre, création/modification, code, définition, type et unité.
- Méthode de calcul, fréquence de collecte, source et responsable.
- Baseline, cibles globales/intermédiaires, désagrégations et réalisations périodiques.
- Saisie manuelle, import simple, justificatifs, validation et historique des valeurs.
- Taux d’atteinte, écarts, courbes d’évolution, alertes et dashboard de performance.

Respecter la nature et les méthodes de calcul de chaque indicateur ; aucune formule
universelle. Les indicateurs fonctionnent sans collecte avancée. Cibles versionnées,
réalisation officielle après validation, données manquantes distinctes de zéro.

### Étape 18 — M05 : Suivi de l’exécution

Statut : **En cours**. Sur demande utilisateur de faire l’essentiel rapidement :
activités, planning initial/révisions, responsables, dates prévues/réelles, avancement
physique déclaré, budgets/dépenses cumulées, retards, corrections, liens justificatifs,
historique et vue Échéances implémentés. Recette en attente. Les plans de travail
complets, tâches/jalons/livrables, fichiers et intégration 19 restent à faire. Gantt,
validation des réalisations et export CSV ajoutés le 3 décembre 2026. Voir integration/M05_EXECUTION.md.

Planification opérationnelle, plans de travail annuels/périodiques ; activités et tâches,
création/modification, responsables, dates prévues/réelles et jalons ; avancement physique,
allocations budgétaires, dépenses agrégées et avancement financier ; calendrier et Gantt
si pertinent ; retards, écarts, justificatifs, actions correctives, validation des
réalisations et dashboard d’exécution. Conserver le planning initial. Les retards,
justificatifs et corrections essentiels ne requièrent pas les compléments correspondants.

### Étape 19 — Intégration fonctionnelle des modules de base

Statut : **En cours**. Synthèse du projet et tableau de bord organisation refondus ;
intégration globale du parcours et validations à terminer.


Parcours : créer programme puis projet ; définir les objectifs ; construire le cadre
logique ; définir résultats/indicateurs ; fixer baseline et cibles ; planifier les
activités ; saisir et valider les réalisations ; suivre les écarts ; consulter les
performances ; produire une synthèse de suivi. Alimenter le dashboard organisation.
Atteinte d’indicateur, avancement physique et consommation financière restent distincts.

**Jalon 3 — MVP métier :** ONG capable de gérer projets, cadre logique, indicateurs et
exécution. Après intégration API, expérimentation avec de vrais utilisateurs métier.

## PHASE 4 — Développement des six modules complémentaires

### Étape 20 — M04 : Collecte avancée des données

Statut : **En attente de recette**. Écrans locaux livrés le 3 décembre 2026 ;
backend, tests et règles à valider.


Formulaires dynamiques, champs/types de réponse, sections, obligations, conditions,
validation, prévisualisation et publication ; campagnes, agents affectés et soumissions ;
vérification/validation, correction, import/export, lien aux indicateurs, qualité,
doublons, préparation KoboToolbox et supervision de synchronisation mobile. Formulaire
publié immuable. Coordonner hors connexion et connecteurs réels avec backend et mobile ;
synchroniser n’est pas valider une réalisation métier.

### Étape 21 — M06 : Analyse et reporting avancés

Statut : **En attente de recette**. Écrans locaux livrés le 3 décembre 2026 ;
backend, tests et règles à valider.


Dashboards personnalisables et KPI ; analyses par projet, programme, période,
géographie et secteur ; comparaison objectifs/réalisations, analyses multidimensionnelles,
visualisations interactives ; modèles de rapports, rapports périodiques/bailleurs/
consolidés, exports PDF et Excel si pertinent, historique des rapports. Exploiter
uniquement les données des modules disponibles et autorisés. Étudier l’assistance IA
ultérieurement sans inventer de capacités ni de résultats vérifiés.

### Étape 22 — M07 : Évaluation des projets

Statut : **En attente de recette**. Écrans locaux livrés le 3 décembre 2026 ;
backend, tests et règles à valider.


Planification ; évaluations initiales/intermédiaires/finales ; types et critères,
questions évaluatives, méthodologie, termes de référence, évaluateurs ; constats,
résultats, conclusions, recommandations, plans d’action, suivi, rapports et historique.

### Étape 23 — M08 : Gestion des bénéficiaires

Statut : **En attente de recette**. Écrans locaux livrés le 3 décembre 2026 ;
backend, tests et règles à valider.


Registre individus, ménages, groupements/structures ; enregistrement/modification,
recherche/filtres, données démographiques, désagrégations et localisation ; rattachement
aux projets, interventions, services reçus et suivi ; doublons, statistiques et
agrégation vers les indicateurs. Protéger les données personnelles et les accès aux
informations individuelles. Distinguer participation répétée et bénéficiaire unique ;
aucun dédoublonnage nominatif implicite lorsque ce module n’est pas disponible.

### Étape 24 — M09 : Gestion des risques et incidents

Statut : **En attente de recette**. Écrans locaux livrés le 3 décembre 2026 ;
backend, tests et règles à valider.


Registre, identification/classification, probabilité, impact, criticité et matrice ;
responsables, mitigation, mesures et risques résiduels ; déclaration/classification
d’incidents, traitement, escalade, actions correctives, clôture, historique et dashboard.

### Étape 25 — M10 : Gestion documentaire avancée

Statut : **En attente de recette**. Écrans locaux livrés le 3 décembre 2026 ;
backend, tests et règles à valider.


Bibliothèque par projet, dossiers/catégories, métadonnées, téléversement, recherche/filtres,
prévisualisation/téléchargement, versions/historique, permissions, archivage, liens aux
activités/indicateurs/évaluations et gestion des accès. Le backend stocke réellement
les fichiers. Le dépôt et l’accès aux justificatifs essentiels du noyau restent possibles
sans ce complément.

### Étape 26 — Intégration des modules complémentaires

Statut : **En cours**. Les écrans complémentaires existent ; les rattachements
M04→M03, M08→M03, M10 et l’exploitation M06 restent à compléter.


Vérifier M04 → M03 ; M08 vers les désagrégations M03 ; M06 exploitant les modules
disponibles ; M07 exploitant projets/résultats ; M09 exploitant l’exécution ; M10
centralisant les documents. Ces échanges ne deviennent pas automatiquement des
prérequis techniques obligatoires. Tester les configurations de licence, dont le
noyau seul, ainsi que désactivation sans perte et maintien des fonctions essentielles.

**Jalon 4 :** dix modules métier développés, intégrés et accessibles selon licences
et habilitations. Le catalogue seul ne satisfait pas ce jalon.

## PHASE 5 — Application mobile et collecte terrain

### Étape 27 — Conception de l’application mobile

Statut : **Non commencée**.


Parcours, priorités, maquettes/navigation, contexte organisation/projet, contrats API,
stratégies hors connexion et synchronisation, conflits et sécurité locale.
Faire valider la technologie avant développement. Ne pas créer automatiquement de
projet mobile ; cela ne remet pas en cause l’unicité de l’application web Angular.

### Étape 28 — Développement de l’application mobile

Statut : **Non commencée**, conditionnée à la validation de l’architecture mobile.

Authentification ; activités affectées et campagnes ; téléchargement des formulaires ;
saisie, hors connexion et brouillons ; justificatifs, photos et géolocalisation si
nécessaire/autorisée ; synchronisation, erreurs/conflits, historique des soumissions
et notifications. Tester les connexions faibles et intermittentes.

### Étape 29 — Intégration mobile et web

Statut : **Non commencée**.


Supervision web des collecteurs, affectations de campagnes, soumissions, suivi des
synchronisations, validation, anomalies et exploitation dans les indicateurs.

## PHASE TRANSVERSALE — Intégration progressive avec Spring Boot

Démarrer l’intégration d’une fonctionnalité dès que son API et son contrat sont
disponibles, sans attendre les dix modules. Respecter la coordination avec le collègue
et l’étape fonctionnelle sélectionnée ; ne construire aucun faux backend complexe.

### Étape T01 — Harmonisation des contrats API

Statut : **Non commencée** pour les contrats convenus ; orientations documentées.

Coordonner DTO, identifiants, modèles/énumérations, routes API/OpenAPI, pagination,
recherche/filtres, dates, erreurs, permissions, états/transitions et validation.
Documenter les divergences et décisions. Les ports de repository ne fixent pas les
endpoints ni une politique métier définitive.

### Étape T02 — Authentification réelle et sécurité

Statut : **Non commencée**.


Connexion/déconnexion réelles, sessions, expiration/renouvellement, récupération,
acceptation d’invitation, contexte organisation, autorisations, guards/interceptors
et traitement 401/403. Définir avec le backend jetons, cookies et mécanismes de session.
Aucun secret sensible dans le frontend. Le booléen de démo actuel n’est pas un précurseur
contractuel d’un mécanisme de sécurité.

### Étape T03 — Remplacement progressif des simulations

Statut : **Non commencée** ; adaptateurs mémoire et ports remplaçables existants.

Par fonctionnalité/API disponible : remplacer fixtures, intégrer services HTTP,
chargement/erreurs, formulaires, actualisation après modification, pagination,
autorisations et parcours réels. Garder les données fictives identifiées et exclure
les mocks lors du raccordement réel à la production. Aucun faux backend jetable complexe.

### Étape T04 — Validation de l’isolation multi-tenant

Statut : **Non commencée**.


Avec le backend : isolation, changement d’organisation, appartenances, projets,
licences, permissions, fichiers/exports, notifications, sessions simultanées et
tentatives d’accès croisé. Spring Boot reste responsable des contrôles définitifs.
Les tests structurels frontend ne prouvent pas l’isolation réelle.

## PHASE 6 — Qualité, recette et mise en production

### Étape 30 — Harmonisation graphique générale

Statut : **Non commencée** pour la revue complète. Design system/finitions existants.

Revoir cohérence, typographie, espaces, alignements, couleurs, composants/icônes,
navigation, formulaires, tableaux, graphiques, responsive/accessibilité, chargements,
états vides, erreurs et confirmations d’opérations sensibles. Un produit visuellement
unique, avec des compositions adaptées à chaque usage ; pas de répétition systématique
de KPI et tableaux génériques. Recette navigateur effectuée par l’utilisateur.

### Étape 31 — Optimisation des performances

Statut : **Non commencée** pour la revue complète. Lazy loading déjà présent.

Analyser bundle, chargement, HTTP/pagination, grands tableaux/graphiques, mémoire,
cache utile, documents et faible connexion. Traiter les avertissements actuels de
bundle/CSS sans relever les budgets pour les masquer. Pas d’optimisation prématurée.

### Étape 32 — Tests et recette fonctionnelle

Statut : **Non commencée** pour la recette globale ; tests incrémentaux déjà exécutés.

Tests unitaires, composants, services, formulaires, règles métier, permissions/licences,
intégration, parcours, non-régression, multi-tenant et sécurité avec le backend.
Préparer des scénarios complets et réalistes. Chaque étape continue d’apporter les
tests nécessaires avant cette phase finale.

### Étape 33 — Documentation et assistance utilisateur

Statut : **Non commencée** pour les guides complets ; documentation technique présente.

Guides administrateur BINOV, administrateur organisation, utilisateur et collecteur ;
documentation fonctionnelle des modules, aide contextuelle, documentation technique
frontend/API, installation et déploiement. Maintenir roadmap/handoff à chaque étape,
sans attendre cette finalisation documentaire.

### Étape 34 — Préparation du déploiement

Statut : **Non commencée**. Le build statique existe, aucun déploiement effectué.

Environnements développement/recette/production, URL API, build, HTTPS, gestion des
erreurs en production, monitoring, mises à jour et retour arrière. Coordonner
sauvegardes, migrations, restaurations et supervision avec le backend.
**Aucun déploiement réel sans autorisation explicite de l’utilisateur.**

### Étape 35 — Expérimentation pilote et corrections finales

Statut : **Non commencée**.


Préparer une démonstration/recette pour une organisation pilote ; recueillir compréhension,
facilité d’utilisation, pertinence métier, processus, rapports, performances et problèmes.
Corriger anomalies et priorités avant la production définitive.

## 5. Méthode de travail obligatoire à chaque étape

1. Lire les références et inspecter le code réellement présent.
2. Identifier le périmètre, les interactions, les hypothèses et fichiers concernés.
3. Présenter brièvement l’approche, puis implémenter l’étape sélectionnée.
4. Réutiliser ce qui fonctionne, préserver conventions et éventuelles modifications utilisateur.
5. Vérifier les comportements et les tests nécessaires, puis compiler.
6. La recette graphique reste effectuée par l’utilisateur ; ne pas prétendre l’avoir faite.
7. Mettre à jour cette feuille de route et SESSION_HANDOFF.md, les contrats/hypothèses utiles.
8. Présenter le résultat et attendre la validation avant toute étape suivante.

Ne pas livrer seulement un plan une fois le développement d’une étape sélectionné.
Ne pas commencer plusieurs étapes à la fois. La présente intervention sélectionne uniquement
l’étape 02 Licences. L’étape 03 et les opérations de provisioning/invitation restent à venir.

Qualité graphique : moderne, professionnelle, sobre, élégante, cohérente, accessible,
facile à utiliser et adaptée aux professionnels du suivi-évaluation. NG-ZORRO personnalisé
avec le design system ; composition propre à chaque interface, sans KPI/cartes inutiles.

Cohérence : une source propriétaire par référentiel, mises à jour répercutées dans les
écrans concernés, pas de fixtures contradictoires, doublons de services, valeurs métier
codées en dur à plusieurs endroits ou simulations présentées comme opérationnelles.

Protection : pas de commandes Git destructives, de suppression injustifiée, de nouveau
dépôt, de commit ou dépôt distant sans autorisation. Pas de déploiement non autorisé.
Aucun dépôt Git détecté dans le projet actuel ; ne pas en créer pour le suivi.

Compte rendu final concis : étape, fonctions réellement disponibles, interfaces,
principaux fichiers, tests/résultats, compilation, recette visuelle, limites/anomalies,
coordination backend et prochaine étape proposée. Ne jamais déclarer implémentée ou
validée une fonction qui n’a pas été effectivement réalisée ou vérifiée.

## 6. Hypothèses et décisions à valider avec le backend

- Champs obligatoires et référentiels Organisations ; identifiants et unicité métier.
- Codes de module stables après déclaration et classification des dix modules initiaux
  actuellement verrouillés ; renommage/migration éventuels à définir.
- Versions x.y.z et compatibilités, matrice de prérequis et échanges proposés,
  permissions associées et attestations de disponibilité/publication.
- Cycle licence : dates, expiration, renouvellement, suspension/réactivation, éventuelle
  grâce, consultation/export/conservation après désactivation. Aucun tarif inventé.
- Conditions exactes licence/provisionnement/invitation/activation et reprises idempotentes.
- Contrats HTTP, pagination/erreurs, contrôle des conflits et transport du tenant.
- Authentification/session, permissions effectives, périmètres projet/zone et audit.
- Méthodes d’agrégation et calcul selon indicateur ; données validées et provenance.
- Périmètre financier limité, imports/exports, connecteurs, offline/mobile et conflits.

Règles antérieures conservées : cadre logique approuvé immuable, cibles versionnées,
planning initial préservé, formulaire publié immuable, réalisation officielle après
validation, synchronisation distincte de validation, données manquantes distinctes de
zéro, bénéficiaire unique distinct de participation. Aucun historique supprimé par
une désactivation de module ; aucune donnée cliente accessible implicitement au central.

## 7. Vérifications et point de reprise

Vérification finale de l’étape 02 : npm run verify réussi avec 84 tests Angular dans
15 fichiers, 7 tests structurels, contrôle de frontières/hygiène et build de production
(~903,26 kB initiaux). Tests de dates/expiration, configuration, transitions/révisions,
store, parcours, erreurs et propagation inter-écrans. Résultats également consignés
dans SESSION_HANDOFF.md. La recette visuelle/métier n’est pas déduite
de ces contrôles. Les 35 étapes et T01–T04 de cette feuille de route sont conservés.

Avertissements connus non bloquants : bundle initial et plusieurs styles de composants
au-dessus des seuils d’avertissement. Les limites bloquantes restent inchangées.
Contrôles frontend réussis ≠ recette visuelle, métier ou sécurité.

Commandes adaptées au Node Homebrew 22.23.5 de cette machine :

```sh
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
CI=1 NG_BUILD_MAX_WORKERS=1 NG_BUILD_SASS_EMBEDDED=0 npm run verify
```

Le cache natif avait provoqué un abort ; ces options ne modifient pas les scripts usuels.
Conserver tsconfig incluant src/**/*.ts hors spec, NzDropdownModule et le thème Less
complet. L’archive du squelette initial reste dans architecture/migrations/.

Aucun rendu navigateur n’est vérifié par l’agent, conformément à la demande utilisateur.
La précédente tentative de serveur local a été refusée avec EPERM sur 4200 ; aucun
serveur actif n’est promis. Ne pas relancer le navigateur ou contourner cette limite.

**Prochaine décision :** recette utilisateur des licences et retour sur les hypothèses,
puis autorisation avant l’étape 03 Finalisation de l’assistant d’ouverture. Ne pas
recommencer le catalogue, ni considérer les modules métier comme implémentés/publiés.
Aucune autre étape n’est démarrée automatiquement.

### Ajustement préalable à l’étape 03 — simulation et finitions

Statut : **En attente de recette**. Parcours création organisation → configuration →
émission de licence vérifié automatiquement, ainsi que modification active et propagation.
Politique centrale commerciale distincte des états techniques, mode API sans repli,
contrôles de dépendances conservés. Navigation, formulaires, tableaux, catalogue et fiches
épurés : suppression des rappels de prototype, versions décoratives et explications
techniques répétitives. Les limites de simulation restent documentées. L’utilisateur
assure la recette navigateur ; aucune inspection graphique effectuée. Attendre son
autorisation avant l’étape 03, qui reste non commencée.

### 2 décembre 2026 — priorité aux implémentations des tenants

L’utilisateur demande de reporter les tests et contrôles complets. L’étape 03 a été
implémentée ; aucun navigateur utilisé. Dernière suite lancée avant cette instruction :
91 tests réussis / 92, parcours complet arrêté par le délai de 5 secondes. À examiner
ultérieurement ; aucune validation finale ni réussite complète revendiquée. Les dernières
protections de changement de tenant n’ont pas été retestées. Le prochain travail doit
privilégier les parcours tenant, en gardant distincts implémentation et recette.

### Priorité confirmée — espace des tenants (09 à 14)

L’utilisateur choisit explicitement de travailler sur 09–14 et de voir le reste ensuite.
Étape 09 implémentée et build production réussi (~930,94 kB initiaux, avertissements
connus). Pas de tests ni navigateur pour cette tranche. Étape 10 est la prochaine
tranche : contexte et accès complets, sans confondre les pages d’attente avec 11–14.
Les étapes 04–08 restent à reprendre plus tard ; aucun statut Validée n’est déduit.

### Tranche 10–14 — implémentations autorisées ensemble

L’utilisateur autorise explicitement de poursuivre jusqu’à 14 puis de revenir aux
étapes sautées. Interfaces livrées : utilisateurs et invitations, rôles/matrice/export,
structure/référentiels, paramètres/identité visuelle, profil, licence readonly, audit et
notifications. Accès et données délimités par tenant en simulation. Sélection et
rattachements de projets consomment une projection actuellement vide ; parcours réel
à compléter avec M01. Les modules métier restent des pages d’attente.

Compilation de production réussie (~935,22 kB initiaux) ; aucune campagne de tests ni navigateur. Ne pas
marquer cette tranche Validée : recette fonctionnelle et sécurité backend restent à faire.
Après cette tranche, reprise prévue à 04 Provisionnement, puis 05–08. Pas de nouveau
module métier, paiement, backend, dépôt ou déploiement introduit.

### Reprise des étapes centrales — 04

L’utilisateur confirme la reprise. Étape 04 implémentée avec source commune entre
assistant et supervision ; compilation production réussie (~935,22 kB initiaux),
avertissements existants conservés, aucun test ni navigateur. Pas de provisionnement
PostgreSQL réel, aucune donnée de connexion exposée. Prochaine tranche : 05 Invitations
et activation centrale, distincte des invitations de personnel client de l’étape 11.

### Reprise centrale — 05

Étape 05 implémentée : invitation principale, profil destinataire, activation explicite,
registre partagé avec l’assistant et appartenance cliente dérivée de l’acceptation locale.
Le login distingue le personnage BINOV du personnage client ; aucun droit réel n’est
inféré de cette simulation. Compilation réussie, recettes/tests différés, aucun navigateur.
Prochaine tranche : 06 Cycle de vie des organisations (suspension/réactivation/archivage
et règles de conservation), sans recommencer l’activation initiale déjà raccordée.

### Reprise centrale — 06

Cycle de vie implémenté en frontend local : quatre états administratifs dont archived,
suspension/réactivation et archivage/restauration sans effacement. L’organisation ne
change pas automatiquement les états licence/provisionnement/invitation. Les décisions
et les opérations de licence sont consultables dans la fiche. Permissions des rôles
prédéfinis cohérentes avec les attributions relues, sans supprimer les données historiques.
Compilation production réussie (~946,91 kB initiaux), avertissements connus et budgets
inchangés. Tests/recette différés, aucun navigateur. Prochaine tranche : 07 Utilisateurs BINOV.


### Reprise tenant — étape 15 / M01

Sur dernière instruction utilisateur, 07–08 sont reportées pour poursuivre les interfaces
tenant. M01 remplace sa page d’attente : projets/programmes, création/modification,
référentiels/équipe, budgets prévisionnels, cibles agrégées, jalons, historique,
archivage/restauration et contexte projet partagé. Aucune étape M02–M10 démarrée.
Source mémoire unique par tenant, pas de backend ni de persistance ajoutés. La publication
commerciale simulée et l’état technique du catalogue restent deux notions distinctes.

Validation : build production réussi (~955,07 kB initiaux), contrôle structurel réussi,
budgets inchangés. Avertissements de taille initiaux et SCSS existants. Tests et navigateur
différés par instruction utilisateur ; aucune validation visuelle/métier revendiquée.
Coordination backend et périmètre exact : integration/M01_PROJECTS.md.
Prochaine proposition tenant : 16 / M02, après retour sur cette tranche.


### Formulaire M01 et tranche 16 / M02

Le retour utilisateur a donné priorité à la présentation et à la simplicité du formulaire
projet : feuille continue, essentiels d’abord, compléments dépliables, propositions utiles,
contrôles préservés. M02 ensuite implémenté en frontend local, sans développer M03/M05.
Répertoire projet minimal partagé, sans extension implicite des droits de lecture M01.
Données du cadre isolées par tenant/projet ; versions approuvées immuables et révisions
justifiées. Indicateurs non inventés : association réelle en attente du registre M03.
Tests et navigateur différés ; règles de hiérarchie, complétude et validation à coordonner
avec le backend. Les statuts techniques du catalogue ne sont pas artificiellement relevés.
Prochaine proposition : 17 / M03 après retour sur cette tranche.

Validation technique de la tranche formulaire/M02 : compilation production réussie
(955,45 kB initiaux), contrôle structurel réussi ; budgets inchangés. Avertissements
antérieurs de taille conservés, sans nouvel avertissement de style M01/M02. Aucun
test unitaire/fonctionnel ou navigateur exécuté ; aucune recette visuelle/métier revendiquée.


### Stepper M01 pleine largeur et étape 17 / M03

La présentation centrée M01 a été explicitement rejetée par l’utilisateur : remplacée
par un assistant pleine largeur en cinq étapes, avec récapitulatif et contrôles avant
progression. Conserver cette préférence ; ne pas revenir aux accordéons centraux.
M03 ensuite implémenté et raccordé à M02 : registre, définitions/cibles, mesures,
validation/corrections, performances/graphique, CSV et justificatifs en mémoire.
Aucun module complémentaire requis pour la saisie, l’import simple ou les justificatifs.
Source unique par tenant/projet ; liens M02 centralisés, catalogue technique inchangé.
Tests et navigateur différés ; règles/formules/états provisoires détaillés dans
integration/M03_INDICATORS.md. Prochaine proposition : 18 / M05 après retour utilisateur.

Validation technique stepper/M03 : compilation production réussie (955,58 kB initiaux),
contrôle de structure réussi après les derniers ajustements. Budgets inchangés,
avertissements antérieurs de bundle/styles conservés ; aucun nouveau dépassement
SCSS M01/M03. Tests et recette visuelle/métier différés, sans navigateur.


### Étape 18 : tranche essentielle, puis débrief

L’utilisateur réduit explicitement le périmètre pour avancer rapidement. Socle M05
frontend implémenté ; étape En cours, pas intégralement terminée. Données déclarées,
contrôles et source unique par tenant/projet. Aucun Gantt ni workflow de validation
présenté comme réalisé. Recette/tests différés, aucun navigateur. Débrief demandé avant
la prochaine tranche. Compléter M05 et cadrer 19 selon le prochain retour utilisateur.

Validation technique du socle M05 : build production réussi (955,59 kB initiaux) et
contrôle de structure réussi ; budgets inchangés, avertissements antérieurs conservés,
aucun dépassement de style M05. Tests et navigateur différés, recette métier en attente.

### 4 décembre 2026 — retour DG, refonte de la vue d'ensemble et création rapide

La présentation du 3 décembre a fait remonter deux retours : tableau de bord client
trop plat et formulaire de création trop espacé, avec la suggestion d'une modale.

- Vue d'ensemble refondue (`tenant-workspace/home`) : bandeau du projet suivi,
  KPI de pilotage (projets, activités terminées/retards, indicateurs renseignés,
  budget exécuté), points d'attention actionnables, performance des indicateurs,
  situation des projets, exécution budgétaire (validé/en attente/disponible/reçu)
  et agenda des 45 jours. Les données finance sont lues depuis FINANCE_REPOSITORY
  quand les droits M05 le permettent.
- Création rapide : `project-quick-create.component.*` ouvre une modale large
  (860 px) et dense depuis la liste M01 et la vue d'ensemble. Champs essentiels
  visibles, compléments repliables (périmètre, équipe, bénéficiaires, description),
  accès à l'éditeur complet pour la structure budgétaire et les jalons. Les
  routes `/modules/M01/projets/nouveau` et `/programmes/nouveau` restent
  disponibles pour l'édition complète.
- Tests : les 3 échecs précédents sont corrigés (locale fr dans le setup Vitest,
  ActivatedRoute mocké pour la récupération, attente du chargement des invitations
  dans le test d'ouverture). Le test structurel de palette attend désormais le
  token primaire #1f5fd6. Harmonisation des anciens bleus #2563eb/#245dc3.

Vérifications exécutées : 92/92 tests Angular, 7/7 tests structurels, contrôle de
frontières, build production réussi. Recette visuelle/métier à effectuer par
l'utilisateur ; aucun navigateur piloté.

### 4 décembre 2026 (suite) — création modale en stepper et graphes de pilotage

- La modale de création devient le parcours complet en 6 étapes (5 programme) ;
  les routes `/nouveau` redirigent vers `/modules/M01?nouveau=...`. L'éditeur
  pleine page reste réservé à la modification.
- Dashboard : bandeau bleu plus lisible et deux graphes (atteinte des cibles,
  planning des activités avec avancement et jalons).
- Build production, contrôle de structure et tests exécutés. Recette visuelle
  par l'utilisateur.
