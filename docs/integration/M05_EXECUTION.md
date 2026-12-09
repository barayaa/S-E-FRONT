# M05 — Suivi de l’exécution : socle essentiel

Le 2 décembre 2026, l’utilisateur a demandé une intervention courte : l’essentiel
important, puis un débrief. Le périmètre de cette tranche est volontairement limité.
Étape 18 **En cours**, socle frontend implémenté, en attente de recette. Ne pas présenter
l’ensemble de M05 comme terminé. Étape 19 non commencée.

## Interfaces et données

Menu Suivi de l’exécution, `/tenant-workspace/modules/M05`, contexte projet commun.
Liste/recherche/filtres par état ou retard, pagination et vue chronologique Échéances.
Création et modification du planning : code, intitulé, description, responsable,
dates prévues, budget et devise. Fiche avec mise à jour du suivi : statut, avancement
physique déclaré, dates réelles, dépenses cumulées, actions correctives, commentaire et
lien justificatif HTTP(S). Historique des opérations et des changements de dates.
Formulaires pleine largeur, sans feuille étroite centrée.

Le répertoire des personnes provient de TenantAdministrationStore (id/nom/état), sans
jeu de données utilisateur recopié. Un projet créé dans M01 est immédiatement
sélectionnable ; les liens M01 vers M05 ouvrent maintenant cette interface.

Modèles, port EXECUTION_REPOSITORY, adaptateur mémoire et store locaux dans execution/,
fournis par les routes lazy M05. Map par tenant/projet ; pas de persistance au
rechargement, pas de serveur/API ni dépendance ajoutée. Mode API refusé explicitement.
Lecture et commandes contrôlent contexte, licence et permissions M05.read/create/update.
Écritures soumises à la révision capturée à l’ouverture du formulaire. Les changements
de tenant/projet/identité/droit vident les projections et formulaires ; confirmation
des saisies en navigation et lors du changement de projet depuis le header.

## Règles provisoires

- Code unique dans le projet, 2–30 caractères, nom 3–180 caractères.
- Responsable actif ; un responsable historique devenu inactif peut être conservé.
- Période prévue valide et comprise dans celle du projet. Planning initial conservé
  séparément des dates prévues actuelles ; modification des dates motivée (5 caractères).
- Budget et dépenses finis, >= 0, plafond de saisie 10^15 ; devise de trois lettres.
  Code/devise verrouillés après le début du suivi. Dépenses = total cumulé déclaré,
  jamais une écriture comptable ajoutée à chaque sauvegarde.
- Statuts proposés : Planifiée, En cours, Bloquée, Terminée. Avancement entre 0 et 100 %.
  Début réel obligatoire si commencée/avancement > 0. Terminée nécessite 100 % et une
  fin réelle ; les autres états restent ouverts. Dates réelles dans l’ordre, avec
  dépassement de la période prévue permis pour représenter un vrai retard.
- Bloquée : action corrective obligatoire. Les dépassements de budget sont signalés,
  sans blocage arbitraire ni conversion entre monnaies.
- Retard : échéance actuelle dépassée et activité non terminée. Planning initial et
  historique restent lisibles après replanification.
- Lien justificatif HTTP(S) sans identifiants intégrés, ouverture uniquement sur clic.

Les montants sont regroupés par devise, jamais additionnés entre monnaies. Pas de
moyenne arbitraire de l’avancement des activités : seules les valeurs par activité et
les nombres d’activités terminées/en retard sont présentés. Avancement physique et
financier distincts. Ces données sont **déclarées**, sans validation officielle simulée.
Les alertes sont évaluées à la consultation, sans notification programmée.

## Complément du 3 décembre 2026

- Vue **Gantt** (`execution-gantt.component.ts`) : période prévue avec remplissage selon
  l'avancement déclaré, planning initial en pointillés si replanifié, période réelle,
  repère du jour, activités en retard signalées. Mêmes filtres que la liste, sans pagination.
- **Validation des réalisations** : état Déclarée / Validée / À corriger, permission
  `module.M05.validate`. La validation fige l'avancement et les dépenses validés ; tout
  nouveau suivi remet la réalisation à « Déclarée ». Renvoi pour correction : commentaire
  de 5 caractères minimum. Aucune séparation auteur/validateur imposée (à valider).
- **Export CSV** des activités filtrées (permission `module.M05.export`), protégé contre
  l'injection de formules via l'utilitaire CSV de M03.
- **Jalons et livrables** par activité (type, intitulé, échéance dans la période prévue,
  marquage atteint), repères en losange dans le Gantt. **Lien M02** : champ facultatif
  vers une activité du cadre logique (version approuvée, sinon la plus récente) ; le
  dépôt M05 est maintenant fourni au niveau de l'espace pour être lu par la synthèse.
- **Synthèse du projet** (`/tenant-workspace/synthese`, étape 19 en première version) :
  identité du projet, cadre logique, indicateurs (référence/réalisé validé/cible), activités,
  budget par devise, prochains jalons. Chaque bloc respecte les droits M02/M03/M05.
- Écran Théorie du changement (M02) : guide de lecture et renvoi vers la Chaîne de résultats.

## Ce qui reste à faire

Plans de travail annuels/périodiques et versions approuvées, tâches/sous-activités,
jalons et livrables M05, calendrier mensuel, fichiers justificatifs locaux/serveur (seuls les liens sont fournis ici),
export, rattachement des activités M02 et synthèse intégrée du projet (étape 19).
Aucune de ces fonctions n’est présentée comme opérationnelle.

Backend à coordonner : DTO, permissions/périmètres projets, états/transitions, validation,
verrouillage du planning approuvé, montants décimaux/devises, conservation/audit,
justificatifs, consolidation financière et transport HTTP asynchrone. Aucun backend,
comptabilité, Gantt, module complémentaire ou authentification définitive développé.

## Vérifications

Build production réussi après les derniers ajustements (955,59 kB initiaux), contrôle
de structure réussi. Avertissements de taille antérieurs conservés, pas de dépassement
de styles M05.
Budgets inchangés. Tests et navigateur différés conformément aux instructions ; aucune
validation visuelle/métier revendiquée. Recette à prévoir : créer/modifier une activité,
replanifier avec motif, mettre à jour avancement/dépenses, terminer/bloquer, vérifier
retards, dépassements, historique et isolation lors d’un changement de projet/tenant.

## Retour DG du 4 décembre 2026 — tableau de bord de pilotage

L'accueil (`/tenant-workspace`) n'utilise plus les donuts. Il présente les
informations utiles au pilotage : bandeau du projet suivi, KPI (projets,
activités terminées/retards, indicateurs renseignés, budget exécuté), points
d'attention actionnables, performance des indicateurs, situation des projets,
exécution budgétaire issue de FINANCE_REPOSITORY et agenda des 45 jours.
La création rapide de projet est disponible depuis l'accueil via la modale
`project-quick-create`.

### Suite du 4 décembre — création modale et graphes

La création M01 est désormais 100 % modale, en stepper (6 étapes projet,
5 programme), avec la structure budgétaire et les jalons intégrés. L'accueil
affiche un graphe d'atteinte des indicateurs et un planning graphique des
activités (prévu, avancement déclaré, planning initial, jalons, retard, jour).
