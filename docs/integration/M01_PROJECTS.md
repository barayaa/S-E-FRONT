# M01 — Projets et programmes

## Tranche frontend du 2 décembre 2026

Priorité utilisateur : poursuivre les interfaces des tenants. Les étapes centrales
07–08 restent reportées ; les étapes clientes 09–14 ne sont pas recommencées.
M01 dispose maintenant de ses interfaces, en mémoire et sans API. Statut : En attente
de recette. Aucun navigateur ni campagne de tests, conformément aux instructions.

## Interfaces et source

Dans l’espace client, menu Projets et programmes :

- `/tenant-workspace/modules/M01` : onglets Projets/Programmes, recherche insensible aux
  accents, filtres état/programme, pagination et états vides/erreur avec reprise.
- `/modules/M01/projets/nouveau`, `/projets/:id/modifier`, `/projets/:id` sous le préfixe
  `/tenant-workspace` ; mêmes routes pour `programmes`.
- Formulaire : code, intitulé, objectif, description, période, programme facultatif,
  zones, secteurs, partenaires/bailleurs, financements, budget/devise, cible agrégée,
  responsable, équipe et jalons datés.
- Dossier : vue d’ensemble, échéances, équipe/partenaires, historique et cycle de vie.
  Un programme présente ses projets et leurs budgets regroupés par devise, sans addition
  de monnaies différentes. Le budget propre du programme reste distinct de cette somme.
- Accueil : les trois derniers projets non archivés. Le sélecteur de contexte utilise
  le même répertoire ; l’action Travailler sur ce projet le sélectionne.
- Les accès M02/M03/M05 sélectionnent ce même projet. M02 dispose maintenant de son
  interface de cadre logique ; M03/M05 restent des pages d’attente.

`projects/project.model.ts`, `project.repository.ts`, `project.store.ts` sont propriétaires
des données. Le port `PROJECT_REPOSITORY` est fourni au niveau des routes clientes ;
l’adaptateur refuse le mode API. Aucune copie dans la source centrale Organisations.
Pas de projet initial artificiel : chaque tenant commence avec un portefeuille vide.
Le stockage est une Map par tenant, en mémoire de cette application ; rechargement =
perte des saisies. Pas de localStorage, fichier, serveur, dépendance ou persistance.
Le port synchrone suit l’approche actuelle de l’administration cliente ; l’intégration
HTTP devra harmoniser les DTO et introduire les opérations asynchrones correspondantes.

Le store remet sa projection à zéro lors d’un changement de tenant/identité/droits ;
les commandes vérifient le tenant actif, la licence et la permission de l’acteur.
Le core ne connaît que la projection minimale du répertoire projets. Aucun import de
fonctionnalité dans core/shared/layouts. Les pages restent chargées à la demande.

## Réutilisation et rattachements

Les références et personnes viennent de TenantAdministrationStore, sans second jeu de
données. La projection des personnes M01 contient identifiant/nom/état, sans adresse
électronique. Les responsables et nouveaux membres doivent être actifs. Un rattachement
historique devenu inactif peut être conservé lors d’une édition.
Les références historiques sont conservées ; les contrôles d’archive/code des référentiels
consultent les usages projet projetés pour le contexte chargé. Le backend devra assurer
la vérification exhaustive des usages entre modules ; la projection UI n’est pas
une contrainte d’intégrité serveur. Le répertoire distingue maintenant les usages
de références et les métadonnées de contexte des dossiers complets M01 : ces usages
sont contrôlés même pour un administrateur de références sans lecture M01.

Les affectations administratives des utilisateurs réutilisent le répertoire M01. Un
projet archivé reste nommé dans leurs fiches et une affectation existante peut être
conservée ou retirée ; il n’est plus nouvellement attribuable ni sélectionnable.
L’équipe opérationnelle déclarée dans M01 et les affectations administratives des
utilisateurs sont encore deux relations distinctes : pas de synchronisation implicite
ni d’octroi automatique de droits. Harmoniser leur sémantique avec le backend.

## Règles provisoires

- Code unique dans le tenant (projets et programmes, archives comprises), normalisé
  en majuscules, 2–30 caractères alphanumériques/tirets/traits de soulignement.
- Modification du code permise seulement en brouillon et si aucun projet ne référence
  le programme. Le type projet/programme ne change pas après création.
- Intitulé 3–180 caractères ; objectif requis (3 000 maximum), description 5 000 maximum.
- Début et fin civils obligatoires et valides, début <= fin. La période d’un projet
  rattaché est incluse dans celle du programme ; réduire celle du programme ne peut
  exclure un projet existant. Aucun programme archivé comme nouveau rattachement.
- Budget fini >= 0, plafond de saisie 10^15, devise sur trois lettres. Cible agrégée
  entière >= 0. Zéro est la valeur initiale ; aucune donnée bénéficiaire nominative.
  Ce plafond et le traitement des devises/montants sont à valider avec Spring Boot.
- Responsable obligatoire ; références du tenant et types cohérents. Jalons facultatifs,
  50 maximum, titre 160 caractères, date comprise dans la période.
- Contrôle de révision avant modification/transition pour écarter une écriture obsolète.

Cycle provisoire :

| État | Transitions proposées |
|---|---|
| Brouillon | Planifié, Archivé |
| Planifié | En cours, Brouillon, Archivé |
| En cours | En pause, Clôturé |
| En pause | En cours, Clôturé, Archivé |
| Clôturé | Archivé |
| Archivé | Brouillon (restauration) |

Création toujours en brouillon. Permission M01.create pour créer, M01.update pour
modifier, M01.manage pour les transitions ; lecture M01 requise dans l’adaptateur.
Motif obligatoire de 5–1 000 caractères ; les états ne changent pas automatiquement
avec les dates. Un programme ne s’archive pas tant que ses projets ne sont pas archivés.
Restaurer un projet suppose son programme non archivé. Aucun effacement de dossier,
de jalon ou d’historique par archivage. Les champs restent modifiables hors archive ;
la politique d’édition des dossiers clôturés et l’approbation restent à valider.

L’historique du dossier contient auteur, date, champs modifiés, changements d’état et
motifs. Il est propre à M01 : pas encore agrégé dans le journal général du tenant.
Aucune réussite d’exécution, dépense, performance ou réalisation n’est inventée.

## Limites et coordination backend

La synthèse projet présente les informations administratives réellement renseignées ;
les performances et l’exécution seront alimentées par M03/M05. Ni comptabilité, ni
consommation budgétaire, ni suivi de réalisation des jalons dans cette tranche.
Composantes, exercices, approbation/versionnement métier du dossier de conception
restent à détailler ; la révision locale est un verrou d’édition, pas ce versionnement.
Les exports et pièces jointes ne sont pas implémentés ici.

Décisions attendues : DTO/identifiants/routes/pagination serveur, relation programme-projet,
financements multiples, responsabilité et affectations, périmètres projet des permissions,
états/clôture/restauration, périodes, budget et devises, cible/unité des bénéficiaires,
journal commun, approbation et conservation. Les droits actuels portent sur le module
et l’organisation ; aucune sécurité réelle ou restriction serveur par projet revendiquée.
L’adaptateur local ne constitue pas un backend. La disponibilité commerciale du catalogue
reste séparée de l’implémentation technique ; les dix modules ne deviennent pas validés
techniquement du seul fait de cette tranche M01.

## Vérifications et recette à venir

- Compilation production Angular exécutée et réussie (955,07 kB initiaux à cette tranche).
- `npm run check:structure` exécuté et réussi : application unique et frontières d’import.
- Budgets inchangés ; avertissements initiaux et SCSS existants restent ouverts.
- Aucun test unitaire/fonctionnel ni navigateur exécuté. Aucun résultat d’une autre
  tranche ne vaut validation M01. Rendu visuel et métier à vérifier par l’utilisateur.

Parcours de recette différé : créer un programme, créer un projet autonome puis un
projet rattaché, modifier, rechercher/filtrer, sélectionner le contexte, affecter un
utilisateur, changer d’état avec motif, archiver/restaurer, vérifier l’historique et
changer de tenant. Contrôler doublons de codes, dates invalides, période hors programme,
jalon hors période, références étrangères, permissions et révision périmée.


## Ajustement du formulaire et raccordement M02

Sur retour utilisateur, le formulaire dispose maintenant d’une présentation continue,
centrée et plus aérée, avec champs confortables, bordures légères et actions en bas.
Nom, objectif, période, responsable et référence sont visibles en premier. Budget/cible,
zones/partenaires, équipe/description et jalons sont dépliables. Référence unique proposée
(sans verrou définitif avant sauvegarde), responsable initial présélectionné lorsqu’actif,
choix de devise avec conservation des codes existants, erreurs locales et contrôle de
période dès le formulaire. Les validations de l’adaptateur restent appliquées.
Le même éditeur sert les programmes et les modifications, sans perdre les anciens champs.

Le répertoire minimal id/code/nom/archive est maintenant lisible pour le contexte d’un
module autorisé (dont M02) ou la gestion des affectations, sans accorder la lecture des
dossiers complets M01. Il reste issu du même adaptateur. Aucun jeu de projets dupliqué.
Consulter M02_LOGICAL_FRAMEWORK.md pour le versionnement et les prochaines intégrations.


## Dernier retour utilisateur — priorité au stepper pleine largeur

La présentation centrée et les accordéons décrits précédemment sont remplacés, sur
rejet explicite de l’utilisateur, par un assistant pleine largeur NZ-Steps :
Informations générales → Périmètre → Ressources et équipe → Échéances → Récapitulatif.
Contrôles par étape, conservation des saisies lors des retours, navigation vers les
étapes précédentes et liens Modifier dans le récapitulatif. Aucun enregistrement
intermédiaire revendiqué ; la création est effectuée seulement à la confirmation
finale. Les champs facultatifs se parcourent sans les remplir. Formulaire identique
pour programme et modification, sans perte des validations de l’adaptateur.
M03 dispose désormais de son interface, ses liens depuis M01 ne sont plus provisoires.
