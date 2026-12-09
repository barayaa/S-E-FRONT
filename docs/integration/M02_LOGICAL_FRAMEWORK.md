# M02 — Cadre logique et théorie du changement

## Périmètre livré

Tranche frontend locale du 2 décembre 2026, autorisée après la simplification du
formulaire M01. En attente de recette. Aucun backend, bibliothèque ou dépendance ajouté.
Le menu Cadre logique et les liens depuis M01 ouvrent `/tenant-workspace/modules/M02`.

- Choix du projet dans le contexte partagé, sans duplication du portefeuille M01.
- Création d’un cadre propre au projet, objectif global et objectifs spécifiques.
- Chaîne hiérarchique : impacts, effets, résultats, produits et activités.
- Ajout/modification, changement de parent et suppression contrôlée d’un élément.
- Description, hypothèses, risques/facteurs externes et sources de vérification.
- Vue de la théorie du changement par niveaux, avec rattachements explicites et
  contributions supplémentaires justifiées entre branches.
- Versions, brouillon/revue/approbation, retour pour modification, révision justifiée
  d’une version approuvée, historique nominatif horodaté et export CSV de la version.

Les indicateurs proviennent maintenant du registre M03. Les rattachements sont réels
au niveau de cette simulation, sans données artificielles : source unique
ResultIndicatorLinks au scope tenant, choix d’un élément depuis M03 et références
code/nom affichées depuis M02. Les associations sont figées sous revue/approuvées et
recopiées lors d’une révision. Un élément lié ne peut être supprimé. M05 reste à venir.
Voir M03_INDICATORS.md pour les règles et limites. La validation métier complète et
l’intégration backend ne sont pas revendiquées.

## Architecture et données

Dossier `features/tenant-workspace/logical-framework` : modèles et validation du graphe,
port `LOGICAL_FRAMEWORK_REPOSITORY`, adaptateur mémoire, store et composant workspace.
`ResultTreeComponent` présente la hiérarchie ; `TheoryBoardComponent` présente les niveaux
de contribution. Ce sont des composants de la fonctionnalité, pas des bibliothèques.
Pages et store M02 chargés à la demande ; adaptateur fourni au scope commun des routes
tenant pour partager sa source avec M03. Gardes de lecture et de saisie conservés.

Les versions sont centralisées dans l’adaptateur mémoire, par tenant et projet, sans
copie dans les composants. Il refuse le mode API, capture et vérifie le contexte actif,
la licence, la permission et la révision attendue avant chaque écriture. Les lectures
retournent des copies ; une mutation garde son périmètre projet. Les dates d’événements
sont ISO, affichées avec les préférences tenant. Aucune persistance au rechargement.
Pas de faux serveur ni de génération automatique de données métier.

Le contexte projet est partagé dans core via une projection minimale id/code/nom/archive.
Le port M01 fournit ce répertoire distinctement de ses dossiers complets : un acteur
ayant accès à M02 peut choisir un projet sans obtenir le budget, l’équipe ou l’historique
M01. Les personnes autorisées à administrer les utilisateurs ont aussi les noms nécessaires
aux affectations. La projection des usages de références reste disponible pour leur
administration, même sans lecture M01. Aucun droit M01 n’est implicitement accordé.
Les restrictions utilisateur par projet restent à harmoniser avec Spring Boot.

L’objectif M01 est proposé à la première création lorsque l’acteur peut lire le dossier
M01 ; sinon il est renseigné dans M02. Il s’agit d’une copie initiale : les changements
ultérieurs du projet ne réécrivent pas les objectifs ou les versions approuvées du cadre.

Le store filtre/efface ses projections sur changement de tenant/projet/identité/droit.
Le composant réinitialise sa sélection et ses formulaires au changement de version ou
de contexte. Les saisies sont protégées à la navigation, au changement d’onglet, de
version, d’élément et de projet (y compris depuis le header). Annuler un changement
rétablit la sélection visuelle du projet. Les commentaires de revue ne sont pas perdus
lors de l’enregistrement d’un élément de la même version.

## Règles provisoires du cadre

### Hiérarchie et contributions

Un impact est racine. Les enfants se rattachent à un niveau supérieur : Impact → Effet
→ Résultat → Produit → Activité. Des niveaux intermédiaires peuvent être omis ; ils
ne sont pas tous obligatoires. Le parent est configurable. Une modification du niveau
est refusée si elle invalide les enfants ou les relations du cadre. Les liens et les
parents ne peuvent référencer qu’un élément existant de cette version.

Sens causal : enfant → parent. Les contributions supplémentaires suivent le même sens
(contributeur → changement attendu) avec justification. Les liens vers soi-même,
références absentes, doublons et cycles sont refusés. Le contrôle des cycles tient
compte à la fois des relations parent-enfant et des liens supplémentaires. La vue
par niveaux ne prétend pas que tous les éléments d’une colonne sont reliés à tous
ceux de la colonne suivante ; chaque carte indique son parent et les contributions
supplémentaires sont nommées séparément.

La suppression d’un élément du brouillon est refusée tant qu’il possède des enfants,
des liens ou des indicateurs associés ; retirer les rattachements d’abord. Elle demande
confirmation et laisse une trace dans l’historique. Pas de suppression d’une version
approuvée. Limites de saisie provisoires : 500 éléments, 1 000 contributions, intitulé
240 caractères, chaque texte associé 3 000 caractères, justification 1 000 caractères.

### Versionnement et revue

Un seul cadre par projet, composé de versions successives :

| Opération | État initial | État obtenu | Permission M02 |
|---|---|---|---|
| Créer le cadre | Aucun | Brouillon, version 1 | create |
| Modifier les objectifs/un élément existant | Brouillon | Brouillon | update |
| Ajouter un élément | Brouillon | Brouillon | create |
| Configurer les contributions | Brouillon | Brouillon | update |
| Soumettre | Brouillon | En validation | update |
| Approuver | En validation | Approuvé | validate |
| Demander des modifications | En validation | Brouillon | validate |
| Ouvrir une révision | Dernière version approuvée | Nouveau brouillon | create |
| Exporter | Tout état consultable | Inchangé | export |

Lecture M02 obligatoire pour toutes ces opérations. Sous revue, le contenu n’est pas
modifiable. Une version approuvée est immuable ; la révision copie son contenu dans
un nouveau brouillon numéroté, avec lien vers la source et motif. Une seule version
non approuvée peut exister à la fois. Les révisions locales anti-écrasement sont
distinctes des numéros de versions métier.

Soumission/approbation : objectif global non vide, au moins un impact et graphe valide.
Commentaire de décision ou motif de révision requis, 5–1 000 caractères. Il s’agit d’un
minimum provisoire, pas d’une grille définitive de qualité d’un cadre logique. Les
objectifs spécifiques sont facultatifs (30 maximum, un par ligne, 500 caractères chacun).
L’habilitation validate autorise actuellement l’approbation de son propre travail :
une éventuelle séparation auteur/validateur ou revue à plusieurs niveaux est à valider.
Aucune notification ou approbation serveur n’est simulée comme transmise.

### Export

Export CSV UTF-8 avec BOM et séparateur point-virgule : projet, version, état, objectifs,
éléments, parents, descriptions, hypothèses, risques, sources et contributions. Il porte
sur la version enregistrée sélectionnée, sans inclure les saisies non enregistrées.
Les cellules sont échappées et les préfixes de formules neutralisés. Le téléchargement
est local et soumis à M02.export ; aucun export PDF/Excel natif n’est revendiqué.

## Points de coordination backend

DTO et routes, versions/ETag/révisions, transactions et unicité cadre/projet, périmètres
projet, états/revue et séparation des responsabilités, modèle exact de la chaîne (y
compris la distinction résultat/effet/produit), liens causaux, complétude exigée pour
approbation, limites de saisie, association aux indicateurs M03 et activités M05,
audit général du tenant, conservation/consultation d’un projet archivé et exports.
L’accès par projet archivé n’est pas encore proposé dans le sélecteur, les données
sont conservées. Le journal M02 reste propre à chaque version, sans agrégation au
journal général. Aucune sécurité ou validation serveur réelle n’est revendiquée.

## Vérifications

Compilation Angular de production réussie (955,45 kB initiaux) et contrôle structurel
réussi après les derniers ajustements. Avertissements antérieurs de bundle/styles
conservés, aucun nouveau dépassement de style M01/M02 ; budgets inchangés.
Tests unitaires/fonctionnels et recette navigateur différés sur instruction utilisateur ;
aucune validation visuelle ni métier revendiquée.

Recette à prévoir : créer un projet via le formulaire allégé, choisir ce projet dans
M02, créer le cadre, ajouter un impact puis ses descendants, renseigner les hypothèses,
reparenter, ajouter un lien entre branches, refuser un cycle/doublon/référence absente,
soumettre/retourner/approuver, ouvrir une révision et vérifier l’immutabilité de la
version source, exporter le CSV. Contrôler les droits, les saisies lors des changements
de contexte et l’absence de données d’un autre tenant/projet.
