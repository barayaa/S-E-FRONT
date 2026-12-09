# Partie A. La console d'administration BINOV

Ce guide présente la console réservée aux équipes BINOV. Elle sert à accueillir les organisations clientes, leur vendre une licence, préparer leur espace de travail et suivre leur vie administrative. Elle est distincte de l'espace client, où les organisations utilisent ensuite les modules.

## Avant de commencer : une application de démonstration

L'application fonctionne aujourd'hui avec des données en mémoire. Il n'existe pas encore de serveur (backend) :

- Les données de départ sont fictives (48 organisations d'exemple, des licences, des opérations de préparation).
- Tout ce que vous créez ou modifiez est conservé tant que la page reste ouverte. Un rechargement du navigateur remet tout à zéro.
- Aucun courriel n'est envoyé, aucune base de données client n'est réellement créée, aucun mot de passe n'est vérifié.
- Les règles décrites ici (statuts, conditions, blocages) sont bien appliquées par l'application. Les valeurs précises (par exemple 7 jours de validité d'invitation) sont provisoires et seront confirmées avec le futur serveur.

## Scénario utilisé dans les exemples

BINOV accueille une nouvelle cliente, l'Association Jigiya Développement : une ONG malienne dont le siège est à Kayes. Son contact est Mariam Diallo, directrice (mariam.diallo@exemple.invalid). Elle prend une licence d'un an avec les quatre modules de base et deux compléments :

- M01 Projets et programmes
- M02 Cadre logique et théorie du changement
- M03 Gestion des indicateurs
- M05 Suivi de l'exécution
- M06 Analyse et tableaux de bord avancés
- M09 Gestion des risques et incidents

Côté BINOV, Aïcha Moussa, Super administratrice, conduit l'ouverture. Nous sommes le 3 décembre 2026.

Les noms de modules ci-dessus sont ceux du catalogue de l'application.

---

## Connexion et choix de l'espace

**À quoi sert ce menu**
La page de connexion est la porte d'entrée de la plateforme. Elle permet de choisir entre l'espace d'administration BINOV et l'espace d'une organisation cliente. Cette partie du guide décrit uniquement l'administration BINOV.

**Qui l'utilise**
Tous les membres de l'équipe BINOV, ainsi que les clients qui choisissent « Mon organisation ».

**Ce que vous y trouvez**
- Le choix de l'espace de travail : « Administration BINOV » ou « Mon organisation ».
- Le champ « Adresse e-mail professionnelle ».
- Le champ « Mot de passe », avec un bouton pour afficher ou masquer la saisie.
- Le lien « Mot de passe oublié ? » et le bouton « Se connecter ».

**Pas à pas**
1. Ouvrez la page de connexion.
2. Choisissez « Administration BINOV ».
3. Saisissez une adresse électronique valide et un mot de passe quelconque non vide.
4. Cliquez sur « Se connecter ». Après une courte attente, le tableau de bord s'ouvre.

**Exemple concret**
Le 3 décembre 2026, Aïcha Moussa saisit aicha.moussa@binov.invalid et un mot de passe de test. Elle garde « Administration BINOV » et arrive sur le tableau de bord. Dans le menu Utilisateurs BINOV, elle apparaît avec la mention « (vous) ».

**Règles et points d'attention**
- Aucun mot de passe n'est vérifié ni conservé. Le champ sert seulement à simuler la connexion.
- La connexion ne change pas l'utilisateur BINOV courant : la console fonctionne toujours au nom d'Aïcha Moussa.
- « Mot de passe oublié ? » demande une adresse, puis affiche que la récupération par courriel sera bientôt disponible. Rien n'est envoyé.
- Un client qui ouvre un lien d'invitation arrive sur une page distincte de la console (voir le menu Invitations).
- Une session client ne donne pas accès à la console BINOV.

---

## Tableau de bord

**À quoi sert ce menu**
Le tableau de bord donne une vue d'ensemble de la plateforme dès l'ouverture : combien d'organisations, combien de licences, quelles opérations demandent votre attention. C'est le point de départ de la journée.

**Qui l'utilise**
Toute l'équipe BINOV.

**Ce que vous y trouvez**
- Quatre indicateurs : « Organisations clientes », « Organisations actives », « Licences actives » et « Provisionnements en cours ».
- Le graphique « Évolution des organisations », avec les boutons « 6 mois » et « 3 mois ».
- Le panneau « À votre attention » : licences à renouveler, provisionnements interrompus, nombre de modules référencés.
- Le tableau « Organisations récentes » (cinq dernières) avec le lien « Tout voir ».
- Le panneau « Activité récente ».
- Le bouton « Actualiser ».

**Pas à pas**
1. Lisez les quatre indicateurs en haut de page.
2. Regardez « À votre attention » et cliquez sur une alerte pour ouvrir la liste ou le dossier concerné.
3. Cliquez sur une organisation récente pour ouvrir sa fiche.
4. Cliquez sur « Actualiser » pour relire les données.

**Exemple concret**
Le 3 décembre 2026, avant de créer le dossier de Jigiya, Aïcha note le nombre d'organisations (48 au départ dans la démonstration). Une fois le dossier enregistré, elle clique sur « Actualiser » : le total passe à 49 et « Association Jigiya Développement » apparaît en tête de « Organisations récentes », avec le statut « En préparation ».

**Règles et points d'attention**
- Les chiffres sont calculés à partir des mêmes données que les autres menus : ils bougent dès qu'une organisation, une licence ou une préparation change.
- L'alerte « licences à renouveler » compte les licences qui arrivent à échéance dans les 30 jours.
- Le tableau de bord ne permet aucune action sur les données : il ouvre les autres menus.
- Le lien « Journal d'audit · à venir » dans « Activité récente » porte encore la mention « à venir », alors que le journal d'audit existe bien dans le menu.

---

## Organisations

**À quoi sert ce menu**
C'est le répertoire de tous les clients de BINOV. Il permet de créer un dossier, de suivre son avancement et de gérer son cycle de vie. Un dossier réunit quatre états suivis séparément : l'organisation, la licence, l'environnement et l'invitation de l'administrateur.

**Qui l'utilise**
Surtout l'Administrateur commercial et le Super administrateur. L'Opérateur technique et le Support lecture seule peuvent consulter.

Ce menu se compose de quatre sous-écrans : la liste, la création, la fiche, puis l'assistant d'ouverture et le cycle de vie (traités plus bas).

### Organisations : la liste

**À quoi sert ce sous-écran**
Il affiche toutes les organisations clientes, les plus récentes en premier.

**Ce que vous y trouvez**
- Le bouton « Nouvelle organisation » et le bouton « Actualiser ».
- La recherche « Rechercher une organisation » (nom, sigle ou identifiant, sans tenir compte des accents ni des majuscules).
- Les filtres « Statut administratif », « Type d'organisation » et « État de licence », et le bouton « Réinitialiser ».
- Les colonnes : Organisation, Type, Statut, Licence, Modules attribués, Création, Actions.
- Dix lignes par page.
- Le menu « Actions » de chaque ligne : « Consulter », « Modifier les informations », « Consulter le provisionnement », « Consulter la licence » ou « Préparer une licence », « Suspendre l'organisation » ou « Réactiver l'organisation » selon le statut, « Gérer le cycle de vie » (ou « Consulter l'archive »), « Poursuivre l'ouverture » pour un dossier en préparation.

**Pas à pas**
1. Ouvrez « Organisations ».
2. Tapez un nom ou un identifiant, ou combinez les filtres.
3. Cliquez sur le nom pour ouvrir la fiche, ou sur « Actions » pour une opération rapide.

**Exemple concret**
Aïcha tape « jigiya » dans la recherche : l'organisation ORG-049 apparaît. Elle filtre ensuite sur le statut « En préparation » pour voir tous les dossiers dont l'ouverture n'est pas terminée.

**Règles et points d'attention**
- Un dossier archivé reste dans la liste (il est compté à part) mais ne propose plus « Modifier les informations ».
- Les actions « Suspendre » et « Réactiver » ouvrent seulement la confirmation dans la fiche : rien n'est modifié avant votre validation.

### Organisations : la création

**Ce que vous y trouvez**
Le bouton « Nouvelle organisation » ouvre un formulaire avec le rappel des quatre étapes d'ouverture (Informations générales, Licence et modules, Provisionnement, Invitation et activation). Seule la première est enregistrée ici.
- « Identité et coordonnées » : « Dénomination de l'organisation » (obligatoire), « Sigle », « Type d'organisation » (obligatoire : ONG, Association, Fondation, Institution publique, Programme, Autre), « Pays » (obligatoire), « Ville », « Adresse », « Adresse électronique professionnelle » (obligatoire), « Téléphone de l'organisation », « Site web ».
- « Contact principal » : « Nom et prénom » (obligatoire), « Fonction », « Adresse électronique du contact » (obligatoire), « Téléphone du contact ».
- Les boutons « Annuler » et « Enregistrer et continuer ».

**Pas à pas**
1. Cliquez sur « Nouvelle organisation ».
2. Remplissez les champs marqués d'un astérisque, puis les champs facultatifs utiles.
3. Cliquez sur « Enregistrer et continuer ».
4. L'assistant d'ouverture s'ouvre directement.

**Exemple concret**
Aïcha saisit : dénomination « Association Jigiya Développement », sigle « Jigiya », type « ONG », pays « Mali », ville « Kayes », adresse électronique « contact@jigiya.exemple.invalid ». Contact : « Mariam Diallo », fonction « Directrice », « mariam.diallo@exemple.invalid ». Le dossier ORG-049 est créé avec le statut « En préparation ».

**Règles et points d'attention**
- L'identifiant (ORG-049, puis ORG-050, etc.) est généré automatiquement.
- Le téléphone doit contenir de 7 à 20 chiffres (espaces, +, tirets et parenthèses acceptés). Le site web doit commencer par http:// ou https://.
- Les adresses électroniques doivent être valides (254 caractères au maximum).
- Aucune vérification de doublon sur le nom n'est faite : contrôlez le répertoire avant de créer.
- Créer un dossier n'active rien : ni licence, ni environnement, ni compte. Le contact principal n'est pas un compte.

### Organisations : la fiche

**À quoi sert ce sous-écran**
La fiche est le dossier complet d'une organisation. Un bandeau d'état et des sections permettent de passer d'un aspect à l'autre.

**Ce que vous y trouvez**
- En tête : le nom, l'identifiant, le statut, et les boutons « Poursuivre l'ouverture » (dossier en préparation), « Modifier les informations » et « Gérer le cycle de vie ».
- Huit sections : « Vue d'ensemble », « Informations générales », « Licence », « Modules », « Provisionnement », « Administrateurs », « Cycle de vie », « Historique ».
- La vue d'ensemble montre les quatre états (organisation, licence, environnement, invitation administrateur), le nombre de modules attribués, les prochaines étapes et les trois dernières opérations.

**Pas à pas**
1. Ouvrez la fiche depuis la liste.
2. Choisissez une section.
3. Utilisez les boutons de la section (par exemple « Consulter la licence » ou « Consulter l'opération ») pour aller au menu concerné.

**Exemple concret**
Dans la fiche de Jigiya, la section « Modules » affiche 6 modules attribués avec la mention « Activation en attente » tant que l'environnement n'est pas prêt, puis « Attribué » une fois l'environnement prêt.

**Règles et points d'attention**
- Les modules ne se modifient pas ici : ils se gèrent dans la licence.
- Les informations générales ne permettent pas de changer les statuts (cycle de vie, licence, environnement, invitation).
- Un dossier archivé est consultable, mais fermé à la modification jusqu'à sa restauration.
- Si vous quittez la fiche avec une saisie non enregistrée, une confirmation vous est demandée.

### Organisations : l'assistant d'ouverture

**À quoi sert ce sous-écran**
L'assistant guide la mise en service d'un nouveau client en quatre étapes, dans l'ordre. Il est accessible par « Poursuivre l'ouverture » et reprend là où le dossier s'était arrêté.

**Ce que vous y trouvez**
Les quatre étapes affichées en haut : « Informations générales », « Licence et modules », « Préparation », « Invitation et activation ». Chaque action demande une confirmation, parfois avec un motif.

**Pas à pas**
1. Informations générales : déjà enregistrées (un lien permet de les modifier).
2. Licence et modules : renseignez les dates et les modules, enregistrez le brouillon, puis consultez le récapitulatif.
3. Préparation : cliquez sur « Émettre la licence » (motif obligatoire), puis « Demander la préparation », puis « Confirmer la préparation ».
4. Invitation et activation : confirmez le nom et l'adresse de l'administrateur, invitez-le, attendez qu'il configure son compte, puis cliquez sur « Activer l'organisation ».

**Exemple concret**
Aïcha crée la licence de Jigiya du 3 décembre 2026 au 2 décembre 2027 avec les six modules. À l'étape « Préparation », elle émet la licence avec le motif « Contrat annuel signé avec l'Association Jigiya Développement », demande la préparation, puis la confirme. À l'étape 4, elle invite Mariam Diallo. Quand Mariam a configuré son compte, Aïcha clique sur « Activer l'organisation ».

**Règles et points d'attention**
- Seul un dossier « En préparation » peut poursuivre son ouverture. Un dossier actif affiche « L'organisation est ouverte ». Un dossier suspendu ou archivé est bloqué.
- Une licence émise et actuellement valide est nécessaire avant de demander la préparation. Une licence à venir (début dans le futur), suspendue ou expirée ne suffit pas.
- L'invitation exige un environnement prêt. Une seule invitation par organisation depuis l'assistant.
- L'activation exige trois conditions, affichées avec une coche : licence actuellement valide, environnement prêt, invitation acceptée.
- L'acceptation de l'invitation ne se fait plus à la place du client : le bouton « Ouvrir le parcours invité » ouvre la page où le destinataire configure lui-même son compte.
- Si le dossier a changé entre-temps (par exemple modifié dans un autre onglet), la confirmation est refusée avec le message « Le dossier a changé. Actualisez le parcours avant de réessayer. »

### Organisations : le cycle de vie

**À quoi sert ce sous-écran**
La section « Cycle de vie » de la fiche gère l'accès d'une organisation après son ouverture : suspendre, réactiver, archiver, restaurer. Rien n'est jamais supprimé : comptes, données et historiques sont conservés.

**Ce que vous y trouvez**
- « Situation administrative » : statut, licence, environnement, invitation, dernière décision et son motif.
- « Gérer l'accès de l'organisation » : les boutons « Suspendre l'organisation », « Réactiver l'organisation » ou « Restaurer le dossier » selon le statut, et des liens vers la licence.
- « Archivage du dossier » avec le bouton « Archiver le dossier » (dossiers en préparation ou suspendus).
- « Décisions sur le cycle de vie » : l'historique des changements de statut.

**Pas à pas**
1. Ouvrez la fiche, section « Cycle de vie ».
2. Cliquez sur l'action voulue.
3. Dans la zone de confirmation, saisissez le « Motif administratif » (1 à 500 caractères). Pour l'archivage, saisissez aussi l'identifiant de l'organisation.
4. Cliquez sur « Confirmer ».

**Exemple concret**
Imaginons qu'en 2027 Jigiya cesse son abonnement. Aïcha suspend l'organisation (motif « Fin de collaboration, abonnement non renouvelé »). Elle suspend ensuite la licence depuis la fiche licence. Puis elle clique sur « Archiver le dossier », saisit ORG-049 et confirme. Plus tard, « Restaurer le dossier » remet le dossier à l'état « Suspendue », sans réactiver l'accès.

**Règles et points d'attention**
- Suspendre : seulement une organisation « Active ». La licence n'est pas suspendue automatiquement.
- Réactiver : seulement une organisation « Suspendue », avec environnement prêt, administrateur principal ayant accepté l'invitation et configuré son compte, et licence valide. Un renouvellement de licence ne réactive pas l'organisation.
- Archiver : seulement depuis « En préparation » ou « Suspendue », sans préparation en cours, sans licence active, à échéance ou à venir (suspendez-la d'abord), sans invitation encore valable en attente (révoquez-la d'abord), avec l'identifiant saisi exactement.
- Restaurer : seulement une organisation « Archivée ». Le dossier retrouve son état d'avant l'archivage (« En préparation » ou « Suspendue »).
- Les conditions non remplies sont listées sous le bouton, qui reste grisé.
- L'activation initiale ne se fait pas ici : elle passe par l'assistant ou le menu Invitations.
- Un client n'est pas coupé en temps réel dans la démonstration. La suspension est prise en compte à sa prochaine entrée dans son espace.

---

## Licences

**À quoi sert ce menu**
Une licence décrit ce que le client a souscrit : une période de validité et une liste de modules. Ce menu permet de préparer une licence, de l'émettre, de la suspendre, de la prolonger. Il ne gère ni tarifs ni paiements.

**Qui l'utilise**
L'Administrateur commercial et le Super administrateur. Les autres rôles consultent.

**Ce que vous y trouvez**
- La liste : recherche « Référence ou organisation », filtres « État de la licence » et « Organisation », bouton « Nouvelle licence ». Colonnes : Licence / Organisation, État, Période de validité, Échéance, Modules prévus, Action. Dix lignes par page. Un bandeau signale les licences à échéance sous 30 jours.
- Les états : « Brouillon », « À venir », « Active », « À échéance », « Suspendue », « Expirée ».
- Le formulaire : « Organisation cliente », « Date de début », « Date d'expiration incluse », les quatre modules de base (inclus d'office), les compléments à cocher, le bouton « Ajouter les prérequis manquants », « Notes commerciales », « Enregistrer le brouillon ».
- La fiche : sections « Vue d'ensemble », « Modules et dépendances », « Historique ». Boutons « Modifier la licence », « Émettre / activer la licence », « Renouveler / prolonger », « Suspendre la licence », « Réactiver la licence ».

**Pas à pas**
1. Cliquez sur « Nouvelle licence » (ou « Préparer une licence » depuis la fiche d'une organisation).
2. Choisissez l'organisation et les deux dates.
3. Cochez les compléments, puis cliquez sur « Enregistrer le brouillon ».
4. Sur la fiche, cliquez sur « Émettre / activer la licence », saisissez un motif et confirmez.

**Exemple concret**
Pour Jigiya, Aïcha choisit ORG-049, début le 3 décembre 2026, fin le 2 décembre 2027 : le formulaire annonce « 365 jours, dates incluses ». Les modules M01, M02, M03 et M05 sont déjà inclus. Elle coche M06 et M09, enregistre le brouillon (état « Brouillon »), puis l'émet avec le motif « Contrat annuel signé ». L'état devient « Active ».

**Règles et points d'attention**
- Une seule licence par organisation, et l'organisation ne peut plus être changée ensuite.
- Le socle de quatre modules de base est obligatoire. Un module qui en exige un autre impose de l'ajouter à la sélection.
- La date de fin ne peut pas précéder la date de début. Les notes sont limitées à 3 000 caractères.
- Choisissez une date de début au plus tard égale à aujourd'hui : une licence « À venir » n'est pas considérée comme valide pour préparer l'environnement ni inviter.
- Émettre : seulement un brouillon, période non terminée. Suspendre : seulement une licence émise et non expirée. Réactiver : seulement une licence suspendue non expirée. Prolonger : la nouvelle échéance doit être postérieure à l'ancienne et non passée.
- Chaque opération et chaque modification d'une licence émise exigent un motif de 1 à 500 caractères.
- Une licence expirée doit d'abord être prolongée avant d'être réactivée. Prolonger ne lève pas une suspension.
- Pour un dossier archivé, la licence reste consultable mais n'est plus modifiable.
- Suspendre une licence ne suspend pas l'organisation, et inversement.

---

## Catalogue des modules

**À quoi sert ce menu**
Le catalogue est la liste de référence des capacités du produit (les modules). Il indique, pour chacun, sa description, sa version, son état et ses prérequis. C'est le catalogue qui alimente le choix des modules dans les licences.

**Qui l'utilise**
L'Administrateur commercial et le Super administrateur gèrent le catalogue. Les autres consultent.

**Ce que vous y trouvez**
- Deux groupes de cartes : modules de base (M01, M02, M03, M05) et compléments (M04, M06, M07, M08, M09, M10).
- La recherche (code, nom ou fonctionnalité) et les filtres « Catégorie », « Développement », « Publication commerciale », « Disponibilité technique ».
- Le bouton « Nouveau module ».
- Sur chaque carte : code, description, deux fonctionnalités, états, prérequis obligatoires.
- La fiche d'un module : « Vue d'ensemble », « Version et disponibilité », « Dépendances », « Permissions », « Historique ».
- Le formulaire : « Code fonctionnel », « Version déclarée », « Nom du module », « Catégorie », « Icône », « Description », « Objectifs », « Fonctionnalités principales », prérequis (« Module requis », « Version minimale ») et interactions facultatives, bouton « Déclarer le module ».

**Pas à pas**
1. Ouvrez le catalogue et filtrez au besoin.
2. Cliquez sur un module pour lire sa fiche.
3. Pour ajouter une capacité : « Nouveau module », remplissez l'identité, les prérequis éventuels, puis « Déclarer le module ».

**Exemple concret**
Avant de vendre M06 et M09 à Jigiya, Aïcha ouvre leurs fiches. Elle vérifie, dans « Version et disponibilité », qu'ils sont bien publiés commercialement. Elle consulte aussi « Dépendances » : aucun prérequis obligatoire n'est renseigné pour ces deux compléments.

**Règles et points d'attention**
- Trois états distincts : développement (Déclaré, Développé, Testé), disponibilité technique (Non disponible, Disponible à valider, Disponible et validé) et publication commerciale (Non publié, Publié, Retiré). Ils sont en lecture seule : aucun bouton ne les fait évoluer.
- Dans la démonstration, les dix modules sont considérés comme disponibles et publiés commercialement pour pouvoir tester les licences. Aucune interface métier M01 à M10 n'est encore livrée : les versions 0.1.0 sont seulement déclarées.
- Le code (2 à 20 caractères, une lettre en premier) est unique et ne peut plus être modifié après enregistrement. Les modules de base d'origine ne peuvent pas changer de catégorie.
- Le nom est limité à 120 caractères, la description et les objectifs à 2 000, avec 1 à 20 fonctionnalités. La version s'écrit x.y.z.
- Les prérequis enregistrés restent des « propositions à valider ». Sont refusés : un module qui dépend de lui-même, un doublon, un cycle, un module de base qui dépend d'un complément, une version minimale supérieure à la version du module requis.
- Une offre commerciale n'est pas une dépendance technique.

---

## Provisionnement

**À quoi sert ce menu**
Le provisionnement est la préparation de l'environnement dédié d'une organisation : l'espace isolé où ses données seront stockées. Ce menu permet de demander cette préparation, de suivre ses étapes, de signaler un échec et de relancer.

**Qui l'utilise**
L'Opérateur technique et le Super administrateur lancent et relancent. Les autres consultent.

**Ce que vous y trouvez**
- Le registre « Opérations de préparation » : compteurs « en cours » et « en échec », recherche « Organisation ou référence d'opération », filtre « État de préparation » (En cours, En échec, Prêt), pourcentage de progression, douze lignes par page.
- Le bouton « Nouvelle préparation » : choix de l'« Organisation » et « Motif de la demande ».
- La fiche d'une opération : cinq étapes (Contrôles préalables, Environnement dédié, Migrations du schéma, Initialisation, Contrôle de disponibilité), tentative, erreur éventuelle avec référence, « Repères de l'opération », « Historique de préparation ».
- Les boutons « Demander la préparation », « Confirmer l'étape », « Signaler un échec », « Relancer l'opération ».

**Pas à pas**
1. Cliquez sur « Nouvelle préparation », choisissez l'organisation, saisissez un motif, puis validez et confirmez.
2. Sur la fiche de l'opération, cliquez sur « Confirmer l'étape » à chaque étape terminée (avec un motif).
3. En cas de problème, cliquez sur « Signaler un échec », choisissez la catégorie d'erreur et saisissez un motif.
4. Pour reprendre, cliquez sur « Relancer l'opération ».

**Exemple concret**
Aïcha demande la préparation de Jigiya avec le motif « Ouverture de l'espace de l'Association Jigiya Développement ». L'opération démarre à l'étape « Contrôles préalables ». Elle confirme les étapes une à une. À la dernière, l'état passe à « Prêt » et l'environnement de Jigiya est disponible : la fiche indique « La préparation est terminée. L'invitation et l'activation restent des opérations distinctes. »

**Règles et points d'attention**
- Seules les organisations « En préparation », sans préparation déjà demandée, peuvent être choisies. Il n'existe qu'une opération par organisation.
- Demander, poursuivre ou relancer exige une licence émise et actuellement valide. Signaler un échec reste possible même si la licence n'est plus valide.
- La relance n'est possible que pour une opération « En échec » et reprend à la première étape non terminée.
- Chaque confirmation exige un motif de 1 à 500 caractères. La catégorie d'erreur doit correspondre à l'étape en cours.
- Le pourcentage indique la part d'étapes terminées, pas un travail mesuré.
- Dans la démonstration, c'est vous qui confirmez les étapes. Avec le futur serveur, la progression sera automatique.
- Aucune donnée technique sensible (hôte, mot de passe, script) n'est affichée. « Prêt » ne signifie pas « organisation activée ».

---

## Invitations

**À quoi sert ce menu**
Une invitation permet de désigner l'administrateur principal d'une organisation cliente. C'est lui qui configure ensuite son compte et gère son espace. Ce menu suit les invitations jusqu'à l'activation de l'organisation.

**Qui l'utilise**
L'Administrateur commercial et le Super administrateur.

**Ce que vous y trouvez**
- La liste « Administrateurs principaux » : recherche, filtre « État de l'invitation » (En attente, Acceptée, Expirée, Révoquée), colonnes Organisation, Administrateur invité, État, Expiration. Bouton « Nouvelle invitation ».
- Le formulaire « Inviter l'administrateur » : « Organisation », « Nom de l'administrateur », « Adresse électronique », « Motif administratif ».
- Le dossier d'invitation : destinataire, dates, boutons « Renvoyer l'invitation », « Révoquer », « Ouvrir le parcours invité », « Activer l'organisation », historique.

**Pas à pas**
1. Cliquez sur « Nouvelle invitation ».
2. Choisissez l'organisation (seules celles dont l'environnement est prêt apparaissent). Le contact principal est proposé comme destinataire.
3. Vérifiez le nom et l'adresse, saisissez le motif, confirmez.
4. Le destinataire configure son compte (nom, fonction, téléphone, mot de passe d'au moins 12 caractères, confirmation) sur sa page dédiée. Cette page est ouverte par « Ouvrir le parcours invité ».
5. Une fois l'invitation « Acceptée », ouvrez le dossier et cliquez sur « Activer l'organisation », avec un motif.

**Exemple concret**
L'environnement de Jigiya est prêt. Aïcha invite « Mariam Diallo », mariam.diallo@exemple.invalid, avec le motif « Désignation de la directrice comme administratrice principale ». Mariam a sept jours pour répondre, donc jusqu'au 10 décembre 2026. Elle renseigne son profil le 4 décembre. Aïcha ouvre alors le dossier et active l'organisation : le statut passe à « Active ».

**Règles et points d'attention**
- Créer ou renvoyer exige : organisation « En préparation », environnement prêt, licence émise et actuellement valide.
- La validité est de 7 jours. Le réglage de durée dans « Paramètres » n'est pas encore appliqué.
- Renvoyer renouvelle l'échéance et rend l'ancien lien inutilisable. Révoquer reste possible pour une invitation en attente ou expirée, même si la licence a expiré.
- Une invitation acceptée ne peut plus être renvoyée ni révoquée.
- Accepter ne suffit pas : l'activation par BINOV reste une étape séparée. Elle exige invitation acceptée et compte configuré, environnement prêt, licence valide.
- Les mots de passe ne sont ni conservés ni affichés. Le lien d'invitation n'est qu'une référence de navigation : il ne fonctionne que dans la même session de l'application.
- Un dossier archivé ne peut plus être modifié.

---

## Utilisateurs BINOV

**À quoi sert ce menu**
Il gère l'équipe interne de BINOV : qui peut utiliser la console, avec quels rôles. Il est distinct des utilisateurs des organisations clientes. Aucun rôle BINOV ne donne un accès implicite aux données métier des clients.

**Qui l'utilise**
Tous peuvent consulter. Seul un Super administrateur actif peut inviter, modifier les rôles ou désactiver un compte.

**Ce que vous y trouvez**
- La liste : recherche (nom, email ou rôle), filtres « Statut » (Actif, Désactivé) et « Rôle », colonnes Utilisateur, Rôles, Statut, Dernière modification, Action. Boutons « Rôles et permissions » et « Inviter un utilisateur ».
- Le formulaire : « Nom complet », « Email professionnel », choix du rôle, « Enregistrer l'invitation ».
- La fiche : « Identité et rôles », « Historique des actions », « Permissions effectives », boutons « Modifier », « Modifier les rôles », « Désactiver le compte » ou « Réactiver le compte ».
- « Rôles et permissions » : quatre rôles (Super administrateur, Administrateur commercial, Opérateur technique, Support lecture seule) et une matrice en lecture seule.

**Pas à pas**
1. Cliquez sur « Inviter un utilisateur ».
2. Saisissez le nom et l'email, cochez au moins un rôle, enregistrez.
3. Pour changer les rôles ou le statut, ouvrez la fiche, cliquez sur l'action, saisissez le motif et confirmez.

**Exemple concret**
Aïcha Moussa, Super administratrice, ajoute un collègue fictif, « Ibrahim Traoré », ibrahim.traore@binov.invalid, avec le rôle « Opérateur technique » pour suivre les préparations d'environnements. Il peut ensuite lancer et relancer le provisionnement, mais ne peut pas émettre de licence.

**Règles et points d'attention**
- Le nom compte de 2 à 120 caractères, l'email doit être valide et unique.
- Un utilisateur garde toujours au moins un rôle.
- Le dernier Super administrateur actif ne peut être ni désactivé ni privé de son rôle.
- Les changements de rôle et de statut exigent un motif de 1 à 500 caractères, et un changement réel.
- L'invitation n'envoie aucun courriel et ne définit aucun mot de passe.
- Aucune suppression de compte n'existe : on désactive.

---

## Journal d'audit

**À quoi sert ce menu**
Le journal rassemble, en lecture seule, les opérations faites dans la console : création de dossier, licence émise, invitation renvoyée, rôle modifié, etc. Il répond à la question « qui a fait quoi, et quand ? ».

**Qui l'utilise**
Super administrateur, Administrateur commercial, Opérateur technique et Support lecture seule (permission de consultation de l'audit).

**Ce que vous y trouvez**
- La recherche « Événement, objet ou acteur ».
- Les filtres « Catégorie » (Organisations, Cycle de vie, Licences, Catalogue, Provisionnement, Invitations, Utilisateurs BINOV, Paramètres), « Acteur », « Du » et « Au ».
- Le tableau : Date (avec tri), Catégorie, Événement, Acteur, Détail.
- Le panneau « Détail de l'événement », avec le tableau « Avant / après » et « Ouvrir l'objet concerné ».
- Les boutons « Actualiser » et « Exporter en CSV ».

**Pas à pas**
1. Ouvrez le journal.
2. Filtrez par catégorie, acteur ou période.
3. Cliquez sur « Détail » sur une ligne.
4. Cliquez sur « Exporter en CSV » pour télécharger la sélection.

**Exemple concret**
Aïcha choisit la catégorie « Licences » et la période du 3 au 3 décembre 2026. Elle retrouve l'émission de la licence de Jigiya, ouvre le détail pour voir l'état avant (Brouillon) et après (Émise), puis exporte la liste en CSV.

**Règles et points d'attention**
- Ce journal local n'est pas un audit serveur sécurisé. Il reprend les historiques déjà présents dans l'application et ne contient aucune donnée métier des clients.
- Certains événements ont l'acteur « Non enregistré » lorsque l'historique d'origine ne le précise pas.
- La date de début doit précéder la date de fin, sinon un message d'erreur s'affiche.
- Le fichier CSV contient la date en UTC, la catégorie, l'acteur, l'objet, l'événement et le détail. Il respecte les filtres en cours.
- Le nombre de lignes par page se règle dans « Paramètres ».
- Tout est remis à zéro au rechargement de la page.

---

## Notifications

**À quoi sert ce menu**
Il regroupe les alertes qui demandent votre attention : licences à renouveler, préparations en échec, invitations sans réponse, organisations suspendues. Les alertes sont calculées à partir des données existantes.

**Qui l'utilise**
Toute l'équipe BINOV.

**Ce que vous y trouvez**
- Trois groupes de gravité : « Critique », « À surveiller », « Information ».
- Pour chaque alerte : un titre, une description, un lien (par exemple « Ouvrir la licence », « Examiner l'opération », « Ouvrir l'invitation », « Ouvrir le dossier »).
- Les boutons « Marquer comme lue » ou « Marquer non lue », « Tout marquer comme lu » et « Actualiser ».
- Le compteur « non lue(s) sur ».

**Pas à pas**
1. Ouvrez Notifications.
2. Traitez d'abord les alertes « Critique ».
3. Cliquez sur le lien de l'alerte : elle est marquée comme lue.
4. Cliquez sur « Tout marquer comme lu » lorsque vous avez fini.

**Exemple concret**
Le 4 décembre 2026, Aïcha voit « Invitation en attente : Association Jigiya Développement » dans le groupe « Information », puis, après son acceptation, l'alerte disparaît. Une licence expirée apparaîtrait en « Critique ».

**Règles et points d'attention**
- Critique : licence expirée, provisionnement en échec. À surveiller : licence à échéance, invitation expirée, organisation suspendue. Information : provisionnement en cours, invitation en attente.
- Le seuil d'alerte de licence vient de « Paramètres » (30 jours par défaut).
- Les alertes d'information peuvent être masquées dans « Paramètres », rubrique « Mes préférences ».
- Une alerte disparaît quand la situation est réglée. L'état lu ou non lu n'est conservé qu'en mémoire.
- Aucun courriel de notification n'est envoyé.

---

## Paramètres

**À quoi sert ce menu**
Il regroupe les réglages de la plateforme, votre profil, vos préférences personnelles, et un tableau de supervision des environnements.

**Qui l'utilise**
Toute l'équipe BINOV pour le profil et les préférences. La permission de modifier les paramètres de la plateforme est prévue pour le Super administrateur, mais le formulaire n'est pas protégé par rôle dans la démonstration.

**Ce que vous y trouvez**
- « Paramètres généraux » : « Nom affiché du produit », « Fuseau horaire par défaut », « Format de date par défaut », « Langue » (Français, non modifiable), « Validité par défaut d'une invitation (jours) », « Seuil d'alerte d'échéance de licence (jours) ». Boutons « Annuler les modifications » et « Enregistrer ».
- « Mon profil » : « Nom complet », « Email professionnel », « Enregistrer le profil ».
- « Mes préférences » : « Lignes par page du journal d'audit » (10, 25 ou 50), case pour les alertes d'information.
- « Supervision des environnements » : tableau en lecture seule (Organisation, Statut, Environnement, Version du schéma, Mis à jour, Action « Consulter »).

**Pas à pas**
1. Modifiez le champ voulu.
2. Cliquez sur le bouton « Enregistrer » du bloc concerné.
3. Un message de confirmation s'affiche.

**Exemple concret**
Aïcha choisit le fuseau « Dakar (UTC) » et le format « jj/mm/aaaa ». Elle règle le seuil d'alerte de licence à 45 jours pour anticiper les renouvellements, puis enregistre. Les écrans qui utilisent ce réglage (journal d'audit, supervision des environnements) l'appliquent.

**Règles et points d'attention**
- Nom du produit : 2 à 60 caractères. Validité d'invitation : entier de 1 à 90. Seuil d'alerte : entier de 1 à 365.
- Le nom, le fuseau et le format de date s'appliquent à l'affichage. Le seuil d'alerte pilote les notifications. La validité d'invitation n'est pas encore appliquée (la durée reste de 7 jours).
- Chaque modification des paramètres généraux est inscrite dans le journal d'audit, catégorie « Paramètres ».
- Les préférences sont propres à votre session et perdues au rechargement.
- Si vous quittez la page avec des modifications non enregistrées, une confirmation vous est demandée.
- Le tableau de supervision ne permet aucune action : il renvoie vers le provisionnement de chaque organisation.

---

## Parcours complet d'ouverture d'une organisation cliente

1. Connexion : choisir « Administration BINOV » et se connecter.
2. Vérifier dans le Catalogue des modules que les modules à vendre sont publiés.
3. Organisations, « Nouvelle organisation » : saisir l'identité et le contact principal, puis « Enregistrer et continuer ». Le dossier est « En préparation ».
4. Assistant d'ouverture, étape « Licence et modules » : saisir les dates, cocher les compléments, « Enregistrer le brouillon ».
5. Étape « Préparation » : « Émettre la licence » avec un motif. La licence doit être valide aujourd'hui.
6. « Demander la préparation » : l'opération de provisionnement démarre.
7. Suivre les étapes dans le menu Provisionnement, puis « Confirmer la préparation ». L'environnement est « Prêt ».
8. Étape « Invitation et activation » : confirmer le nom et l'adresse de l'administrateur, puis « Inviter l'administrateur ».
9. Le destinataire configure son compte sur la page d'invitation. L'invitation passe à « Acceptée ».
10. « Activer l'organisation », avec un motif. Le statut devient « Active ».
11. Ensuite, suivre la vie du dossier : renouveler la licence, suspendre, réactiver, archiver si nécessaire.

Si une étape échoue ou si une condition manque, la raison s'affiche sous le bouton grisé. Corrigez la cause, puis reprenez : l'assistant retrouve l'état enregistré du dossier.

---

## Glossaire

**Organisation** : un client de BINOV (ONG, association, fondation, institution, programme). Son dossier suit quatre états : organisation (En préparation, Active, Suspendue, Archivée), licence, environnement et invitation.

**Licence** : le contrat de souscription d'une organisation. Elle fixe une période de validité (dates de début et de fin incluses) et la liste des modules. Une organisation a une seule licence.

**Module** : une capacité fonctionnelle du produit (par exemple M03 Gestion des indicateurs). Quatre modules de base sont inclus dans toute licence. Les autres sont des compléments.

**Environnement** : l'espace de données isolé et propre à chaque organisation. Il est « Non démarré », « En cours », « Prêt » ou « En échec ».

**Provisionnement** : la préparation de l'environnement d'une organisation, en cinq étapes, suivie et confirmée depuis la console.

**Invitation** : la demande envoyée à l'administrateur principal d'une organisation pour qu'il configure son compte. Elle est « En attente », « Acceptée », « Expirée » ou « Révoquée ». L'accepter n'active pas l'organisation.

**Rôle** : un ensemble de permissions attribué à un utilisateur BINOV (Super administrateur, Administrateur commercial, Opérateur technique, Support lecture seule). Il définit ce que la personne peut faire dans la console.
