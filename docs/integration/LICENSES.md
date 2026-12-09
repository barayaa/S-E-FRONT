# Étape 02 — Gestion des licences SaaS

Implémentation frontend/simulation du 1er décembre 2026. En attente de recette utilisateur.
Modèles, états, dates et transitions provisoires, à harmoniser avec Spring Boot.
Mise à jour : les opérations commerciales sont maintenant testables sur les dix
modules initiaux via une disponibilité commerciale simulée distincte de leur état
technique réel. Voir [Politique de simulation](SIMULATION_POLICY.md).
Le dossier v1.1, pages 6–7, présente la licence au sein du parcours d’ouverture ;
il ne constitue pas un contrat API ni une politique commerciale définitive.

## Interfaces et périmètre

Routes sous `/platform-admin/licences` : registre, `/nouvelle`, `/:id`, `/:id/modifier`.
Liste : recherche référence/organisation sans accents, filtres état/organisation,
pagination 10 lignes, alertes sous 30 jours, dates et chargement/erreur/résultat vide.
Création/édition : Reactive Forms typés, association stable, dates, socle initial,
compléments, contrôle des dépendances, notes commerciales et récapitulatif.
Fiche : période, durée, état, organisation liée, modules et conditions d’éligibilité,
historique avant/après et confirmations d’opérations avec motif obligatoire.

Actions implémentées localement : créer/modifier un brouillon, émettre si éligible,
suspendre, réactiver si éligible, prolonger la validité si éligible. Toutes les
opérations sont simulées ; leurs limites sont documentées ici. Aucune opération n’active ou
ne suspend le statut administratif de l’organisation, ne provisionne une base,
n’envoie une invitation ou n’ouvre un droit utilisateur réel.

La modification du périmètre, des dates et des notes est ouverte également aux
licences émises/suspendues, avec motif obligatoire de 1 à 500 caractères. L’association
reste stable et l’état stocké est conservé. Les références, dates, socle, dépendances,
éligibilité commerciale et révisions sont recontrôlés avant écriture ; l’historique
enregistre la configuration avant/après. Aucune suppression de données métier.
Aucun tarif imposé, paiement ou facturation automatique.

## Source unique et cohérence

LicenseRepository est un port injectable list/create/update/execute (Observable),
fourni par LICENSE_REPOSITORY. InMemoryLicenseRepository est l’adaptateur local, sans
serveur ni endpoint inventé. LicenseStore centralise cache, état, écritures et synthèses.
Les lectures tardives ne remplacent pas les écritures plus récentes du store.

L’adaptateur initialise une seule fois ses exemples à partir des instantanés existants
d’OrganizationRepository et des identifiants de CatalogRepository ; aucun second jeu
d’organisations ou de modules n’est inventé. Initialement : 48 licences fictives,
42 actives dont 5 à échéance, 3 expirées et 3 brouillons ; base seule, plusieurs
compléments et ensemble des dix modules pour ONG Solidarité Sahel. Les dates de ces exemples
sont relatives à la date UTC lors de leur première lecture, puis restent stables
pendant la session : elles ne sont pas repoussées à chaque actualisation.

Les anciennes propriétés license/modules des fixtures d’organisation ne servent
qu’à cette migration et à l’instantané initial en attente de chargement. Après lecture,
OrganizationStore projette état et modules depuis LicenseStore/CatalogStore, y compris
sur les retours d’écriture. Les pages qui affichent ces états attendent cette source
et présentent une erreur en cas d’échec. Le statut administratif, le provisionnement,
l’invitation et les données métier restent inchangés.

Le dashboard compte les licences et échéances depuis LicenseStore ; les filtres et
fiches Organisations suivent immédiatement créations, suspensions et modifications.
Les noms et versions des modules restent ceux du catalogue central. Les libellés
partagés de statut proviennent du modèle Licence, sans copie divergente.

Aucune persistance navigateur : les créations/opérations sont conservées pendant
la navigation et l’actualisation interne, puis réinitialisées au rechargement.
La version de production reste une démonstration et non un service SaaS sécurisé.

## Modèle et hypothèses explicites

Une seule licence par organisation pour cette tranche. L’association est immuable.
Lorsqu’une organisation possède déjà une licence, consulter/modifier/renouveler ce
dossier plutôt qu’en créer un autre. Une organisation nouvellement enregistrée
reste sans licence jusqu’à création explicite. Les 48 exemples initiaux ont déjà
un dossier ; pour une nouvelle licence, créer une organisation ou modifier l’un des
3 brouillons existants depuis sa fiche.

License : identifiant généré, organizationId, startDate/endDate civiles, moduleIds,
conditions, état stocké, révision, dates de création/modification, indicateur d’exemple
historique et historique avec snapshots avant/après. Les champs autorisés sont copiés
explicitement ; le formulaire ne peut pas écraser l’état, l’identifiant, l’historique
ou une association existante. Les révisions préviennent les modifications sur une
version de fiche devenue obsolète ; elles ne remplacent pas une concurrence serveur.

Dates valides YYYY-MM-DD, années 1900 à 9999, début ≤ fin ; période d’un jour autorisée.
Fin inclusive en UTC, durée = écart civil + 1 jour. Pas de durée, tarif ou grâce imposés.
Les brouillons peuvent préparer une période passée ; une période terminée ne peut être
émise. Notes facultatives, 3 000 caractères maximum. Motifs d’opérations : 1 à 500
caractères non vides. Les choix UTC, inclusivité, plage de dates et alerte à 30 jours
sont des hypothèses de simulation à confirmer avec le backend.

LicenseClock est injectable/testable, actualisé lors des lectures/écritures et au
moins chaque minute. Il utilise la date client UTC ; la production devra convenir
de la référence temporelle serveur. Aucun événement d’expiration artificiel n’est
ajouté à l’historique : l’état effectif est dérivé de la date.

| État stocké | État affiché | Règle provisoire |
|---|---|---|
| draft | Brouillon | Pas de droit ouvert, indépendamment de la période |
| issued | À venir | Date courante avant début |
| issued | Active | Période courante et plus de 30 jours avant la fin |
| issued | À échéance | Période courante, de 0 à 30 jours avant la fin incluse |
| suspended | Suspendue | Période pas encore expirée |
| issued ou suspended | Expirée | Date courante après fin incluse |

## Modules, dépendances et éligibilité

Socle commercial initial : les quatre modules systemDefined de catégorie base du
catalogue (M01/M02/M03/M05). Ils sont inclus sans possibilité de retrait dans le
formulaire. Une nouvelle capacité de catégorie base ajoutée au catalogue n’étend
pas implicitement cette offre commerciale initiale : son inclusion reste à décider.

Tout brouillon requiert références existantes, socle complet, sélection sans doublons,
prérequis obligatoires directs/indirects sélectionnés, versions minimales satisfaites,
graphe sans cycle et noyau autonome. Une action explicite permet d’ajouter les
prérequis manquants. Les échanges facultatifs ne sont jamais ajoutés implicitement.

Un brouillon structurellement cohérent peut préparer des modules encore non disponibles.
L’émission, la prolongation et la réactivation utilisent ModuleCommercialPolicy.
En demo, la disponibilité et la publication simulées des dix modules initiaux
permettent ces opérations sans prétendre que le code métier existe. Les dépendances
proposées ne nécessitent pas une attestation backend pour ce parcours de conception ;
leurs règles structurelles restent entièrement vérifiées.

En api, les indicateurs simulés sont ignorés, les états réels et confirmations sont
requis, et les adaptateurs mémoire sont refusés. Les règles pures sont strictes api
par défaut. Aucun composant ne contient sa propre exception de démonstration.
Les dix modules restent techniquement declared/unavailable et non publiés réellement.

## Transitions locales

- Création → draft. Édition du brouillon autorisée ; édition d’une licence émise
  ou suspendue avec motif et éligibilité commerciale, association et état conservés.
- Émission : draft → issued, période non terminée et éligibilité satisfaite ; début
  futur possible, donc état affiché À venir. Aucune activation d’organisation.
- Suspension : issued non expiré → suspended, motif requis, sans suppression de données.
- Réactivation : suspended non expiré → issued, motif et éligibilité requis ; une
  licence expirée doit d’abord bénéficier d’une prolongation valide.
- Renouvellement de cette tranche = prolongation de la même licence : nouvelle fin
  valide, strictement ultérieure à l’ancienne et non passée ; début/modules conservés.
  Une licence suspendue reste suspendue. Les périodes successives/avenants distincts,
  tarification et changements de périmètre seront définis avec le backend.
- Expiration : calculée à la date, sans écriture ni changement administratif du tenant.

Toutes les opérations refusent un conflit de révision. Un échec conserve la saisie,
le motif et le dernier état cohérent, sans annonce de succès. L’historique n’est pas
un audit serveur sécurisé ; les données métier et leurs historiques ne sont jamais supprimés.

## Raccordement futur et décisions ouvertes

Remplacer le provider mémoire par l’adaptateur HTTP après accord OpenAPI. Harmoniser
modèles, états, dates/timezone, identifiants, unicité par organisation, pagination,
filtrage, erreurs et concurrence ETag/version ; période de grâce et gestion des fins ;
avenants, périodes/renouvellements et modifications de modules ; conditions de licence,
attestations du catalogue et autorisations d’opérations ; consultation/export après
expiration ou suspension ; relation licence/provisionnement/invitation/activation.
Aucun prix ni condition contractuelle définitive n’est décidé par cette tranche.

## Recette utilisateur et validation technique

Les suites couvrent dates/bissextiles/fin inclusive, expiration/alertes, socle,
prérequis transitifs/cycles/versions, éligibilité, unicité/association, révisions,
conservation des états, confirmations et erreurs, propagation au dashboard et aux
organisations, ainsi que lecture tardive et conservation d’historique.
Résultats finaux dans SESSION_HANDOFF.md et PROJECT_ROADMAP.md.

L’utilisateur conserve la main sur son navigateur. Aucune inspection ou manipulation
n’est effectuée par l’agent. La compilation et les tests jsdom ne valident pas le rendu
visuel réel. Les précédentes tentatives de serveur avaient été refusées avec EPERM ;
aucun serveur n’est annoncé actif et aucun déploiement n’est effectué.

Recette : consulter les licences et échéances ; créer une organisation, préparer
sa licence avec les quatre modules inclus et les compléments souhaités, l’émettre
avec motif sur une période courante et constater Active ; consulter la fiche de
l’organisation, qui reste En préparation tant que son ouverture n’est pas réalisée ;
modifier les modules/dates d’une licence émise avec motif, suspendre, prolonger puis
réactiver, consulter les snapshots et les chiffres du dashboard. Vérifier les erreurs
de dates et prérequis. Réinitialisation des données au rechargement.

Les libellés répétitifs Démo, données fictives et notes techniques ont été retirés de
l’interface à la demande utilisateur. Cela ne change pas la source locale ; les limites
restent documentées. La recette visuelle reste à l’utilisateur, sans intervention navigateur.

## Cycle de vie de l’organisation — mise à jour 06

Le renouvellement et l’édition de périmètre sont réutilisés depuis la section Cycle de
vie. Aucun renouvellement ne réactive administrativement un tenant ; une suspension
administrative ne suspend pas la licence. Une organisation archivée bloque les écritures
commerciales jusqu’à restauration, règle appliquée dans l’adaptateur et les écrans.
L’historique de licence reste consultable et est réuni à l’affichage avec celui du dossier,
sans duplication de registres. Voir ORGANIZATION_LIFECYCLE.md pour les règles provisoires.
