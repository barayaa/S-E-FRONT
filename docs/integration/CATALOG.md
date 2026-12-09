# Catalogue central des modules — démonstration locale

Implémenté le 1er décembre 2026. Référence : dossier de conception v1.1, pages 3–8,
notamment « Catalogue et évolution des modules ». Les modèles et règles ci-dessous
sont provisoires, à harmoniser avec Spring Boot.

## Périmètre livré

- `/platform-admin/catalogue` : grille distincte des Organisations, deux groupes
  base/complémentaire, icônes, capacités, versions, états et prérequis proposés.
- Recherche sans accents par code, nom, description et fonctionnalités ; filtres
  catégorie, développement, publication et disponibilité technique.
- `/nouveau` : déclaration via Reactive Forms typés ; `/:id/modifier` : modification
  des informations, prérequis et échanges facultatifs ; `/:id` : fiche détaillée.
- Fiche : vue d’ensemble, version/disponibilité, dépendances, permissions, historique.
  Visualisation des liens directs, chemins indirects, dépendants et échanges facultatifs
  dans les deux sens. Les relations croisées sont dérivées, pas recopiées dans les fixtures.
- Chargement, erreur avec reprise, catalogue vide, aucun résultat et module introuvable.
- Historique local des déclarations/modifications, sans faux développement, test ou publication.

Les dix modules initiaux sont nommés et classés comme demandé : M01/M02/M03/M05 en
base ; M04/M06/M07/M08/M09/M10 en complémentaire. Le socle technique commun est exclu.
Les dix modules sont désormais disponibles/publiés commercialement dans la simulation,
via demoCommercial, sans modifier development/availability/publication réels.
Voir [Politique de simulation](SIMULATION_POLICY.md).
Toutes les fonctionnalités décrites sont prévues, aucune interface métier M01–M10
n’est livrée. Les dix versions déclarées initiales sont 0.1.0, pas des versions livrées.
Aucune permission n’est inventée ; la section présente un état vide explicite.

## Source unique et intégration

`features/platform-admin/catalog/catalog.data.ts` contient le seul référentiel initial.
`CatalogRepository` expose list/create/update via Observable ; `CATALOG_REPOSITORY`
fournit l’adaptateur mémoire `InMemoryCatalogRepository`. `CatalogStore` centralise
les données, les états de lecture, les projections et la fusion des écritures plus
récentes qu’une lecture en cours. Aucun service universel, API ou serveur métier ajouté.
Un adaptateur HTTP pourra remplacer le provider après validation des DTO et endpoints.

Le dashboard utilise CatalogStore : initialement 10 référencés, 4 de base,
6 complémentaires, 10 publiés commercialement en simulation et 0 disponibles/validés techniquement. Le compteur augmente à la
création, sans modifier la publication. L’ancien objet statique « 10 publiés » est retiré.
Les noms de modules dans la fiche Organisation viennent du même store ; MODULE_NAMES
n’existe plus. Les attributions historiques des fixtures Organisations sont conservées
mais explicitement fictives, sans disponibilité technique attestée. La colonne de liste
est désormais « Modules attribués », pas une affirmation de modules métier activés.
Aucune nouvelle attribution ni modification de licence ou d’organisation n’est exécutée.

Les données restent en mémoire pendant la navigation et les actualisations internes.
Un rechargement réinitialise créations, modifications et relations. Aucun stockage
navigateur, appel HTTP métier, chargement de code distant ou nouvelle dépendance.
Le build de production reste une démonstration, sans sécurité serveur réelle.

## Champs et stabilité des références

Identifiant opaque local MOD-001 à MOD-010, puis MOD-011 et suivants, distinct du code.
Les références internes du graphe utilisent les identifiants. Les codes des attributions
organisationnelles existantes sont résolus vers ce même référentiel.

Le code est normalisé en majuscules, unique sans sensibilité à la casse ; format
proposé : 2 à 20 caractères, lettre initiale puis lettres, chiffres, tirets ou
soulignements. Par choix conservateur, tout code enregistré est immuable, même si
aucun lien entrant n’existe encore. Une politique de renommage/migration devra être
validée avec le backend. La classification des dix modules initiaux est verrouillée ;
les nouveaux modules peuvent choisir leur catégorie, sous réserve du graphe valide.

Nom obligatoire, 120 caractères maximum ; description et objectifs obligatoires,
2 000 caractères chacun ; 1 à 20 fonctionnalités, 200 caractères par fonctionnalité ;
icône du jeu existant ; version déclarée obligatoire au format x.y.z. Chaque segment
est un entier de 0 à 999999 sans zéro initial superflu ; pas de préversion ni de plage.
Une version minimale facultative utilise le même format. Comparaisons numériques,
jamais lexicographiques. Ce contrôle ne prouve aucune compatibilité d’exécution.

L’adaptateur copie explicitement les métadonnées autorisées. Des propriétés
supplémentaires ne peuvent écraser identifiant, dates de création, historique,
classification initiale, permissions ou états de développement/disponibilité/publication.
Tout prérequis ou échange enregistré par cet éditeur est marqué `proposed` ; aucune
validation définitive ne peut être déclarée par le formulaire.

## Graphe et échanges

Aucune dépendance technique n’est présumée validée dans les dix fixtures. Les listes
de prérequis sont vides et l’interface précise que cela ne prouve pas l’indépendance
technique. Le concepteur peut ensuite configurer des propositions. Les quelques liens
initiaux sont uniquement des échanges facultatifs proposés : M04 alimente M03 ; M06
peut exploiter M03 et M08 ; M07 peut exploiter M02. Ce n’est pas une matrice définitive.

Contrôles locaux exécutés avant toute écriture et affichés dans l’éditeur :

- Absence d’auto-dépendance, de référence inexistante et de prérequis en double.
- Absence de cycle obligatoire, direct ou indirect ; chemin du cycle dans l’erreur.
- Version minimale renseignée valide et non supérieure à la version déclarée du
  module requis. Une modification de version recontrôle aussi les liens entrants.
- Aucun module de base ne peut nécessiter un complément, directement ou indirectement,
  afin de préserver le noyau autonome. Le regroupement commercial n’ajoute aucun lien.
- Interactions : autre module existant, sens valide, description obligatoire de
  500 caractères maximum, pas de doublon du couple module/sens.

Les cycles d’échanges facultatifs sont autorisés : ils ne participent pas au graphe
obligatoire. Un prérequis de conception peut viser un module non disponible ; il reste
une proposition, jamais une preuve d’éligibilité commerciale ou technique. Le graphe
complet est recontrôlé en édition : une version ou catégorie modifiée ne doit pas
invalider les modules qui la référencent. Une erreur laisse le référentiel inchangé.
Tous les contrôles définitifs et l’intégrité transactionnelle relèveront de Spring Boot.

## Trois dimensions et cycle de vie

| Dimension | Valeurs provisoires | État initial |
|---|---|---|
| Développement | declared, developed, tested | declared |
| Disponibilité technique | unavailable, available, validated | unavailable |
| Publication commerciale | unpublished, published, withdrawn | unpublished |

Le parcours cible « Déclaré → Développé → Testé → Publié » est représenté visuellement.
Les états sont en lecture seule dans cette tranche. Aucune commande ne permet de
marquer artificiellement un module techniquement développé, testé, disponible ou publié
réellement. La disponibilité commerciale de démonstration provient du référentiel initial. La publication réelle
reste désactivée et ses conditions sont explicites. L’historique ne fabrique aucun
événement de transition ou de publication.

La fonction de préparation `publicationBlockers` examine développement testé,
disponibilité validée, prérequis confirmés et disponibles/publiés, et graphe cohérent.
Ces conditions concernent la future publication réelle, pas l’éligibilité de
démonstration centralisée dans ModuleCommercialPolicy. Le cas de nouvelles versions d’un module déjà publié et la politique de
retrait ne sont pas implémentés. Licences, attributions, permission effective,
provisionnement, interfaces métier et authentification réelle restent hors périmètre.

## Validation et recette

Build de production réussi ; 51 tests Angular réussis dans 10 fichiers, incluant
les tests existants et les nouveaux tests de règles, store, parcours routé, états,
erreurs et cohérence du dashboard. Les contrôles structurels sont lancés en fin de tâche.
Avertissements CSS et bundle conservés, limites bloquantes non dépassées.

L’utilisateur assure lui-même la recette dans son navigateur : ne pas le piloter ni
l’inspecter. La tentative de serveur local par l’exécuteur a échoué avec EPERM sur
127.0.0.1:4200 ; aucun serveur actif ni rendu visuel réel n’est revendiqué.

Recette suggérée : ouvrir le menu Catalogue, rechercher « collecte », filtrer les
4 modules de base, consulter M04 et M03 pour les échanges ; déclarer M11, ajouter
un prérequis vers M03, consulter la flèche puis modifier la description ; vérifier
11 référencés et 10 publiés commercialement au dashboard. Tester un code dupliqué et un cycle entre
compléments. Vérifier formulaires, focus et grille sur mobile. Recharger pour restaurer
les dix déclarations initiales.

## Ajustement des interfaces

Navigation et écrans épurés à la demande utilisateur : pas de bandeaux ou badges de
prototype, ni d’estampille v0.1 du produit. Publication commerciale et état technique
restent des informations distinctes. Les versions métier restent dans leur section
et formulaire dédiés. Tous les contrôles demeurent dans les services/règles ; aucune
exception de disponibilité n’est répartie dans les composants. Voir SIMULATION_POLICY.md.
