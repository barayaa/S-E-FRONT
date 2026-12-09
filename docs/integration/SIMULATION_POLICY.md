# Politique de simulation frontend et séparation des API

Décision utilisateur du 1er décembre 2026, applicable à toute la feuille de route.
Elle remplace le blocage commercial fondé sur l’absence de code métier durant la
phase de développement frontend. L’étape 03 n’est pas commencée par cet ajustement.

## Principe

Pouvoir tester les parcours utilisateurs sans attendre Spring Boot ou les dix modules
métier. Les données simulées doivent satisfaire les règles métier : dates, socle,
dépendances, versions, transitions, association tenant et historique. Une fonctionnalité
pas encore développée peut présenter une page à venir plutôt qu’un faux succès.
Aucun backend secondaire ni système de permissions permissif de production.

Cette convention s’appliquera lors de leur réalisation au provisionnement, invitations,
activation des organisations, authentification, utilisateurs, rôles/permissions et
accès aux modules. Elle ne signifie pas que ces fonctionnalités sont déjà implémentées.

## Sélection de source

AppConfiguration comporte désormais dataMode : demo ou api. Les deux environnements
actuels sélectionnent explicitement demo ; production est seulement le mode d’optimisation
du build, pas une preuve de raccordement à un backend.

DATA_ACCESS_MODE centralise ce choix. Les adaptateurs mémoire Organisations, Catalogue
et Licences refusent leur instanciation en mode api. La session et le guard de démo
ne donnent pas accès à l’administration en mode api. Aucun repli automatique vers
la simulation si une future API échoue. Pour le raccordement réel, fournir les
adaptateurs HTTP aux tokens existants et remplacer l’authentification de démonstration.
Spring Boot restera responsable de tous les contrôles de sécurité effectifs.

## Catalogue : deux réalités séparées

Les dix modules initiaux possèdent demoCommercial.available=true et
demoCommercial.publication=published. Leurs champs réels restent development=declared,
availability=unavailable et publication=unpublished. Ces derniers ne sont jamais
modifiés pour débloquer une licence. La déclaration d’un nouveau module ne l’approuve
pas automatiquement pour la commercialisation : ses indicateurs demoCommercial sont
initialement false/unpublished et ne sont pas modifiables par le formulaire de métadonnées.

ModuleCommercialPolicy est l’unique projection utilisée par catalogue, compteurs,
licences et contrôles de l’adaptateur mémoire. En mode demo, les indicateurs commerciaux
simulés déterminent l’éligibilité. Les prérequis proposés peuvent être testés sans
attestation backend, mais références, sélection, versions, cycles et noyau autonome
restent contrôlés. En mode api, les indicateurs demoCommercial sont ignorés : seuls
états techniques réels, publication réelle et prérequis confirmés comptent.
Les fonctions pures d’éligibilité utilisent api par défaut pour éviter une autorisation
simulée implicite. Aucun test ne prétend valider les contrôles d’un backend absent.

Le dashboard affiche 10 publications commerciales dans cette démonstration. Le
catalogue conserve séparément l’état technique réel, qui reste non disponible pour
les dix modules. Aucune interface M01–M10 ni aucun code distant n’est créé.

## Licences

Les données ordinaires permettent maintenant émission/activation selon les dates,
renouvellement, suspension, réactivation et modification du périmètre sans catalogue
artificiellement livré dans les tests. Une licence émise peut changer de modules,
de dates ou de notes avec motif obligatoire, contrôle d’éligibilité, révision et
snapshot avant/après. L’association organisation est immuable ; l’état stocké reste
conservé, en particulier une suspension. Le statut effectif suit ensuite les dates.
Une modification ne supprime jamais de données métier ou d’historiques.

Émettre une période courante produit une licence active ; émettre une période future
produit une licence À venir, devenant active à son début selon l’horloge. La prolongation
conserve début/modules et ne lève pas une suspension. L’organisation ne change pas de
statut administratif lors d’une opération sur sa licence.

## Données de départ et persistance

Les sources restent centralisées : catalogue initial unique ; organisations ; licences
initialisées une fois depuis les instantanés existants puis projetées dans les écrans.
Les exemples conservent 48 organisations (42 actives, 3 suspendues, 3 en préparation),
42 licences actives dont 5 à échéance, 3 expirées et 3 brouillons. Les configurations
couvrent base seule, plusieurs compléments et les dix modules pour ONG Solidarité Sahel.
Les changements restent en mémoire jusqu’au rechargement. Aucun stockage navigateur,
appel HTTP métier, envoi d’email ou base cliente réelle n’est ajouté.

## Présentation et nouvelle consigne graphique

L’utilisateur demande une interface produit sobre, sans rappels répétés de prototype.
Les mentions Démo/Démonstration, données fictives, notes de réinitialisation, estampilles
v0.1 et explications d’implémentation ont été retirées des écrans, y compris navigation,
header, listes, fiches, formulaires et historiques. Le comportement local et ses limites
restent décrits ici et dans les documents techniques.

Conserver les informations utiles : états commerciaux et techniques distincts, dates,
prérequis, champs requis, motifs et erreurs. Les versions fonctionnelles des modules
restent consultables dans leur section dédiée et modifiables dans leur formulaire ;
ce sont des données métier, pas des estampilles de version du produit.
Navigation allégée, titres sans surtitre répétitif, cartes de catalogue compactes,
texte et densité des tableaux affinés. Aucune inspection du navigateur : recette
visuelle et métier confiée à l’utilisateur.

## Invitation principale et identités locales — mise à jour 05

Le scénario dispose d’un registre en mémoire de personnages sans secret, alimenté par
l’acceptation du profil administrateur. Les sessions BINOV/client sont distinctes et
les appartenances explicites. L’email choisit uniquement un personnage local. Le mot de
passe de configuration n’est ni transmis ni conservé. Le lien id/révision n’est pas un
jeton sûr et ne fonctionne que dans la même instance mémoire. Mode API : ces parcours
sont refusés et ne donnent aucun droit, sans fallback. Voir ADMINISTRATOR_INVITATIONS.md.
