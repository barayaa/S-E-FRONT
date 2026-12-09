# Contexte fonctionnel BINOV

## Vision validée
Produit SaaS intégré de suivi-évaluation commercialisé par BINOV aux ONG, institutions
et programmes. Une base de code commune sert plusieurs organisations sans branches
clientes. Chaque tenant possède données, projets, configuration, licence et habilitations.
Le changement vers une application frontend unique ne modifie aucune de ces décisions.

## Architecture du service
Backend Spring Boot en monolithe modulaire et PostgreSQL. Une base centrale contient
administration SaaS, identités et licences ; une base métier distincte par organisation,
avec schéma commun même si certains modules sont désactivés. Plusieurs bases peuvent
cohabiter sur une instance ; automatisation du provisionnement et migrations côté backend.
Aucun identifiant PostgreSQL n'est communiqué au frontend.
Identité centrale, appartenances à plusieurs organisations, rôles et habilitations locaux.
Permissions effectives et périmètres projets/zones déterminés par Spring Boot.

## Espaces et création d'organisation
Platform Admin : organisations, licences, catalogue, dépendances, invitations,
provisionnement, supervision et audit central. Aucun accès implicite aux données métier.
Tenant Workspace : utilisateurs, rôles, équipes, projets et modules autorisés.
Les profils proposés sont des modèles adaptables, pas une hiérarchie imposée.

Parcours cible : création d'organisation, configuration de licence, sélection des
compléments, vérification des dépendances, base dédiée, migrations, initialisation,
invitation de l'administrateur, activation, administration locale puis exploitation.
Un échec de préparation n'active pas l'environnement. Reprise et état de traitement visibles.
Le rapport exact entre invitation acceptée et activation reste à valider.

## Socle et modules
Socle technique : authentification, sessions, comptes, rôles et permissions, référentiels,
notifications, audit, fichiers privés, justificatifs et contexte organisationnel.

| Code | Fonction | Niveau |
|---|---|---|
| M01 | Projets, programmes, composantes, zones, budgets et équipes | Base |
| M02 | Cadre logique, théorie du changement, résultats et hypothèses | Base |
| M03 | Indicateurs, baseline, cibles, mesures et désagrégations | Base |
| M05 | Activités, calendrier, livrables, avancement et suivi budgétaire | Base |
| M04 | Formulaires, missions, collecte, synchronisation et connecteurs | Complément |
| M06 | Analyses consolidées, rapports et cartographie avancée | Complément |
| M07 | Études d'évaluation et suivi des recommandations | Complément |
| M08 | Registre de bénéficiaires et historique des interventions | Complément |
| M09 | Risques, incidents, criticité et atténuation | Complément |
| M10 | Bibliothèque, recherche, versions et archivage documentaire | Complément |

Licence, catalogue, dépendances techniques et permissions ne sont pas interchangeables.
En production, catalogue commercial limité aux fonctionnalités développées et disponibles.
En démonstration frontend, les dix modules initiaux disposent d’une disponibilité
commerciale simulée distincte ; leurs états techniques réels restent inchangés.
Cette règle vaut aussi pour les futurs parcours simulés, sans lever les contrôles métier.
Les API réelles ne doivent jamais utiliser ces indicateurs pour autoriser un accès. Aucun code
ne naît de la création d'un enregistrement. Désactivation sans suppression des historiques,
avec blocage des opérations spécifiques ; consultation/export à préciser.

## Interactions et noyau autonome
Le projet est partagé. Résultats liés aux indicateurs ; activités reprises dans la
planification ; soumissions contrôlées et mappées vers des mesures ; données validées
réutilisées par analyses et évaluations. Préserver la provenance et éviter les ressaisies.
Sans M04 : saisie/import simple et validation. Sans M06 : synthèses essentielles.
Sans M08 : agrégats documentés sans promettre un dédoublonnage nominatif intégré.
Sans M09 : retards et corrections simples. Sans M10 : dépôt et accès aux justificatifs.
Sans M07 : suivi courant opérationnel. Les compléments ne rendent pas le noyau dépendant.

## Règles de cohérence
Version approuvée de cadre logique immuable ; révision justifiée. Cibles versionnées,
planning initial conservé, formulaire publié immuable. Réalisation officielle après validation.
Synchronisation distincte de validation ; données manquantes distinctes de zéro.
Atteinte d'indicateur, avancement physique et consommation financière sont différents.
Exemple : 650 producteurs validés / cible annuelle de 800 = 81,25 %, sans préjuger du
nombre de sessions réalisées. Participation répétée distincte de bénéficiaire unique.
Audit central distinct de l'audit métier ; informations pertinentes sans secrets.

## Responsabilités et points ouverts
Angular : interfaces, routing, saisie et restitution, état local et adaptation des actions.
Spring Boot : sécurité effective, routage tenant, calculs officiels, validation, audit,
provisionnement et intégrité. Les modèles provisoires ne sont pas des contrats définitifs.
Collecte mobile, suivi financier détaillé, authentification, transport tenant, règles
précises d'agrégation et certains workflows restent à harmoniser avec le backend.

Référence : dossier fonctionnel v1.1, 26 pages, consulté intégralement dans la session,
le cahier des charges `plateforme_suivi_evaluation.pdf` (document externe, non versionné).
Ce dossier contient des propositions et des maquettes, pas un contrat d'API.
