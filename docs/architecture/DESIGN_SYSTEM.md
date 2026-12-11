# Identité visuelle BINOV

## Direction
Interface institutionnelle claire : bleu nuit pour l'identité, bleu primaire pour les
actions, fond #F8FAFC, surfaces blanches et bordures discrètes. Pas de dégradés,
d'ombres appuyées, d'icônes emoji ou de dépendance à une police distante.

Source unique : `src/styles/tokens.json`, puis `npm run tokens:generate` pour les
variables SCSS/CSS et Less. Les couleurs de référence sont conservées ; le texte
secondaire est ajusté à #5F6F85. Espacements sur 4 px, rayons de 4 à 8 px et ombre légère.
Inter Variable est embarquée via `@fontsource-variable/inter` (fichiers woff2 servis par
l'application, aucun appel à un service distant) ; la pile système sert de repli.
Repères 3 décembre 2026 : titres en 600, texte secondaire #56657a, boutons de 36 px sans
ombre colorée, badges à rayon 4 px, plus de textes inférieurs à 11 px ni de gris pâles.

## Composants effectivement partagés
`shared/components` contient Brand, Icon (SVG cohérents), PageHeader, StatusBadge,
StatCard, Sidebar, Header, EmptyState et LoadingState. NG-ZORRO fournit boutons,
champs, menus, dropdown et skeleton ; le thème est personnalisé en Less et SCSS.
La carte FoundationCard reste utilisée par l'espace tenant initial, hors refonte.

## Interfaces livrées
- Connexion : composition éditoriale bleu nuit, formulaire typé, visibilité du mot de
  passe, validation, attente et récupération simulée. Version mobile sans panneau décoratif.
- Platform Admin : sidebar blanche groupée et rétractable, tiroir mobile, fil d'Ariane,
  notifications locales et menu utilisateur. Lien d'évitement et navigation clavier.
- Tableau de bord : quatre synthèses SaaS, courbe SVG accessible à 3/6 mois, alertes,
  compteurs réels du catalogue local, organisations récentes et chronologie administrative.
- Organisations : répertoire dense avec filtres, assistant et formulaire en deux colonnes,
  fiche à navigation par sections et parcours d’ouverture explicite. Les autres rubriques
  restent provisoires ; aucune opération métier tenant.

Les données sont fictives ; les 48 dossiers initiaux s’étendent de juin à novembre
2026, les créations et modifications locales utilisent la date de la session. Les comptes, projets,
indicateurs et résultats confidentiels des tenants ne figurent pas sur ce tableau de bord.
Les représentations métier futures conserveront leurs compositions propres.

## Accessibilité et vérification
Labels explicites, messages de validation associés aux champs, boutons nommés,
statuts accompagnés de texte, focus visible, réduction des animations, tiroir avec
piège de focus et fermeture Échap. Le graphique possède une description et un tableau
alternatif. Le tableau d'organisations défile dans son conteneur sur petits écrans.

Compilation et tests ne constituent pas une validation visuelle. La vérification Chrome
reste à poursuivre par l'utilisateur, qui a demandé de conserver la main sur le navigateur.
Aucune vérification visuelle mobile aboutie n'est revendiquée.

Le menu mobile fermé est inerte et masqué aux aides techniques. Lorsqu’il est ouvert,
le contenu en arrière-plan est inerte. Les liens conservent leur nom accessible en mode
réduit ; le bouton d’ouverture référence la navigation par aria-controls.

Le PageHeader accepte les titres longs avec retour à la ligne et les actions sur
plusieurs lignes. Les tableaux Organisations défilent horizontalement, les filtres et
formulaires passent en une colonne sur petit écran. Aucune recette visuelle aboutie
de cette nouvelle tranche n’est revendiquée ; elle reste à vérifier dans le navigateur.

## Catalogue des modules

Grille groupée base/complémentaire, icônes SVG métier dans IconComponent, codes et
versions, capacités prévues et trois dimensions d’état. Fiche éditoriale, cycle cible,
liens de prérequis avec flèches et échanges facultatifs séparés. Formulaire à deux
sections persistantes avec aperçu d’icône et lignes de relations ajoutables/supprimables.
Aucun tableau générique ou carte KPI supplémentaire. Grille et formulaires passent
en une colonne sur petit écran ; navigations de sections défilantes. Les composants
PageHeader, StatusBadge, LoadingState et EmptyState sont réutilisés.
La recette visuelle revient à l’utilisateur ; ne pas utiliser son navigateur.

## Licences

Registre dense avec repères de validité et alerte d’échéance ; configuration en sections
et récapitulatif latéral ; modules de base inclus et choix de compléments. Fiche organisée
autour de la période contractuelle, des modules/contrôles et de l’historique. Modales
NG-ZORRO pour les opérations motivées, blocages expliqués et aucune transition simulée
annoncée comme réelle. Responsive SCSS, dates civiles et interfaces françaises.
La recette dans le navigateur appartient toujours à l’utilisateur.

## Finitions demandées après l’étape 02

Enlever les mentions répétitives de prototype de l’interface produit : Démo, données
fictives, notes de stockage/rechargement et v0.1 du produit. Limites et mode de source
restent dans la documentation. Conserver états utiles, dates, prérequis et erreurs.
Navigation et header allégés, surtitres génériques retirés, typographie des tableaux
plus lisible, cartes de catalogue compactes sans versions décoratives, formulaires
conservés avec des libellés plus courts. Les versions de modules, données métier,
restent consultables dans leur rubrique dédiée. Aucune recette navigateur par l’agent.

## Finances et comptabilité (M11) — 11 décembre 2026

Mêmes briques que les autres modules de l'espace : PageHeader, onglets `pill-tabs` portés
par l'adresse (`?vue=`), surfaces blanches, `notice-box` pour les messages, StatusBadge
pour tous les états (écriture, période, dépense, connecteur), variables `--binov-*` pour
les couleurs, champs et boutons de 36 px. Les tableaux comptables (`ledger-table`) sont
denses, chiffres alignés à droite en chiffres tabulaires. Les écrans de travail suivent
une logique unique : une liste filtrable (corbeille « À traiter par moi » par défaut), une
fiche détaillée, et un panneau « À faire » qui ne montre que les actions permises par le
serveur. Messages serveur rédigés en français accentué. La recette visuelle reste à
l'utilisateur.
