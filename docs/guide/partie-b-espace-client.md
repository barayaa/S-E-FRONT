# Partie B. L'espace client « Mon organisation »

Cette partie explique, menu par menu, comment une organisation utilise son espace BINOV pour piloter ses projets : de la création du projet jusqu'au suivi des résultats.

## À lire d'abord : une application de démonstration

L'application fonctionne aujourd'hui avec des données en mémoire (simulation). Concrètement :

- Aucune information n'est envoyée à un serveur ni enregistrée de façon durable. Quand vous rechargez la page ou fermez le navigateur, les saisies sont perdues.
- Les connexions, les droits et les invitations sont simulés. Créer un utilisateur n'envoie aucun courriel et ne crée pas de compte réellement utilisable.
- Les contrôles décrits dans ce guide (budgets, périodes, validations) sont réellement appliqués par l'écran, mais ils ne remplacent pas les contrôles d'un futur serveur.
- Pour faciliter la démonstration, l'espace peut charger automatiquement, une seule fois, un projet d'exemple complet lorsque le portefeuille est vide. Ce projet correspond au scénario de ce guide. Les prénoms de l'équipe y sont repris avec des adresses fictives.

### Le scénario utilisé dans tout le guide

Tous les exemples utilisent la même organisation fictive.

- **Organisation** : Association Jigiya Développement, ONG malienne basée à Kayes.
- **Équipe** :
  - Mariam Diallo, directrice et administratrice de l'espace ;
  - Aminata Traoré, Coordinatrice terrain ;
  - Ibrahima Sow, Responsable suivi-évaluation ;
  - Fatoumata Keïta, Responsable administrative et financière.
- **Projet** : « Sécurité alimentaire des ménages agricoles de Kayes », code SAN-KYS, 24 mois (du 1er mars 2026 au 28 février 2028), budget de 480 000 000 XOF, cible de 1 200 ménages.
- **Bailleurs** : Fonds de développement rural et Fondation Sahel Durable.
- **Structure budgétaire** :
  - axe A1 Productions agricoles résilientes (250 000 000 XOF) ;
  - axe A2 Gestion de l'eau et gouvernance (200 000 000 XOF) ;
  - composantes C1.1 Formation et accompagnement (150 000 000), C1.2 Intrants et équipements (100 000 000), C2.1 Ouvrages hydrauliques (190 000 000) ;
  - sous-composantes S1.1.1 Champs-écoles (110 000 000), S1.1.2 Recensement et ciblage (25 000 000), S1.2.1 Semences et intrants (80 000 000), S2.1.1 Micro-barrages (170 000 000).
- **Indicateurs** : agriculteurs formés (cible 1 200), ménages appliquant au moins trois techniques (22 % vers 60 %), rendement du mil (650 vers 900 kg/ha), femmes dans les comités de gestion (18 % vers 40 %).

Les montants sont en francs CFA (XOF).

---

## Comprendre la logique générale

BINOV suit une chaîne de travail simple. Chaque étape alimente la suivante.

1. **Le projet** (menu « Projets et programmes »). On décrit l'intervention : nom, objectif, période, budget, équipe, partenaires et bailleurs. C'est la fiche d'identité.
2. **La structure** du projet. On découpe le budget en axes, composantes et sous-composantes. Cela répond à la question « où va l'argent ? ». Un axe est un grand domaine (A1). Une composante est un grand bloc à financer (C1.1). Une sous-composante en détaille les lignes (S1.1.1).
3. **Le cadre logique** (menu « Cadre logique et théorie du changement »). On explique ce que le projet veut changer, du plus lointain au plus concret : Impact, Effet, Résultat, Produit, Activité. Cela répond à la question « pourquoi fait-on cela ? ».
4. **Les indicateurs** (menu « Gestion des indicateurs »). Pour chaque changement attendu, on choisit une mesure, un point de départ (baseline) et une cible. Cela répond à la question « comment saurons-nous que cela marche ? ».
5. **Les activités** (menu « Suivi de l'exécution »). On planifie le travail concret, avec un responsable, des dates et un budget rattaché à un élément de la structure. Cela répond à la question « qui fait quoi, quand, avec quel argent ? ».
6. **Le suivi**. L'équipe déclare l'avancement et les dépenses des activités, saisit les mesures des indicateurs, puis un responsable valide. Le tableau de bord, la synthèse et les rapports reprennent ces données.

Trois mesures distinctes ne sont jamais additionnées ni moyennées par BINOV : l'atteinte des indicateurs, l'avancement des activités et la consommation du budget. Les montants de devises différentes ne sont jamais additionnés non plus.

### Les menus de l'espace

La barre latérale est organisée en groupes. Un menu n'apparaît que si votre organisation l'a souscrit et si vous avez le droit de le consulter.

- **Mon espace** : « Vue d'ensemble » (le tableau de bord) et « Synthèse du projet ».
- **Pilotage des projets** : « Projets et programmes », « Cadre logique et théorie du changement », « Gestion des indicateurs », « Suivi de l'exécution ».
- **Outils complémentaires** (selon la licence) : « Collecte avancée des données », « Analyse et tableaux de bord avancés », « Évaluation des projets », « Gestion des bénéficiaires », « Gestion des risques et incidents », « Gestion documentaire avancée ».
- **Organisation** : « Utilisateurs », « Rôles et permissions », « Structure et référentiels », « Paramètres », « Journal d'audit ».

En haut de l'écran, vous trouvez le fil d'Ariane, le **sélecteur de projet** (« Tous les projets » ou un projet précis), la cloche des notifications, et votre nom. Le menu de votre nom donne accès à « Mon profil », aux « Paramètres de l'organisation » et à « Se déconnecter ». Le sélecteur de projet est partagé : le projet choisi est celui sur lequel travaillent les menus Cadre logique, Indicateurs, Suivi de l'exécution et les outils complémentaires.

### Les droits en bref

Chaque module possède six droits : Consulter, Créer, Modifier, Valider, Exporter, Administrer. Le droit de consulter est indispensable pour tous les autres. Les rôles prédéfinis sont « Administrateur de l'organisation » (tous les droits) et « Consultation » (lecture seule). Une page dont vous n'avez pas le droit s'affiche comme « Accès refusé ».

### Réflexes communs à tous les écrans

- Si vous quittez un formulaire modifié sans enregistrer, l'application demande confirmation.
- Quand quelqu'un d'autre a modifié une fiche pendant que vous la teniez ouverte, l'enregistrement est refusé et un message vous invite à rouvrir la fiche.
- Les motifs et commentaires obligatoires ont presque toujours un minimum de 5 caractères.
- Les listes offrent recherche, filtres et pagination. Quand rien ne correspond, un message vous propose d'effacer les filtres.

---

## Vue d'ensemble (Tableau de bord)

**À quoi sert ce menu**

C'est la page d'accueil de l'espace. Elle donne en un coup d'œil l'état du portefeuille de projets et du projet suivi. Elle sert à repérer rapidement ce qui demande une décision : activités en retard, budget consommé, indicateurs sans données.

**Qui l'utilise**

Tous les membres de l'organisation. Les blocs qui dépendent d'un module (activités, indicateurs) n'apparaissent que si vous avez le droit de consulter ce module.

**Ce que vous y trouvez**

- Un bouton « Actualiser ».
- Les chiffres clés : « Projets en cours », « Activités en retard », « Indicateurs avec données validées », « Budget des projets ».
- Le bloc « Portefeuille » : répartition des projets par état et barre « Avancement dans le temps » (période écoulée, pas avancement physique). Lien « Gérer les projets ».
- Le choix du projet affiché (« Suivi du projet ») et le lien « Synthèse complète ».
- Les blocs « Activités », « Consommation du budget », « Points d'attention », « Échéances des 60 prochains jours », « Budget par axe et composante » et « Indicateurs ».

**Pas à pas**

1. Ouvrez « Vue d'ensemble ».
2. Si le portefeuille est vide, cliquez sur « Créer un projet ».
3. Choisissez le projet à afficher dans la liste « Projet affiché ».
4. Parcourez les blocs. Cliquez sur un point d'attention pour aller directement à l'écran concerné.
5. Cliquez sur « Actualiser » après un changement important.

**Exemple concret**

Mariam Diallo ouvre le tableau de bord de l'Association Jigiya Développement. Elle voit « Projets en cours 1 / 1 ». Dans « Consommation du budget », il est écrit que les dépenses déclarées représentent un pourcentage des budgets d'activités en XOF. Le bloc « Points d'attention » signale l'activité « Construction des micro-barrages » bloquée en attente des autorisations. Elle clique sur le point d'attention et arrive sur la fiche de l'activité.

**Règles et points d'attention**

- Les dépenses affichées sont déclarées par l'équipe, pas validées par la comptabilité.
- Les montants sont regroupés par devise, sans conversion.
- Aucun avancement global n'est calculé : seules les valeurs de chaque activité et le nombre d'activités terminées ou en retard sont présentés.
- Si vous n'avez pas sélectionné de projet, les blocs de suivi n'apparaissent pas.

---

## Synthèse du projet

**À quoi sert ce menu**

Il rassemble sur une seule page l'identité du projet, son cadre logique, l'exécution des activités et les indicateurs. Il sert à préparer une réunion ou à répondre à une question d'un bailleur sans ouvrir plusieurs menus.

**Qui l'utilise**

Tous les membres. Chaque bloc respecte vos droits : le bloc cadre logique demande le droit de consulter le module Cadre logique, le bloc exécution celui du Suivi de l'exécution, le bloc indicateurs celui des Indicateurs. Le bouton « Fiche du projet » demande le droit de consulter les projets.

**Ce que vous y trouvez**

- Les boutons « Fiche du projet » et « Actualiser », et le choix du projet.
- L'identité : code, nom, objectif, statut, budget global, période et durée écoulée.
- Le bloc « Cadre logique » (version et nombre d'éléments par niveau).
- Le bloc « Exécution » : activités, terminées, en retard, bloquées, validées, consommation du budget par devise, prochains jalons et livrables, budget par axe et composante.
- Le bloc « Indicateurs » : référence, réalisé validé, cible et atteinte de la cible.

**Pas à pas**

1. Ouvrez « Synthèse du projet ».
2. Choisissez le projet.
3. Lisez les blocs. Utilisez « Ouvrir » pour aller au module détaillé.
4. Cliquez sur « Actualiser » si vous venez de saisir des données.

**Exemple concret**

Ibrahima Sow prépare un point avec le Fonds de développement rural. Dans la synthèse de SAN-KYS, il lit l'indicateur « Ménages appliquant au moins trois techniques » : référence 22 %, réalisé validé 36,5 %, cible 60 %, atteinte de la cible 38 %. Il lit aussi que l'activité de construction des micro-barrages est bloquée.

**Règles et points d'attention**

- Seules les mesures validées comptent dans le « réalisé ».
- Si un indicateur n'a ni référence ni cible différentes, l'atteinte indique « Non calculable ». S'il n'a pas de mesure validée, elle indique « Aucune mesure validée ».
- La synthèse n'invente aucun chiffre : un module sans donnée affiche un message vide.

---

## Projets et programmes

**À quoi sert ce menu**

C'est le registre de toutes les interventions de l'organisation. On y crée un projet (ou un programme qui en regroupe plusieurs), on décrit son budget, son équipe et ses échéances, et on découpe son budget en axes, composantes et sous-composantes. Tous les autres menus s'appuient sur cette fiche.

**Qui l'utilise**

- Consulter : droit « Consulter » du module.
- Créer un dossier : droit « Créer ».
- Modifier un dossier : droit « Modifier ».
- Changer l'état d'un dossier (cycle de vie) : droit « Administrer ».

**Ce que vous y trouvez**

*La liste.* Deux onglets, « Projets » et « Programmes », avec leur nombre. Une recherche (code, intitulé, objectif, sans tenir compte des accents), un filtre « Tous les états », un filtre « Tous les programmes » (pour les projets), des cartes de dossier avec pagination (12 par page) et les boutons « Nouveau projet » ou « Nouveau programme ».

*La fiche d'un dossier.* Les onglets « Vue d'ensemble », « Structure et budget » (projets seulement), « Échéances », « Équipe et partenaires » et « Historique ». Les boutons « Modifier » et « Travailler sur ce projet ». Dans la colonne de droite, le bloc « Cycle de vie » avec « Prochain état », « Motif » et « Appliquer ».

*Un programme* présente ses projets rattachés et leurs budgets regroupés par devise. Son propre budget reste distinct.

### L'assistant de création en 6 étapes

Un projet se crée avec un assistant : « Informations générales », « Périmètre », « Ressources et équipe », « Structure et budget », « Échéances », « Récapitulatif ». Un programme n'a pas l'étape « Structure et budget » (5 étapes). Les champs marqués d'un astérisque sont obligatoires. Vous pouvez revenir en arrière sans perdre vos saisies. Rien n'est créé tant que vous n'avez pas cliqué sur « Créer le projet » à la dernière étape.

1. **Informations générales.**
   - « Nom du projet » (3 à 180 caractères).
   - « Référence » (2 à 30 lettres, chiffres, tirets ou traits de soulignement), proposée automatiquement sous la forme PRJ-2026-001 et modifiable.
   - « Quel est l'objectif principal ? ».
   - « Début prévu » et « Fin prévue » (la fin ne peut pas précéder le début).
   - « Rattacher à un programme » (facultatif).
   - « Description » (facultative).
2. **Périmètre.** Quatre listes à choix multiple : « Zones d'intervention » (pays, régions, communes), « Secteurs », « Partenaires et bailleurs », « Sources de financement ». Elles viennent du menu « Structure et référentiels ». Si une valeur manque, un lien « Gérer les référentiels » vous y conduit.
3. **Ressources et équipe.** « Budget prévisionnel », « Devise » (XOF par défaut), « Bénéficiaires cibles » (un nombre global, sans noms), « Responsable » (obligatoire, une personne active), « Membres de l'équipe ».
4. **Structure et budget.** C'est l'éditeur de structure, décrit ci-dessous. Cette étape est facultative : on peut la remplir plus tard depuis la fiche du projet.
5. **Échéances.** Des jalons datés : « Jalon » et « Date ». Bouton « + Ajouter une échéance » (50 au maximum). Chaque date doit être comprise entre le début et la fin du projet. On peut ne rien ajouter.
6. **Récapitulatif.** Toutes les informations en lecture, avec un lien « Modifier » par bloc. Le bouton final est « Créer le projet » (ou « Enregistrer les modifications » lors d'une modification).

À chaque « Continuer », l'étape est contrôlée. Une erreur affiche « Vérifiez les champs de cette étape avant de continuer. » ou un message précis.

### L'éditeur de structure (axe, composante, sous-composante)

Il se trouve à l'étape « Structure et budget » et dans l'onglet du même nom de la fiche (bouton « Modifier la structure »).

*Les trois niveaux.*

- **Axe** : grand domaine regroupant des composantes. Facultatif.
- **Composante** : grand bloc à financer. Elle se rattache à un axe si le projet en comporte, sinon directement au projet.
- **Sous-composante** : ligne de détail d'une composante.

*La jauge.* Au-dessus de l'arbre, trois chiffres : « Budget du projet », « Alloué au premier niveau » et « Reste à allouer » (ou « Dépassement » en rouge). Le premier niveau est celui des axes (ou des composantes si le projet n'a pas d'axe).

*Les boutons et champs.*

- « Ajouter un axe » et « Ajouter une composante » en haut. Dès que le projet comporte un axe, « Ajouter une composante » est grisé : on ajoute alors la composante depuis son axe.
- Sur chaque axe, le lien « Ajouter une composante ». Sur chaque composante, le lien « Ajouter une sous-composante ».
- Pour chaque ligne : « Code », « Intitulé », « Budget alloué », « Responsable » et « Supprimer ».
- Sous chaque axe et chaque composante, le message « Reste à allouer aux sous-éléments ».
- La suppression d'un élément demande une confirmation (« Confirmer la suppression ») et supprime aussi tous ses sous-éléments.

Les codes sont proposés automatiquement : A1, A2, puis C1.1, C1.2, puis S1.1.1.

*Règles bloquantes* (le bouton « Continuer » ou « Enregistrer » refuse tant qu'elles ne sont pas respectées) :

- les budgets des éléments de premier niveau ne peuvent pas dépasser le budget du projet ;
- les budgets des sous-éléments d'un élément ne peuvent pas dépasser le budget de cet élément ;
- un code est composé de 1 à 20 lettres majuscules, chiffres, points ou tirets, et il est unique dans le projet ;
- l'intitulé comporte 3 à 160 caractères ;
- un budget est positif ou nul ;
- un axe est toujours de niveau supérieur, une composante se rattache à un axe (ou au projet si aucun axe n'existe), une sous-composante se rattache à une composante ;
- la structure est limitée à 200 éléments.

**Pas à pas**

1. Ouvrez « Projets et programmes » puis cliquez sur « Nouveau projet ».
2. Remplissez l'étape « Informations générales » et cliquez sur « Continuer ».
3. Remplissez « Périmètre », puis « Ressources et équipe ».
4. À l'étape « Structure et budget », ajoutez vos axes, puis les composantes depuis chaque axe, puis les sous-composantes. Surveillez la jauge.
5. Ajoutez vos échéances, puis vérifiez le récapitulatif.
6. Cliquez sur « Créer le projet ». Le projet est créé à l'état « Brouillon ».
7. Pour le lancer, ouvrez sa fiche, bloc « Cycle de vie », choisissez « Planifié » puis « En cours », indiquez un motif et cliquez sur « Appliquer ».
8. Cliquez sur « Travailler sur ce projet » pour en faire le projet actif des autres menus.

**Exemple concret**

Mariam Diallo crée « Sécurité alimentaire des ménages agricoles de Kayes », référence SAN-KYS, du 1er mars 2026 au 28 février 2028. Elle saisit un budget de 480 000 000 XOF et 1 200 bénéficiaires cibles. Elle choisit Aminata Traoré comme responsable, et Ibrahima Sow et Fatoumata Keïta comme membres. Dans « Partenaires et bailleurs » et « Sources de financement », elle sélectionne le Fonds de développement rural. À l'étape « Structure et budget », elle crée :

- A1 Productions agricoles résilientes : 250 000 000 ;
- A2 Gestion de l'eau et gouvernance : 200 000 000 ;
- sous A1 : C1.1 Formation et accompagnement 150 000 000, C1.2 Intrants et équipements 100 000 000 ;
- sous A2 : C2.1 Ouvrages hydrauliques 190 000 000 ;
- sous C1.1 : S1.1.1 Champs-écoles 110 000 000 et S1.1.2 Recensement et ciblage 25 000 000 ;
- sous C1.2 : S1.2.1 Semences et intrants 80 000 000 ;
- sous C2.1 : S2.1.1 Micro-barrages 170 000 000.

La jauge indique « Alloué au premier niveau : 450 000 000 XOF » et « Reste à allouer : 30 000 000 XOF ». Si elle essaie de porter C1.1 à 190 000 000, le message « A1 : les budgets de ses sous-éléments (290 000 000) dépassent son budget (250 000 000) » bloque l'enregistrement. Elle doit d'abord augmenter le budget de A1 ou réduire C1.2.

**Règles et points d'attention**

- Le code d'un projet est unique dans l'organisation, archives comprises. Il est mis en majuscules automatiquement.
- Le code ne peut être modifié qu'à l'état « Brouillon », et s'il n'est pas déjà utilisé par un projet rattaché (cas d'un programme). Le type (projet ou programme) ne change pas après création.
- La période d'un projet rattaché à un programme doit rester dans celle du programme. Un programme archivé ne peut plus recevoir de projet.
- Budget entre 0 et 10^15, devise sur trois lettres, cible entière positive ou nulle.
- Le responsable doit être actif.
- Cycle de vie : Brouillon peut passer à Planifié ou Archivé ; Planifié à En cours, Brouillon ou Archivé ; En cours à En pause ou Clôturé ; En pause à En cours, Clôturé ou Archivé ; Clôturé à Archivé ; Archivé à Brouillon (restauration). Le motif (5 à 1 000 caractères) est obligatoire et consigné dans l'historique. Les états ne changent jamais automatiquement avec les dates.
- Un programme ne s'archive pas tant que ses projets ne sont pas archivés. Restaurer un projet suppose que son programme ne soit pas archivé.
- Un dossier archivé n'est ni modifiable ni sélectionnable comme projet de travail, mais rien n'est effacé.
- La liste des membres de l'équipe saisie ici est distincte des « Affectations aux projets » du menu Utilisateurs. Aucune des deux n'accorde de droits.
- L'historique du dossier (auteur, date, champs modifiés, motifs) est propre à ce menu.

---

## Cadre logique et théorie du changement

**À quoi sert ce menu**

Il formalise la logique du projet : quel changement durable il vise, par quels changements intermédiaires, grâce à quels produits et à quelles activités. Il sert à relier chaque activité à une finalité, à noter les hypothèses et risques, et à garder une version approuvée du cadre, que l'on ne peut plus modifier en cachette.

**Qui l'utilise**

- Consulter : droit « Consulter » du module.
- Créer le cadre, ajouter un élément, ouvrir une révision : droit « Créer ».
- Modifier les objectifs et les éléments, gérer les liens de contribution, soumettre : droit « Modifier ».
- Approuver ou demander des modifications : droit « Valider ».
- « Exporter le cadre » : droit « Exporter ».

**Ce que vous y trouvez**

- Une barre de contexte : liste « Projet », liste « Version » et badge d'état (Brouillon, En validation, Approuvé).
- Quatre onglets : « Chaîne de résultats », « Théorie du changement », « Objectifs », « Versions et historique ».
- Un panneau de détail d'élément (« Nouvel élément » ou « Détail de l'élément ») et un bloc de revue en bas.

### La chaîne de résultats

Cinq niveaux, du plus durable au plus concret :

1. **Impact** : le changement durable visé. Exemple de question posée par l'écran : « Quel changement durable visez-vous ? ».
2. **Effet** : le changement de situation ou de pratique attendu.
3. **Résultat** : le résultat concret qui permet d'obtenir l'effet.
4. **Produit** : le bien ou service livré.
5. **Activité** : l'action qui permet de produire le livrable.

Un impact est la racine. Tous les autres éléments se rattachent à un niveau supérieur, choisi dans « Contribue à ». Des niveaux intermédiaires peuvent être omis. Pour chaque élément, on renseigne :

- « Intitulé » (obligatoire, 240 caractères), « Description » ;
- **Hypothèses** : ce qui doit être vrai pour que l'enchaînement fonctionne ;
- **Risques et facteurs externes** ;
- **Sources de vérification** : où l'on prouvera que le changement a eu lieu ;
- « Rattachement (facultatif) » à un axe, une composante ou une sous-composante de la structure du projet.

Si le projet a une structure, la liste « Axe / composante » filtre la chaîne sur une branche budgétaire. La barre propose aussi « Recherche », « Tout déplier » et « Tout replier ». Chaque élément affiche les indicateurs qui lui sont associés et le bouton « + Créer un indicateur ».

### La théorie du changement

Cet onglet est une lecture, par colonnes, de la chaîne : activités et produits d'un côté, résultats, effets et impacts de l'autre. La section « Contributions entre branches » permet d'ajouter un lien supplémentaire quand un élément contribue à un changement d'une autre branche : « Élément contributeur », « Changement auquel il contribue », « Pourquoi cette relation ? », puis « Ajouter le lien ». La justification est obligatoire.

### Les objectifs

« Objectif global » (obligatoire) et « Objectifs spécifiques » (un par ligne, 30 au maximum), puis « Enregistrer les objectifs ». À la première création, l'objectif du projet est proposé s'il est lisible. Ensuite, les deux sont indépendants.

### Versions et approbation

Un projet a un seul cadre, composé de versions successives.

| Action | Bouton | État de départ | État obtenu | Droit |
|---|---|---|---|---|
| Créer | « Créer le cadre logique » | aucun | Brouillon, version 1 | Créer |
| Soumettre | « Soumettre à validation » | Brouillon | En validation | Modifier |
| Approuver | « Approuver cette version » | En validation | Approuvé | Valider |
| Renvoyer | « Demander des modifications » | En validation | Brouillon | Valider |
| Réviser | « Ouvrir une révision » | Approuvé | nouveau Brouillon | Créer |

Le commentaire de décision ou le motif de révision est obligatoire (5 à 1 000 caractères).

**Pas à pas**

1. Sélectionnez le projet dans le sélecteur.
2. Cliquez sur « Créer le cadre logique ».
3. Onglet « Objectifs » : saisissez l'objectif global et les objectifs spécifiques, puis enregistrez.
4. Onglet « Chaîne de résultats » : cliquez sur « + Ajouter un impact » (ou « Définir le premier impact »), puis ajoutez ses éléments enfants avec « + Ajouter un élément enfant ».
5. Renseignez hypothèses, risques et sources de vérification pour chaque élément. Rattachez les activités aux éléments de structure.
6. Si nécessaire, ajoutez des liens de contribution dans « Théorie du changement ».
7. Saisissez un commentaire puis cliquez sur « Soumettre à validation ».
8. La personne habilitée clique sur « Approuver cette version » ou sur « Demander des modifications ».
9. Plus tard, pour faire évoluer un cadre approuvé : « Ouvrir une révision » avec un motif.

**Exemple concret**

Ibrahima Sow crée le cadre de SAN-KYS. Il saisit l'impact « La sécurité alimentaire des ménages agricoles de Kayes s'améliore durablement. », avec le risque « Chocs climatiques répétés ». En dessous :

- Effet : « Les ménages augmentent leurs rendements et diversifient leurs revenus. » ;
- Résultat : « Les agriculteurs appliquent les techniques agroécologiques », rattaché à C1.1, hypothèse « Semences et intrants disponibles à temps » ;
- Produit : « 1 200 agriculteurs formés et accompagnés » ;
- Activité : « Organiser les sessions de formation en champ-école », rattachée à S1.1.1.

Il ajoute un autre résultat sur la gestion collective de l'eau (rattaché à C2.1) et, dans « Théorie du changement », un lien : « Femmes dans les comités » contribue à « gestion collective de l'eau », avec la justification « Les comités mixtes décident de l'accès à l'eau ». Il soumet la version 1. Mariam Diallo l'approuve avec le commentaire « Cadre validé par la direction ». Six mois plus tard, une révision crée la version 2 en brouillon, la version 1 restant intacte.

**Règles et points d'attention**

- Un lien ou un parent ne peut pointer que vers un élément de la même version. Les liens vers soi-même, les doublons et les cycles sont refusés.
- Changer le niveau d'un élément est refusé s'il rend ses enfants incohérents.
- Pour supprimer un élément du brouillon, il ne doit avoir ni enfant, ni lien, ni indicateur associé. La suppression demande confirmation et laisse une trace dans l'historique. On ne supprime pas une version approuvée.
- Soumettre ou approuver exige un objectif global non vide, au moins un impact et un graphe valide.
- Sous revue ou après approbation, le contenu n'est plus modifiable. Une seule version non approuvée peut exister à la fois.
- Limites : 500 éléments, 1 000 contributions, 240 caractères pour un intitulé, 3 000 pour les textes associés, 1 000 pour une justification.
- Le droit « Valider » autorise actuellement l'approbation de son propre travail : aucune séparation auteur et validateur n'est imposée.
- « Exporter le cadre » produit un fichier CSV de la version enregistrée sélectionnée (séparateur point-virgule). Les saisies non enregistrées n'y figurent pas.
- Les indicateurs associés viennent du menu Indicateurs. Les associations ne changent que sur un cadre en brouillon.

---

## Gestion des indicateurs

**À quoi sert ce menu**

Il décrit ce que l'on mesure, d'où l'on part, où l'on veut arriver, et enregistre les mesures périodiques. Il sert à prouver les changements du projet avec des chiffres contrôlés, et à distinguer une donnée manquante d'une vraie valeur nulle.

**Qui l'utilise**

- Consulter : droit « Consulter ».
- Créer un indicateur, saisir ou importer une mesure : droit « Créer ».
- Modifier un indicateur, soumettre ou corriger une mesure : droit « Modifier ».
- Valider ou renvoyer une mesure : droit « Valider ».
- Exporter : droit « Exporter ».

**Ce que vous y trouvez**

*Le registre.* Le bouton « Nouvel indicateur », le choix du projet, deux vues (« Registre des indicateurs » et « Performances »), une recherche, un filtre par nature (« Tous les types ») et un filtre de situation (« Toutes les situations », « Sans valeur validée », « Cible échue non atteinte »). Colonnes : Indicateur, Fréquence, Référence, Cible globale, Réalisation validée.

*La fiche d'un indicateur.* Les onglets « Performances », « Mesures périodiques », « Définition et cibles » et « Historique », et les boutons « Saisir une mesure », « Modifier l'indicateur », « Exporter ».

### Les quatre types d'indicateur

- **Quantitatif** : un nombre avec une unité (agriculteurs, kg/ha). L'unité vient des référentiels et est obligatoire.
- **Pourcentage** : une part, calculée à partir d'un numérateur et d'un dénominateur, entre 0 et 100.
- **Ratio** : un rapport sans multiplication par 100.
- **Qualitatif** : une observation textuelle, sans taux calculé.

### La création en 3 étapes

1. **Définition** : « Code » (2 à 30 caractères, unique dans le projet), « Nom de l'indicateur », « Définition », « Nature de la mesure », « Unité », « Classification », « Fréquence de collecte » (mensuelle, trimestrielle, annuelle, ponctuelle).
2. **Calcul et cibles** : « Agrégation des périodes », « Sens attendu » (Augmentation ou Diminution), « Méthode et précisions de calcul », « Valeur de référence » (la baseline), « Date de référence », « Cible globale », « Cibles intermédiaires » (échéance et cible, 60 au maximum), et, en modification, « Motif de révision des références ou cibles ».
3. **Organisation et rattachement** : « Responsable », « Source de données », « Axes de désagrégation » (un par ligne, 12 au maximum), « Version du cadre logique » et « Résultat associé ».

### Baseline, cibles et progression

- La **baseline** est la valeur de départ. La **cible globale** est la valeur à atteindre en fin de projet. Les **cibles intermédiaires** sont des jalons datés.
- Une baseline ou une cible laissée vide signifie « non renseignée », pas zéro.
- Un pourcentage doit rester entre 0 et 100. La cible doit être compatible avec le sens attendu.
- Le progrès affiché est (réalisation moins baseline) divisé par (cible moins baseline), en pourcentage. Il n'est pas plafonné à 100 %. Sans baseline ou cible, ou si elles sont identiques, il est « non calculable ».
- Toute révision de la baseline, de sa date, de la cible ou des cibles intermédiaires demande un motif et conserve les valeurs avant et après.

### Les mesures

Une mesure couvre une période : « Début de période » et « Fin de période », « Valeur observée » (ou « Numérateur » et « Dénominateur », ou « Réalisation observée » pour le qualitatif), « Source » (obligatoire), « Commentaire », éventuelles valeurs désagrégées (dimension, catégorie, valeur) et justificatifs (5 fichiers de 2 Mo maximum : PDF, image, CSV ou texte).

L'**agrégation** choisit comment les périodes se combinent : « Dernière valeur validée », « Somme des périodes », « Moyenne des périodes » ou « Rapport des sommes » (pour pourcentage et ratio, c'est la somme des numérateurs divisée par la somme des dénominateurs, jamais la moyenne de pourcentages).

### Validation et correction

États d'une mesure : Brouillon, À valider, Validée, À corriger, Remplacée.

1. La mesure est créée en « Brouillon ».
2. « Soumettre à validation » la passe à « À valider ».
3. Un validateur clique sur « Valider la mesure » (état « Validée ») ou « Demander une correction » (état « À corriger »), avec un commentaire.
4. Une mesure « À corriger » est modifiable puis soumise de nouveau.
5. Une mesure validée ne se modifie jamais. On clique sur « Ouvrir une correction » : un nouveau brouillon de même période est créé. L'original reste officiel jusqu'à l'approbation de la correction. Il devient alors « Remplacée ».

Seules les mesures validées alimentent les performances. Les brouillons, mesures à valider, rejets et valeurs remplacées sont exclus.

*Import CSV* : bouton « Importer un CSV » (500 Ko, 100 lignes maximum). Colonnes : debut;fin;valeur;numerateur;denominateur;texte;source;notes. Un modèle est téléchargeable. Un aperçu indique l'erreur de chaque ligne. Aucune ligne n'est importée si une seule est invalide. Les mesures importées sont des brouillons.

**Pas à pas**

1. Choisissez le projet.
2. Cliquez sur « Nouvel indicateur » et complétez les trois étapes.
3. Ouvrez la fiche, onglet « Mesures périodiques », cliquez sur « Saisir une mesure ».
4. Enregistrez, puis « Soumettre à validation ».
5. Un validateur ouvre la mesure et clique sur « Valider la mesure ».
6. Consultez l'onglet « Performances » : valeur réalisée, progrès depuis la référence, écart à la cible, graphique et dernières périodes validées.

**Exemple concret**

Ibrahima Sow crée l'indicateur « Ménages appliquant au moins trois techniques » : nature Pourcentage, baseline 22 %, cible 60 %, agrégation « Rapport des sommes », fréquence trimestrielle, rattaché au résultat sur les techniques agroécologiques. Premier trimestre : numérateur 120, dénominateur 400, soit 30 %. Deuxième trimestre : numérateur 190, dénominateur 450, soit 42,2 %. Une fois les deux mesures validées, la réalisation est 310 divisé par 850, soit 36,5 %, et non la moyenne de 30 et 42,2. Le progrès est (36,5 moins 22) divisé par (60 moins 22), soit 38 %.

Pour « Agriculteurs formés » (quantitatif, baseline 0, cible 1 200, agrégation somme), les trimestres validés 180, 240 et 210 donnent 630, soit 52,5 % de la cible. Pour « Rendement du mil » (650 vers 900 kg/ha, dernière valeur), une mesure validée de 780 donne un progrès de 52 %.

**Règles et points d'attention**

- Le code, la nature, l'unité et l'agrégation sont verrouillés dès qu'une mesure existe.
- La période d'une mesure doit être comprise dans la période du projet et ne doit pas chevaucher une autre mesure du même indicateur (sauf la copie de correction).
- Dénominateur strictement positif, numérateur entre 0 et le dénominateur. Un pourcentage reste entre 0 et 100.
- Les valeurs désagrégées ne sont pas additionnées automatiquement entre dimensions (100 lignes maximum).
- Un commentaire de transition d'au moins 5 caractères est exigé. Une seule correction peut être ouverte à la fois.
- Une alerte s'affiche à la consultation si aucune réalisation n'est validée ou si une cible échue n'est pas atteinte. Aucun message n'est envoyé.
- Aucune séparation entre l'auteur et le validateur n'est imposée.
- Un pourcentage n'est jamais calculé en moyennant des pourcentages. Une période sans mesure n'est jamais remplacée par zéro.
- Si aucune unité n'existe pour un indicateur quantitatif, les personnes ayant le droit d'administrer les référentiels peuvent en créer une directement dans l'éditeur.

---

## Suivi de l'exécution

**À quoi sert ce menu**

Il sert à planifier les activités du projet, à suivre leur avancement et leurs dépenses, et à repérer les retards. Il relie chaque activité à un élément du budget et au cadre logique, de façon à vérifier que l'on ne dépense pas plus que l'enveloppe prévue.

**Qui l'utilise**

- Consulter : droit « Consulter ».
- Créer une activité : droit « Créer ».
- Modifier le planning, mettre à jour le suivi, gérer les jalons : droit « Modifier ».
- Valider une réalisation : droit « Valider ».
- Exporter : droit « Exporter ».

Ce guide ne traite pas du menu « Budget et finances », rédigé séparément.

**Ce que vous y trouvez**

- Les boutons « Nouvelle activité » et « Exporter (CSV) », et le choix du projet.
- Les compteurs : nombre d'activités, terminées, en retard, et budget et dépenses déclarées par devise.
- Trois vues : « Activités », « Échéances » et « Gantt », avec un filtre d'état (Planifiée, En cours, Bloquée, Terminée), un filtre « En retard » et, si le projet a une structure, un filtre par élément de structure.
- La fiche d'une activité : responsable, avancement, période prévue, planning initial conservé, dates réelles, activité du cadre logique, rattachement budgétaire, budget, dépenses cumulées, validation de la réalisation, « Jalons et livrables », actions correctives, dernier commentaire, justificatif, historique.

### Créer une activité

Formulaire « Planifier une activité » : « Intitulé », « Code », « Responsable », « Budget prévu », « Début prévu », « Fin prévue », « Devise », « Rattachement budgétaire », « Activité du cadre logique » (facultatif), « Description », puis « Enregistrer le planning ».

**Rattachement budgétaire et contrôle de l'enveloppe.** Si le projet possède une structure, le rattachement est obligatoire à la création : on choisit un axe, une composante ou une sous-composante. Le budget de l'activité est contrôlé sur le reste disponible de l'élément choisi, sous-éléments inclus. Si le budget dépasse, l'enregistrement est refusé avec le message « Le budget de l'activité dépasse le reste disponible de [code] ». Le contrôle s'applique quand la devise de l'activité est celle du projet.

### Mettre à jour le suivi

Bouton « Mettre à jour le suivi » : « État », « Avancement physique déclaré (%) », « Début réel », « Fin réelle », « Dépenses cumulées déclarées », « Lien justificatif », « Actions correctives », « Commentaire de suivi », puis « Enregistrer le suivi ». Les dépenses sont le total cumulé de l'activité, pas une dépense à ajouter à chaque fois.

### Jalons et livrables

Dans la fiche, on ajoute des éléments de type « Jalon » ou « Livrable », avec un intitulé et une échéance, puis « Ajouter ». « Marquer atteint » enregistre la date d'atteinte. Ils apparaissent comme des losanges dans le Gantt.

### Validation des réalisations

Sous la fiche, le bloc « Validation de la réalisation » montre l'état : Déclarée, Validée ou À corriger. Une personne ayant le droit « Valider » peut saisir un commentaire puis cliquer sur « Valider la réalisation » ou « Renvoyer pour correction ». La validation fige l'avancement et les dépenses validés.

### Le Gantt

La vue « Gantt » dessine chaque activité sur une frise mensuelle : la période prévue (remplie selon l'avancement déclaré), le planning initial en pointillés si l'activité a été replanifiée, la période réelle, les jalons, le repère « Aujourd'hui » et les activités en retard. Les filtres de la liste s'appliquent, sans pagination.

**Pas à pas**

1. Choisissez le projet.
2. Cliquez sur « Nouvelle activité », remplissez le formulaire, choisissez le rattachement budgétaire, puis « Enregistrer le planning ».
3. Ouvrez la fiche et ajoutez ses jalons et livrables.
4. À chaque période, cliquez sur « Mettre à jour le suivi » et déclarez état, avancement, dates réelles et dépenses cumulées.
5. Un validateur contrôle les pièces puis clique sur « Valider la réalisation ».
6. Utilisez « Gantt » pour la vue d'ensemble, « Échéances » pour la chronologie, « Exporter (CSV) » pour partager la liste filtrée.

**Exemple concret**

Aminata Traoré planifie l'activité ACT-002 « Sessions de formation en champ-école » : responsable Aminata Traoré, du 1er mai 2026 au 30 avril 2027, budget 96 000 000 XOF, rattachée à S1.1.1 Champs-écoles (enveloppe 110 000 000). Il reste donc 14 000 000 XOF disponibles sur S1.1.1. Si Fatoumata Keïta essaie d'y ajouter une activité de 20 000 000, l'enregistrement est refusé. Aminata ajoute le livrable « Rapport de formation, cycle 1 » avec l'échéance du 1er août 2026. Elle met ensuite à jour le suivi : état « En cours », avancement 55 %, dépenses cumulées 58 000 000 XOF, commentaire « Trois cycles sur cinq réalisés ». Ibrahima Sow valide la réalisation. Plus tard, l'activité ACT-004 « Construction des micro-barrages » passe à « Bloquée » : l'action corrective « Réunion avec la préfecture pour obtenir les autorisations » est obligatoire.

**Règles et points d'attention**

- Le code est unique dans le projet (2 à 30 caractères), l'intitulé a 3 à 180 caractères. Le responsable doit être actif.
- Les dates prévues doivent être comprises dans la période du projet. Changer le planning exige un motif de 5 caractères minimum. Le planning initial reste conservé et lisible.
- Le code et la devise sont verrouillés après le début du suivi.
- Statuts : Planifiée, En cours, Bloquée, Terminée. Avancement entre 0 et 100 %. Une activité commencée exige une date de début réel. Une activité « Terminée » exige 100 % et une date de fin réelle, et les autres états ne peuvent pas être à 100 %. Une activité « Planifiée » ne peut pas avoir d'avancement.
- Une activité « Bloquée » exige une action corrective (5 caractères minimum).
- Les dépassements du budget d'une activité sont signalés mais pas bloqués. Aucune conversion entre devises.
- Le lien justificatif doit être une adresse web (http ou https) sans identifiants.
- Un jalon doit avoir une échéance comprise dans la période prévue de l'activité (30 jalons au maximum par activité).
- Retard : échéance actuelle dépassée et activité non terminée. Il est évalué à la consultation, sans notification.
- Tout nouvel enregistrement de suivi remet la réalisation à « Déclarée ». On ne peut pas valider une activité planifiée sans avancement. Un renvoi pour correction demande un commentaire de 5 caractères minimum.
- Aucune séparation auteur et validateur n'est imposée.

---

## Collecte avancée des données

**À quoi sert ce menu**

Il organise la collecte sur le terrain : on conçoit un formulaire, on le publie, on lance une campagne avec des agents, puis on contrôle les soumissions avant de les considérer comme fiables. Il garantit que ce qui remonte du terrain est vérifié.

**Qui l'utilise**

Les membres disposant du module (outil complémentaire). Créer un formulaire ou une campagne et saisir une soumission : « Créer ». Modifier ou publier : « Modifier ». Valider ou rejeter une soumission : « Valider ». Exporter : « Exporter ».

**Ce que vous y trouvez**

Trois onglets : « Formulaires », « Campagnes », « Soumissions ». Les boutons « Nouveau formulaire », « Nouvelle campagne », « Exporter (CSV) ». Un formulaire a des sections et des champs de type Texte, Nombre, Choix ou Date, obligatoires ou non. Un formulaire est « Brouillon » ou « Publié ». Une campagne indique sa période, ses agents et son taux de soumission (nombre reçu sur l'objectif). Une soumission est « À valider », « Validée » ou « Rejetée ».

**Pas à pas**

1. Onglet « Formulaires », « Nouveau formulaire » : nom, sections, champs (« Ajouter un champ », « Ajouter une section »), puis « Enregistrer le brouillon ».
2. Ouvrez le formulaire et cliquez sur « Publier ».
3. Onglet « Campagnes », « Nouvelle campagne » : nom, « Formulaire publié », « Début », « Fin », « Objectif de soumissions », « Agents affectés ».
4. Dans la campagne, « Saisir une soumission » : agent collecteur, date de collecte, réponses.
5. Un validateur ouvre la soumission et clique sur « Valider la soumission » ou « Rejeter ».

**Exemple concret**

Ibrahima Sow conçoit le formulaire « Suivi des parcelles » : section « Exploitation » avec les champs « Nom du chef de ménage » (Texte), « Surface cultivée en hectares » (Nombre), « Techniques appliquées » (Choix). Il le publie, puis lance la campagne « Enquête rendement saison 2026 » du 1er septembre au 30 novembre 2026 avec un objectif de 400 soumissions et deux agents. À 120 soumissions, le taux est de 30 %.

**Règles et points d'attention**

- Un formulaire publié est figé. Pour le faire évoluer, « Créer une nouvelle version » : un seul brouillon de ce formulaire peut exister à la fois.
- Un formulaire comporte 1 à 30 sections, chacune de 1 à 60 champs. Un champ Choix demande au moins deux choix distincts.
- Une campagne exige un formulaire publié, une période valide, un objectif entier positif et au moins un agent actif. Le formulaire ne change plus dès qu'une soumission existe.
- La date de collecte doit se situer dans la période de la campagne, et l'agent doit être affecté à la campagne.
- Une soumission synchronisée n'est pas validée : seule la décision d'un validateur la rend exploitable. Une soumission ne reçoit qu'une décision. Un rejet exige un motif de 5 caractères minimum.

**Ce qui existe aujourd'hui et ce qui est prévu**

- **Disponible dans l'application web :** la définition de formulaires dynamiques (sections, champs typés, obligatoires, versions figées), les campagnes avec leurs agents, la saisie de soumissions et leur validation. Dans la démonstration, un formulaire « Fiche de suivi des parcelles », sa campagne et huit soumissions sont préchargés.
- **Prévu, pas encore réalisé :** une **application mobile** de collecte, utilisable hors connexion, qui affichera les formulaires définis sur la plateforme et enverra les soumissions à BINOV (le choix technologique reste à valider). Le bouton « Saisir une soumission » de l'écran web remplace provisoirement cette collecte.
- **Prévu, pas encore réalisé :** un **connecteur vers des outils de collecte existants**, comme KoboToolbox, très utilisé par les organisations. L'idée est de ne pas imposer un changement d'outil : les formulaires restent définis et versionnés dans BINOV, la collecte peut se faire avec l'application mobile BINOV ou avec l'outil existant, et les soumissions reviennent dans BINOV pour être validées. Les détails techniques de l'échange restent à valider avec le backend.
- **Prévu :** le rattachement des données validées aux mesures des indicateurs, aujourd'hui saisies séparément dans le menu « Gestion des indicateurs ».

---

## Analyse et tableaux de bord avancés

**À quoi sert ce menu**

Il consolide les données validées du projet en un tableau de bord et en rapports imprimables (progrès ou bailleur). Il évite de recopier des chiffres dans un document : le rapport reprend directement les données de l'application.

**Qui l'utilise**

Les membres disposant du module. Consulter le tableau de bord : « Consulter ». Générer un rapport : « Créer ». Exporter : « Exporter ». Chaque section dépend aussi de l'accès au module source : sans droit sur les indicateurs, par exemple, la section indicateurs est désactivée.

**Ce que vous y trouvez**

Trois onglets : « Tableau de bord », « Générer un rapport », « Historique ».

- Le tableau de bord : filtres « Du » et « Au », « Périmètre » (tout le projet ou un élément de structure), boutons « Actualiser les données » et « Exporter la synthèse (CSV) ». Blocs : activités, indicateurs suivis, budget par devise, « Cibles et réalisations », « Évolution des mesures validées », « Exécution et budget », « Cadre logique ».
- Le générateur : « Modèle » (« Rapport de progrès » ou « Rapport bailleur »), « Titre du rapport », période, périmètre et « Sections à inclure » : Synthèse du projet, Périmètre (budget et éléments de structure), Indicateurs (cibles et réalisations), Activités et exécution, Budget et dépenses par devise, Jalons et livrables, Points d'attention.
- L'historique : titre, modèle, périmètre, période, auteur, date, bouton « Ouvrir ».

**Pas à pas**

1. Choisissez le projet, ouvrez « Générer un rapport ».
2. Choisissez le modèle. Les sections se cochent automatiquement selon le modèle. Ajustez-les.
3. Saisissez le titre, la période et éventuellement le périmètre. Une prévisualisation se met à jour.
4. Cliquez sur « Générer le rapport ».
5. Cliquez sur « Imprimer / enregistrer en PDF » pour l'obtenir au format PDF via votre navigateur.
6. Retrouvez-le plus tard dans « Historique ».

**Exemple concret**

Fatoumata Keïta prépare le rapport semestriel pour la Fondation Sahel Durable. Elle choisit « Rapport bailleur », titre « Rapport semestriel SAN-KYS, 1er semestre 2026 », période du 1er mars au 31 août 2026, périmètre « A1 Productions agricoles résilientes ». Le rapport comporte la synthèse, l'indicateur « Agriculteurs formés » (630 sur 1 200), le budget en XOF, les activités et les jalons. Elle l'imprime en PDF.

**Règles et points d'attention**

- Le rapport reprend uniquement des données réelles et autorisées. Seules les mesures validées dont la fin de période tombe dans la période du rapport sont comptées.
- Un rapport généré conserve les chiffres calculés à ce moment : l'ouvrir plus tard ne les recalcule pas.
- Le titre est obligatoire (3 caractères minimum, 160 au maximum). La période doit être valide, le début avant la fin.
- Aucun avancement global n'est calculé. Montants par devise, sans conversion.
- Pour un périmètre, le rapport porte sur l'élément choisi et ses sous-éléments. Un indicateur n'est rattaché à un périmètre que par le résultat du cadre logique auquel il est lié.
- Le PDF est produit par la fonction d'impression du navigateur. Il n'existe pas d'export Excel ou PDF natif.

---

## Évaluation des projets

**À quoi sert ce menu**

Il planifie les évaluations (initiale, intermédiaire, finale), conserve leurs constats par critère et suit la mise en œuvre des recommandations. Il sert à ne pas perdre les enseignements d'une évaluation.

**Qui l'utilise**

Les membres disposant du module. Planifier : « Créer ». Modifier, démarrer, saisir les constats et gérer les recommandations : « Modifier ». Exporter : « Exporter ».

**Ce que vous y trouvez**

- Les boutons « Nouvelle évaluation » et « Exporter (CSV) ».
- Une liste avec filtres de statut et de type, la période, l'évaluateur, et le décompte « recommandations mises en œuvre sur total ».
- La fiche : questions évaluatives, méthodologie, « Constats par critère » (Pertinence, Efficacité, Efficience, Durabilité, Impact), conclusions, tableau de recommandations (priorité Haute, Moyenne ou Basse ; statut À faire, En cours, Mise en œuvre, Abandonnée), historique.
- Statuts : Planifiée, En cours, Rapport remis, Clôturée.

**Pas à pas**

1. « Nouvelle évaluation » : titre, type, évaluateur, période, questions (une par ligne, 20 au maximum), méthodologie.
2. Sur la fiche, « Démarrer l'évaluation ».
3. « Constats et conclusions » : saisissez un constat par critère et les conclusions générales.
4. « Ajouter une recommandation » : texte, priorité, responsable, échéance, statut.
5. « Déclarer le rapport remis », puis « Clôturer l'évaluation ».

**Exemple concret**

Mariam Diallo planifie l'évaluation intermédiaire « Revue à mi-parcours SAN-KYS », période du 1er janvier au 28 février 2027, évaluateur Ibrahima Sow. Après démarrage, il enregistre dans « Efficacité » que les rendements du mil sont passés de 650 à 780 kg/ha. Il ajoute la recommandation « Sécuriser les autorisations des sites de micro-barrages avant la saison des pluies », priorité Haute, responsable Aminata Traoré, échéance le 31 mars 2027.

**Règles et points d'attention**

- Cycle : Planifiée vers En cours vers Rapport remis, puis Clôturée. On peut revenir de « Rapport remis » à « En cours » avec un motif (5 à 1 000 caractères).
- Les conclusions sont obligatoires pour déclarer le rapport remis.
- Constats et recommandations demandent que l'évaluation soit démarrée. Une évaluation clôturée n'est plus modifiable.
- Changer la période ou l'évaluateur exige un motif. L'évaluateur et les responsables doivent être actifs.
- Abandonner ou reprendre une recommandation exige un commentaire. 50 recommandations au maximum par évaluation.
- Une échéance de recommandation dépassée est signalée « Échéance dépassée ».

---

## Gestion des bénéficiaires

**À quoi sert ce menu**

Il tient le registre des personnes, ménages et groupements touchés par le projet, avec les services reçus. Il permet de distinguer le nombre de bénéficiaires uniques du nombre de participations, ce qui évite le double comptage.

**Qui l'utilise**

Les membres disposant du module. Enregistrer : « Créer ». Modifier, ajouter un service, sortir ou réactiver : « Modifier ». Exporter les statistiques : « Exporter ».

**Ce que vous y trouvez**

- Les boutons « Enregistrer un bénéficiaire » et « Exporter les statistiques (CSV) ».
- Les compteurs : bénéficiaires uniques, participations, ayant reçu au moins un service, actifs.
- Deux vues : « Registre » (filtres type et statut) et « Statistiques » (par type, sexe, tranche d'âge, service).
- La fiche : localisation, date d'enregistrement, sexe, âge, effectif, « Services reçus », « Sortie du registre », historique.
- Types : Individu, Ménage, Groupement. Statuts : Actif, Sorti.

**Pas à pas**

1. « Enregistrer un bénéficiaire », choisissez le type.
2. Saisissez le nom (ou l'intitulé), l'effectif pour un ménage ou groupement, la date d'enregistrement, et la localisation (zone du référentiel ou saisie libre).
3. Si un doublon possible est signalé, vérifiez, puis enregistrez si c'est une personne différente.
4. Sur la fiche, ajoutez les services reçus (type, date, quantité) avec « Ajouter le service ».
5. Pour retirer quelqu'un du registre : « Sortir du registre » avec un motif.

**Exemple concret**

Aminata Traoré enregistre le ménage « Famille Coulibaly » à Kayes, effectif 8, chef de ménage Femme de 42 ans, enregistré le 15 mars 2026. Elle ajoute les services « Formation champ-école », 3 sessions, puis « Distribution de semences », 1 lot. Ce ménage compte pour 1 bénéficiaire unique et 2 participations.

**Règles et points d'attention**

- Ne saisissez ni téléphone ni numéro d'identité nationale : ces données ne sont pas collectées.
- Nom de 2 à 120 caractères. Un individu exige le sexe et l'âge (0 à 120). Un ménage ou groupement exige un effectif entier d'au moins 1.
- La date d'enregistrement ne peut pas être dans le futur. Un service doit être daté du jour ou du passé, après l'enregistrement. Quantité strictement positive. 500 services au maximum par fiche.
- Un doublon possible (même nom, même localisation) est signalé, mais l'enregistrement reste possible.
- Un bénéficiaire sorti ne peut plus recevoir de service. Le motif de sortie ou de réactivation est obligatoire (5 à 500 caractères).
- Les effectifs des ménages et groupements ne sont pas ventilés par sexe ni par âge.

---

## Gestion des risques et incidents

**À quoi sert ce menu**

Il recense les risques du projet, mesure leur criticité, désigne un responsable et suit les mesures d'atténuation. Il garde aussi la trace des incidents réellement survenus. L'objectif est d'agir avant que les problèmes ne bloquent le projet.

**Qui l'utilise**

Les membres disposant du module. Créer un risque ou un incident : « Créer ». Modifier : « Modifier ». Rouvrir un risque ou incident clos : « Valider ». Exporter : « Exporter ».

**Ce que vous y trouvez**

- Les boutons « Nouveau risque », « Déclarer un incident », « Exporter (CSV) ».
- Les compteurs : risques actifs, critiques, incidents dont non clos.
- Trois vues : « Registre des risques », « Matrice de criticité » (probabilité de 1 à 5 en colonnes, impact de 1 à 5 en lignes), « Incidents ».
- Un risque : catégorie (Opérationnel, Financier, Sécurité, Juridique, Environnemental et social, Réputation, Autre), responsable, probabilité, impact, criticité calculée sur 25, statut (Identifié, En traitement, Maîtrisé, Clos), mesures d'atténuation.
- Un incident : date, gravité (Mineure, Modérée, Grave, Critique), description, risque lié, statut (Ouvert, En traitement, Clos), actions correctives, escalade.

**Pas à pas**

1. « Nouveau risque » : intitulé, catégorie, responsable, probabilité, impact. La criticité s'affiche.
2. Décrivez les mesures d'atténuation et enregistrez.
3. Consultez la matrice : cliquez sur une case pour voir les risques concernés.
4. Quand un problème survient, « Déclarer un incident » (ou « Déclarer un incident lié » depuis le risque).

**Exemple concret**

Aminata Traoré identifie le risque « Retard d'autorisation des travaux de micro-barrages », catégorie Juridique, probabilité 4, impact 4. La criticité est 16 sur 25, niveau Critique. Statut « En traitement », mesure : « Réunion mensuelle avec la préfecture ». Quand les autorisations des sites 11 à 20 sont suspendues, elle déclare un incident de gravité Grave, lié à ce risque, escaladé à Mariam Diallo.

**Règles et points d'attention**

- Criticité égale probabilité multipliée par impact. Niveaux : Faible jusqu'à 4, Modérée de 5 à 9, Élevée de 10 à 14, Critique de 15 à 25.
- Les mesures d'atténuation sont obligatoires pour un risque « En traitement » ou « Maîtrisé ».
- Un risque ou un incident clos ne peut être rouvert que par une personne ayant le droit « Valider ».
- La date d'un incident ne peut pas être dans le futur. Les actions correctives sont obligatoires avant de clore un incident. Une escalade exige de préciser à qui.
- Modifier un risque ou un incident demande un motif. Les risques clos ne sont pas comptés dans la matrice.

---

## Gestion documentaire avancée

**À quoi sert ce menu**

C'est la bibliothèque des documents du projet : rapports, conventions, comptes rendus, preuves. Chaque document conserve ses versions successives, ce qui évite les confusions entre « version finale » et « version finale 2 ».

**Qui l'utilise**

Les membres disposant du module. Ajouter : « Créer ». Modifier, ajouter une version, archiver : « Modifier ». Télécharger un fichier : « Exporter ».

**Ce que vous y trouvez**

- Le bouton « Nouveau document ».
- Les compteurs : documents, archivés, étiquettes. Des filtres par type (Rapport, Convention, Compte rendu, Preuve, Autre), par étiquette et par statut (Actifs, Archivés, Tous les statuts).
- La fiche : version courante, dernière mise à jour, étiquettes, liste des versions avec fichiers et bouton « Télécharger », « Historique des actions », boutons « Modifier », « Nouvelle version », « Archiver » ou « Restaurer ».

**Pas à pas**

1. « Nouveau document » : titre, type, étiquettes, description, fichiers (5 maximum), commentaire de version.
2. Enregistrez : la version 1 est créée.
3. Pour une mise à jour, « Nouvelle version » avec un commentaire obligatoire.
4. Pour retirer un document de la liste active, « Archiver » (motif facultatif). « Restaurer » le réactive.

**Exemple concret**

Fatoumata Keïta ajoute « Convention de financement Fonds de développement rural », type Convention, étiquettes « bailleur, 2026 », fichier PDF de 1,2 Mo, commentaire « Version signée ». En mai 2026, un avenant donne la version 2 avec le commentaire « Avenant n°1 : prolongation de 2 mois ». La version 1 reste consultable.

**Règles et points d'attention**

- Titre de 3 à 180 caractères. 10 étiquettes de 30 caractères au plus.
- 1 à 5 fichiers par version, 2 Mo chacun : PDF, PNG, JPEG, CSV ou texte. Les fichiers restent en mémoire de l'application et disparaissent au rechargement.
- Deux documents de même type ne peuvent porter le même titre : ajoutez plutôt une nouvelle version.
- Le commentaire d'une version compte 3 à 1 000 caractères.
- Un document archivé doit être restauré avant d'être modifié ou de recevoir une version.
- Limite de 500 documents par projet.

---

## Utilisateurs

**À quoi sert ce menu**

Il gère les personnes qui ont accès à l'espace : qui peut entrer, avec quels rôles, sur quels projets. Il sert à donner à chacun, et seulement à lui, les droits dont il a besoin.

**Qui l'utilise**

Consulter la liste et les fiches : droit « Consulter les utilisateurs ». Ajouter, modifier, désactiver, inviter : droit « Administrer les utilisateurs et invitations ». L'historique du compte exige aussi « Consulter le journal interne ».

**Ce que vous y trouvez**

- Une liste avec « Rechercher » et filtre « État du compte » (Tous, Actif, Désactivé, Invité), le bouton « Ajouter un utilisateur », et les actions « Consulter », « Modifier », « Désactiver », « Réactiver ».
- La fiche : adresse électronique, fonction, état, rôles, création, invitation (expiration), « Permissions effectives », « Affectations aux projets », historique du compte.
- Le formulaire : « Nom complet », « Adresse électronique », « Fonction », « Département », « Rôles attribués », « Affectations aux projets » et l'option « Créer une invitation à accepter avant l'activation du compte ».

**Pas à pas**

1. Cliquez sur « Ajouter un utilisateur ».
2. Saisissez nom et adresse électronique, choisissez un ou plusieurs rôles, éventuellement le département et les projets.
3. Cochez l'invitation si le compte ne doit être actif qu'après acceptation. Cliquez sur « Enregistrer ».
4. Pour une invitation : « Renouveler l'invitation », « Révoquer » ou « Enregistrer l'acceptation » depuis la fiche.
5. Pour suspendre un accès : « Désactiver ». Pour le rétablir : « Réactiver ».

**Exemple concret**

Mariam Diallo ajoute Fatoumata Keïta, adresse fictive fatoumata.keita@exemple.invalid, fonction « Responsable administrative et financière », rôle « Consultation », affectée au projet SAN-KYS. Elle choisit l'invitation. La fiche affiche une expiration à sept jours. Fatoumata ayant besoin de saisir des dépenses, Mariam crée plus tard un rôle personnalisé et le lui attribue.

**Règles et points d'attention**

- L'adresse électronique est unique dans l'organisation.
- Une invitation expire au bout de sept jours. Une invitation expirée ou révoquée ne peut plus être acceptée. Aucun courriel n'est réellement envoyé et l'acceptation enregistrée par l'administrateur n'est pas une acceptation sécurisée.
- On ne peut pas se désactiver soi-même. Au moins un administrateur prédéfini actif doit rester.
- On ne peut pas administrer un compte plus habilité que soi.
- Les droits effectifs réunissent ceux des rôles attribués, filtrés par l'état du compte et les modules souscrits.
- Créer un utilisateur ne crée pas une identité de connexion réelle.

---

## Rôles et permissions

**À quoi sert ce menu**

Il définit ce que chaque rôle peut faire. Un rôle regroupe des permissions et s'attribue à des utilisateurs. Cela permet, par exemple, qu'une personne puisse saisir des mesures sans pouvoir les valider.

**Qui l'utilise**

Consulter : droit « Consulter les habilitations ». Créer, dupliquer ou modifier : droit « Administrer les rôles ».

**Ce que vous y trouvez**

- La liste des rôles, avec la mention « Prédéfini » ou « Personnalisé » et le nombre de permissions disponibles.
- Deux rôles prédéfinis protégés : « Administrateur de l'organisation » et « Consultation ».
- Les boutons « Nouveau rôle », « Dupliquer », « Modifier » et « Exporter la matrice » (fichier CSV).
- La matrice des permissions : fonctions transversales (utilisateurs, habilitations, référentiels, paramètres, journal) et, pour chaque module souscrit, six actions (Consulter, Créer, Modifier, Valider, Exporter, Administrer).

**Pas à pas**

1. Cliquez sur « Nouveau rôle » (ou « Dupliquer » un rôle proche).
2. Saisissez un nom et une description.
3. Cochez les permissions voulues dans « Permissions accordées ».
4. Cliquez sur « Enregistrer le rôle ».
5. Attribuez-le depuis le menu « Utilisateurs ».

**Exemple concret**

Mariam Diallo crée le rôle « Suivi-évaluation » pour Ibrahima Sow. Elle coche Consulter, Créer, Modifier, Valider et Exporter pour les Indicateurs, Consulter pour le Cadre logique et le Suivi de l'exécution. Elle crée aussi « Gestion financière » pour Fatoumata Keïta, avec Consulter, Créer, Modifier et Exporter sur le Suivi de l'exécution mais sans « Valider ».

**Règles et points d'attention**

- Le nom d'un rôle est unique (100 caractères maximum), la description fait 500 caractères maximum.
- Le droit « Consulter » d'un module est requis avant toute autre action sur ce module.
- On ne peut pas attribuer un rôle ou une permission dépassant ses propres droits.
- Les rôles prédéfinis ne se modifient pas : dupliquez-les.
- Retirer une permission se répercute sur le menu, les pages et les actions.
- Les modules restent soumis à la licence : une permission sur un module non souscrit est sans effet.

---

## Structure et référentiels

**À quoi sert ce menu**

Il contient les listes de référence de l'organisation, réutilisées dans les formulaires : départements, partenaires, pays, unités de mesure, etc. Cela évite les fautes de frappe et garantit que tout le monde utilise les mêmes termes.

**Qui l'utilise**

Consulter : droit « Consulter la structure et les référentiels ». Créer, modifier, archiver : droit « Administrer la structure et les référentiels ».

**Ce que vous y trouvez**

Une liste d'onglets de référentiels : « Départements », « Services », « Équipes », « Bureaux et antennes », « Pays », « Régions », « Communes », « Secteurs d'intervention », « Unités de mesure », « Types d'indicateurs », « Sources de financement », « Partenaires ». Pour chaque type : recherche, tableau (libellé, code, rattachement, état) et les actions « Ajouter une entrée », « Modifier », « Archiver », « Réactiver ».

**Pas à pas**

1. Choisissez le référentiel.
2. Cliquez sur « Ajouter une entrée ».
3. Saisissez « Code » et « Libellé », éventuellement un rattachement, une description, et laissez « Entrée active » cochée.
4. Cliquez sur « Enregistrer ».

**Exemple concret**

Fatoumata Keïta ajoute dans « Partenaires » l'entrée « Fondation Sahel Durable » (code FSD), dans « Régions » la « Région de Kayes » rattachée au pays « Mali », et dans « Unités de mesure » « kg/ha ». Ces valeurs deviennent aussitôt disponibles dans l'assistant de création du projet et dans les indicateurs.

**Règles et points d'attention**

- Le code est unique à l'intérieur d'un même référentiel.
- Rattachements possibles : service à département, équipe à service, région à pays, commune à région. Ils sont facultatifs et ne peuvent pas former de boucle.
- Pas de suppression : on archive. Une entrée utilisée par un utilisateur, un projet ou un enfant actif ne peut être ni archivée, ni changer de code.
- On ne peut pas réactiver un enfant dont le parent est archivé.
- Aucune donnée n'est préchargée : pays et partenaires sont à créer.

---

## Paramètres

**À quoi sert ce menu**

Il personnalise l'espace (nom d'affichage, logo, couleur, fuseau horaire, format de date) et affiche la licence de l'organisation. Il sert à donner à l'espace l'identité de l'association et à vérifier ce qui est souscrit.

**Qui l'utilise**

Consulter : droit « Consulter les paramètres et la licence ». Modifier : droit « Modifier les préférences de l'organisation ». Le bouton « Journal d'audit » exige le droit de consulter le journal.

**Ce que vous y trouvez**

Deux onglets.

- « Identité et préférences » : « Organisation enregistrée », « Identifiant et pays » (lecture seule), « Logo de l'organisation », « Nom d'affichage », « Couleur d'identité », « Fuseau horaire », « Présentation des dates » (Jour / mois / année ou Année - mois - jour), « Recevoir les synthèses administratives », bouton « Enregistrer les paramètres ».
- « Licence et modules » : « Votre licence » (référence, état, début, expiration incluse) et la liste des « Modules souscrits » (code, module, catégorie Base ou Complémentaire).

**Pas à pas**

1. Ouvrez « Paramètres ».
2. Modifiez le nom d'affichage, la couleur, le fuseau horaire et le format de date.
3. Pour le logo, choisissez un fichier PNG, JPEG ou WebP de 200 Ko maximum.
4. Cliquez sur « Enregistrer les paramètres ».

**Exemple concret**

Mariam Diallo met le nom d'affichage « Jigiya Développement », une couleur verte, le fuseau « Africa/Bamako » et le format Jour / mois / année. Le logo de l'association apparaît dans la barre latérale et toutes les dates de l'espace suivent le nouveau format.

**Règles et points d'attention**

- Le nom contractuel, l'identifiant et les conditions de licence ne sont jamais modifiés ici : ils sont gérés par BINOV.
- Le logo est conservé en mémoire seulement, il disparaît au rechargement.
- Le nom, la couleur et le fuseau horaire doivent être valides.
- Le choix d'envoi de synthèses n'envoie aucun courriel dans cette version.

---

## Mon profil

**À quoi sert ce menu**

Il permet à chaque utilisateur de gérer ses propres informations et préférences. On y accède par le menu de son nom, en haut de l'écran.

**Qui l'utilise**

Tous les utilisateurs de l'espace, sans droit particulier.

**Ce que vous y trouvez**

« Informations personnelles » : adresse électronique et rôle affichés (non modifiables), « Nom complet », « Téléphone ». « Préférences » : « Notifications par adresse électronique » et « Affichage compact des listes ». Bouton « Enregistrer mon profil ».

**Pas à pas**

1. Cliquez sur votre nom puis « Mon profil ».
2. Modifiez le nom, le téléphone, vos préférences.
3. Cliquez sur « Enregistrer mon profil ».

**Exemple concret**

Ibrahima Sow active l'« Affichage compact des listes » pour voir plus d'activités à l'écran. Ses listes deviennent aussitôt plus denses.

**Règles et points d'attention**

- Le nom est obligatoire.
- Ces informations n'ont d'effet que dans cette organisation. Il n'est pas possible de changer de mot de passe ou d'adresse électronique ici.
- La préférence de notification par courriel n'envoie rien dans cette version.

---

## Journal d'audit

**À quoi sert ce menu**

Il garde la trace des opérations d'administration de l'organisation : qui a fait quoi et quand. Il sert à comprendre un changement de droits ou de paramètres et à répondre à la question « qui a modifié ceci ? ».

**Qui l'utilise**

Droit « Consulter le journal interne ». Il est en lecture seule.

**Ce que vous y trouvez**

Un tableau avec « Rechercher », un filtre « Rubrique » (Utilisateurs, Habilitations, Référentiels, Paramètres, Profil), puis pour chaque opération : l'opération, la cible, l'acteur, la date, et « Configuration avant / après ». Le nombre d'événements est indiqué en bas.

**Pas à pas**

1. Ouvrez « Journal d'audit ».
2. Filtrez par rubrique ou saisissez un mot dans « Rechercher ».
3. Dépliez « Configuration avant / après » pour voir le détail d'un changement.

**Exemple concret**

Mariam Diallo cherche « Fatoumata ». Elle voit l'opération de création du compte, l'attribution du rôle « Gestion financière » et leur date, avec l'acteur. Le détail « Avant » et « Après » montre l'ajout du rôle.

**Règles et points d'attention**

- Seules les actions de l'organisation courante sont présentes.
- Le journal couvre l'administration (utilisateurs, rôles, référentiels, paramètres, profil). L'historique des projets, indicateurs ou activités se trouve dans les fiches de chaque module.
- Le logo n'est pas inscrit dans les détails, seulement la mention d'une personnalisation.
- Ce journal est local : il n'est ni signé ni infalsifiable et disparaît au rechargement.

---

## Notifications

**À quoi sert ce menu**

Il rassemble les messages générés par les actions récentes de l'organisation. On y accède par la cloche en haut de l'écran (« Consulter les notifications »).

**Qui l'utilise**

Tous les utilisateurs de l'espace.

**Ce que vous y trouvez**

Une liste de notifications avec titre, description, date, un lien « Consulter » vers la page concernée et le bouton « Marquer comme lue » (ou la mention « Lue »). Le compteur de non lues apparaît sur la cloche. S'il n'y a rien : « Aucune nouvelle notification. »

**Pas à pas**

1. Cliquez sur la cloche, puis sur « Consulter les notifications ».
2. Cliquez sur « Consulter » pour ouvrir l'élément concerné.
3. Cliquez sur « Marquer comme lue ».

**Exemple concret**

Après la création du compte de Fatoumata Keïta, Mariam Diallo voit la notification correspondante, clique sur « Consulter » pour ouvrir sa fiche, puis la marque comme lue. Le compteur de la cloche diminue d'une unité.

**Règles et points d'attention**

- Les notifications sont produites par des actions locales de la simulation. Aucun courriel ni message externe n'est envoyé, même si la préférence de notification est cochée.
- Elles ne sont pas conservées après rechargement.

---

## Glossaire

- **Activité** : action concrète planifiée, avec un responsable, des dates et un budget. Dans le cadre logique, dernier niveau de la chaîne.
- **Agrégation** : manière de combiner les mesures de plusieurs périodes (dernière valeur, somme, moyenne, rapport des sommes).
- **Archivé** : état d'un dossier conservé mais plus utilisable. Rien n'est supprimé.
- **Axe** : grand domaine regroupant des composantes. Premier niveau facultatif de la structure du projet (A1, A2).
- **Baseline (valeur de référence)** : valeur de départ d'un indicateur, avant l'action.
- **Bénéficiaire unique** : personne, ménage ou groupement compté une seule fois, quel que soit le nombre de services reçus.
- **Cadre logique** : tableau qui relie les activités aux produits, résultats, effets et impact attendus, avec hypothèses et sources de vérification.
- **Cible** : valeur à atteindre. La cible globale vise la fin du projet, les cibles intermédiaires sont des étapes datées.
- **Composante** : grand bloc à financer, rattaché à un axe (C1.1).
- **Contribution** : lien supplémentaire, justifié, entre un élément du cadre logique et un changement d'une autre branche.
- **Criticité** : note d'un risque, égale à la probabilité multipliée par l'impact (de 1 à 25).
- **Désagrégation** : ventilation d'une mesure selon une dimension (sexe, zone, âge).
- **Déclaré** : se dit d'un avancement ou d'une dépense saisis par l'équipe mais pas encore validés.
- **Effet** : changement de situation ou de pratique attendu à moyen terme.
- **Enveloppe** : budget alloué à un axe, une composante ou une sous-composante. Les activités rattachées ne peuvent pas la dépasser.
- **Engagement** : dans la gestion budgétaire, somme réservée pour une dépense décidée mais pas encore payée. Ce terme appartient au menu « Budget et finances », traité séparément. Dans ce guide, on parle seulement de dépenses déclarées.
- **Hypothèse** : condition extérieure qui doit être vraie pour que le lien entre deux niveaux fonctionne.
- **Impact** : changement durable visé à long terme, racine du cadre logique.
- **Indicateur** : mesure qui permet de savoir si un changement attendu a eu lieu.
- **Jalon** : repère daté important dans une activité. Un **livrable** est un produit attendu à une date donnée.
- **Mesure** : valeur d'un indicateur pour une période donnée, validée avant d'être comptée.
- **Périmètre** : élément de structure choisi pour restreindre un rapport à une branche du budget.
- **Produit** : bien ou service livré par les activités (par exemple 1 200 agriculteurs formés).
- **Programme** : ensemble de projets regroupés autour d'une ambition et d'une période communes.
- **Référentiel** : liste de valeurs communes (pays, partenaires, unités) utilisée dans les formulaires.
- **Résultat** : changement concret obtenu grâce aux produits.
- **Révision** : nouvelle version modifiable créée à partir d'une version approuvée du cadre logique.
- **Sous-composante** : ligne de détail d'une composante (S1.1.1).
- **Source de vérification** : preuve ou document qui permettra de constater qu'un changement a eu lieu.
- **Structure** : découpage du budget d'un projet en axes, composantes et sous-composantes.
- **Théorie du changement** : explication de la manière dont les actions produisent les changements attendus.
- **Tenant (organisation)** : espace propre à une organisation, isolé de ceux des autres.
- **Validation** : décision d'un responsable qui rend une mesure ou une réalisation officielle.
