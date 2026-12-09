# M03 — Gestion des indicateurs

## Tranche frontend

Étape 17 implémentée localement après le stepper M01, le 2 décembre 2026. En attente
de recette. Une application Angular, aucune dépendance ou API ajoutée. Tests et
navigateur reportés selon les instructions utilisateur. Aucune validation métier ou
sécurité de production revendiquée.

Routes sous `/tenant-workspace/modules/M03` : registre, `/nouveau`, `/:id/modifier`,
`/:id`. Sélecteur de projet partagé avec M01/M02. Registre avec recherche, filtres
nature/situation et pagination ; vue Performances. Fiche : performances, mesures,
définition/cibles et historique. Création/édition guidées en trois étapes.

## Modèle et source

`indicators/indicator.model.ts`, `.repository.ts`, `.store.ts` : port
INDICATOR_REPOSITORY et adaptateur mémoire central, par tenant/projet, fourni dans les
routes clientes. Le store ne présente que le contexte/acteur autorisé. Commandes avec
permission, contexte actif et révision attendue. Mode API refusé explicitement par
l’adaptateur ; pas de repli mémoire. Les futurs DTO/HTTP et chargements asynchrones
sont à harmoniser, sans transformer cette simulation en backend.

Les définitions, mesures et historiques ne sont pas dispersés dans les composants.
Aucune donnée initiale artificielle. Tout reste en mémoire, y compris les justificatifs,
et disparaît au rechargement. Les services n’ajoutent ni stockage serveur ni IndexedDB.
Les pages sont lazy ; les repositories communs M02/M03 restent au scope tenant afin
que les deux modules consultent les mêmes références et liens.

Les personnes, unités et classifications viennent de TenantAdministrationStore via
une projection M03, sans copie des référentiels ou adresses électroniques des personnes.
Un acteur autorisé à references.manage peut créer une première unité directement dans
l’éditeur ; elle est immédiatement ajoutée au référentiel canonique et n’est pas annulée
si l’on quitte ensuite l’indicateur. Les autres droits ne sont pas élargis implicitement.
Le contexte projet minimal expose sa période, pas son budget ou son équipe complète.

## Définitions, références et cibles

Code unique dans le projet, normalisé en majuscules, 2–30 caractères ; nom, définition,
nature, unité, classification facultative, fréquence, responsable, source et méthode.
Quatre natures : quantitatif, pourcentage, ratio, qualitatif. Unité de référentiel
obligatoire pour un quantitatif ; un pourcentage utilise `%`. Sources et méthodes sont
des descriptions, pas des formules exécutables. Aucun eval ou calcul de code arbitraire.

Référence et cible numériques peuvent être nulles : une absence n’est pas zéro. Les
références datées doivent avoir une date valide, au plus tard à la fin du projet.
Une référence antérieure au début du projet reste permise. Situation de référence/cible
textuelle pour le qualitatif. Sens attendu augmentation/diminution ; cible numérique
compatible avec ce sens. Pourcentage entre 0 et 100.

Cibles intermédiaires : dates uniques dans la période du projet, 60 maximum. Les
révisions de référence/date/cible/cibles intermédiaires demandent un motif et conservent
les valeurs avant/après dans un historique lisible. Il s’agit de versions tracées par
révision et historique, pas d’un workflow d’approbation séparé des cibles. La monotonie
des cibles intermédiaires et les validations contractuelles restent à définir.

Le code, la nature, l’unité et l’agrégation sont verrouillés dès qu’une mesure existe.
Les anciennes unités/classifications archivées peuvent être conservées ; la politique
d’archivage exhaustive des références utilisées entre modules reste à harmoniser.
Axes de désagrégation : 12 noms distincts maximum, catégories renseignées lors de la
mesure. Pas de données nominatives ni de registre bénéficiaire inventé.

## Mesures et contrôles

Saisie manuelle par période, source obligatoire, valeur numérique ou texte, numérateur/
dénominateur selon la nature, commentaire et justificatifs facultatifs. Période valide
et comprise dans le projet. Aucun chevauchement des périodes d’un même indicateur,
sauf la copie de correction de la même période. Ce choix conservateur est provisoire :
la fréquence indique une attente sans imposer aujourd’hui les frontières calendaires.
La politique de dates futures et les mesures simultanées par zone restent à valider.

Désagrégations facultatives : dimension définie sur l’indicateur, catégorie non vide,
valeur numérique, paire dimension/catégorie unique, 100 lignes maximum. Pourcentage
borné à 0–100. Ces valeurs ne sont pas automatiquement additionnées entre dimensions ;
ni cohérence des totaux, ni dédoublonnage de personnes ne sont supposés acquis.

Permissions M03.read pour la lecture ; create pour définitions/mesures/import, update
pour modification/soumission/correction ; validate pour approbation/retour ; export pour
les téléchargements CSV. Aucun octroi de droit basé uniquement sur un bouton masqué.
Les autorisations et périmètres finaux appartiendront au backend.

Cycle local d’une mesure : Brouillon → À valider → Validée, ou À corriger. Un brouillon
ou rejet peut être modifié, les autres contenus restent figés. Commentaire de transition
requis (5–1 000 caractères). Une mesure validée se corrige par un nouveau brouillon lié
à l’original et de même période. L’original reste officiel tant que la correction
n’est pas approuvée ; il devient Remplacée à cette approbation, sans perte d’historique.
Une seule correction ouverte à la fois. Pas de suppression silencieuse d’une valeur
validée, pas de double comptage des valeurs remplacées. Une éventuelle séparation
auteur/validateur et l’obligation de justificatif restent à valider.

## Calculs et performances

Seules les mesures Validées alimentent les performances. Brouillons, soumissions,
rejets et valeurs remplacées sont exclus. Périodes manquantes jamais remplacées par zéro.

- Quantitatif : dernière valeur, somme ou moyenne simple des périodes, au choix.
- Pourcentage : mesure = numérateur / dénominateur × 100 ; dénominateur > 0,
  numérateur entre 0 et dénominateur. Agrégation dernière valeur ou rapport pondéré
  des sommes numérateur/dénominateur, jamais moyenne automatique des pourcentages.
- Ratio : même rapport, sans multiplication par 100 ; dernière valeur ou rapport des sommes.
- Qualitatif : dernière observation textuelle validée, sans taux numérique artificiel.

Le progrès affiché est `(réalisation - référence) / (cible - référence) × 100`, avec
sens et cible contrôlés à la déclaration. Il représente le progrès depuis la référence,
pas un avancement physique universel. Référence/cible absentes ou identiques : taux non
calculable. Pas de plafonnement arbitraire à 100 % ; les écarts restent visibles.
Les nombres non finis sont refusés ou rendus non calculables, jamais transformés en zéro.
Les arrondis d’affichage n’altèrent pas les nombres enregistrés.

Graphique SVG des agrégats validés au fil des dates, avec ligne de cible et tableau
accessible des points. La vue Performances et la fiche utilisent les mêmes fonctions.
Écart à la cible affiché en unités. Alertes à la consultation : absence de réalisation
validée et cible intermédiaire/global échue non atteinte. Pas de notification programmée,
de score qualitatif inventé ni d’alerte envoyée par un serveur.

## Import, export et justificatifs

CSV UTF-8, séparateur point-virgule, dates ISO : debut;fin;valeur;numerateur;
denominateur;texte;source;notes. Colonnes debut/fin/source requises ; autres selon la
nature. Décimales à point ou virgule, guillemets et champs multilignes pris en charge.
Modèle téléchargeable sans ligne métier artificielle. Limites : 500 Ko, 100 mesures.
Aperçu avec erreurs de chaque ligne, contrôle des périodes entre lignes et avec les
mesures existantes. Import atomique de brouillons, recontrôlé au clic d’enregistrement.
Aucune ligne invalide importée partiellement et aucune validation automatique.

Export CSV du dossier avec référence/cible, méthode, mesures/états/source et valeurs désagrégées.
Ce rapport n’est pas le modèle de réimport. Export M02 enrichi des références indicateur.
Échappement des cellules et neutralisation des préfixes de formule ; pas de dépendance
Excel, de générateur PDF ou d’export HTTP inventé.

Justificatifs essentiels disponibles sans M10 : sélection réelle de PDF, PNG, JPEG, CSV
ou texte, lecture dans la mémoire locale, retrait avant enregistrement et téléchargement.
5 fichiers de 2 Mo maximum chacun par mesure. Aucun téléversement réseau ni conservation
serveur. Contrôle de type/taille local, sans prétendre assurer antivirus, stockage sécurisé
ou autorisation serveur. Remplacer les données locales par des références de fichiers
privés côté backend. Les retours tardifs de lecture/import sont écartés si le contexte,
l’acteur, l’indicateur ou la saisie sélectionnée ont changé.

## Lien avec M02

ResultIndicatorLinks est la source unique des associations tenant/projet/indicateur/
version du cadre/élément. Un indicateur est lié à un élément par version ; le besoin
de plusieurs rattachements dans une même version reste à valider. La définition d’indicateur ne recopie pas ce référentiel.
L’éditeur M03 permet le rattachement lorsque la lecture M02 est autorisée. Chaque
résultat M02 affiche ses indicateurs ; lien de création prérempli et accès à la fiche
selon les droits. La projection M02 n’expose que code/nom/id, pas les mesures M03.

Les associations ne changent que sur un cadre en brouillon. Les versions en revue ou
approuvées gardent leurs identifiants associés ; une révision M02 recopie les liens
vers les mêmes éléments de sa nouvelle version. Les libellés indicateurs restent des
références vivantes : le versionnement de leurs définitions pour un rapport entièrement
figé reste à harmoniser. Un élément M02 lié à un indicateur ne peut être supprimé.
La propriété indicatorIds anciennement réservée sur les nœuds n’est pas une seconde
source d’associations. Les mesures et les cibles restent sous la responsabilité de M03.

## Vérifications et suite

Build production réussi après les derniers ajustements (955,58 kB initiaux) et contrôle
de structure réussi. Budgets inchangés ; avertissements antérieurs de taille conservés,
aucun nouveau dépassement de styles M01/M03. Tests unitaires/fonctionnels, recette visuelle et métier différés.
Ne pas assimiler compilation et recette. Le catalogue commercial simulé reste distinct
de la validation technique de production ; aucun statut technique artificiellement relevé.

À coordonner : DTO/énumérations, identifiants, pagination/recherche serveur, permissions
et périmètres projet, formules métiers/unicité réelle des bénéficiaires, calendriers,
précision numérique, unités et archivage des références, approbation/versionnement des
cibles, validation des mesures, corrections concurrentes, fichiers, audit général,
notifications et instantanés M02/M03. Pas de M04/M05/M08/M10 implémenté ici.

Recette différée : créer via le stepper M01, créer un indicateur et une unité, définir
baseline/cibles, associer au cadre en brouillon, saisir/importer des périodes, vérifier
null/0, refuser chevauchement/dénominateur nul/CSV invalide, soumettre/valider/corriger,
contrôler agrégats/graphique/qualitatif, télécharger un justificatif, revoir l’historique,
ouvrir une révision M02, tester changements de tenant/projet et droits restreints.
