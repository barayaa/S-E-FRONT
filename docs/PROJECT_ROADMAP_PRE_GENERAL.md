# Archive — état avant la feuille de route générale

État conservé du 1er décembre 2026. Référence historique uniquement ; le suivi actif
est désormais dans PROJECT_ROADMAP.md. Ne pas appliquer les anciennes propositions
de prochaines étapes indépendamment des instructions actuelles de l’utilisateur.

# Roadmap et état réel

Mise à jour : 1er décembre 2026, tranches Organisations clientes et Catalogue central.

## Réalisé

- Analyse du dossier fonctionnel et architecture classique conservée : une application
  Angular, core/shared/layouts/features, deux espaces par routes et layouts.
- Angular 22, TypeScript strict, NG-ZORRO, styles SCSS et thème centralisé.
- Identité graphique, composants partagés, connexion et récupération simulées.
- Layout Platform Admin, menu rétractable/mobile, profil et notifications de démonstration.
- Tableau de bord central : chiffres, graphique, alertes, organisations et activités.
- Gestion des organisations : liste, recherche nom/sigle/identifiant, filtres combinables,
  pagination, chargement, erreurs récupérables, absence de résultats et dossiers absents.
- Assistant en quatre étapes : informations générales enregistrables ; licence/modules,
  provisionnement et invitation/activation explicitement non disponibles.
- Fiche avec vue d’ensemble, informations générales modifiables, licence, modules,
  provisionnement, administrateurs et historique local. Les autres opérations sont indisponibles.
- Repository mémoire injectable et store central partagé avec le dashboard : créations
  et modifications immédiatement visibles dans les deux écrans, sans persistance navigateur.
- Quatre états distincts, création en préparation, aucun changement implicite de licence,
  provisionnement, invitation ou activation. Aucun paramètre technique PostgreSQL demandé.
- Protection des informations non modifiables et des écritures face aux lectures tardives.
- Ajustement du PageHeader pour les titres longs et actions sur plusieurs lignes.

- Catalogue central : dix modules initialisés (4 de base, 6 complémentaires), grille
  avec icônes, recherche et filtres catégorie/développement/publication/disponibilité.
- Déclaration et modification via Reactive Forms ; codes uniques stables, fonctionnalités,
  objectifs, version, prérequis obligatoires et échanges facultatifs proposés.
- Fiche module : vue d’ensemble, version/disponibilité, graphe direct/indirect,
  relations croisées, permissions non définies et historique local.
- Contrôles des références, doublons, cycles, versions et autonomie du noyau.
- Source catalogue unique partagée avec le dashboard et les noms des modules dans
  les Organisations. Suppression de l’ancienne affirmation « 10 modules publiés ».
- Cycle déclaré/développé/testé/publié représenté ; dix modules déclarés, zéro disponible
  techniquement et zéro publié. Aucune transition ni publication opérationnelle.

La fonctionnalité reste une démonstration en mémoire, y compris dans le build de
production. Un rechargement réinitialise les données. Aucun module métier tenant,
aucune configuration complète de licence, aucun provisionnement ni authentification
réelle n’est livré. Les rubriques hors Organisations et Catalogue restent provisoires.

## Validation technique

- Compilation de production exécutée et réussie le 1er décembre 2026.
- 51 tests Angular réussis dans 10 fichiers, aucun échec.
- 7 tests structurels réussis ; contrôle des frontières d’import et d’hygiène réussi.
- Tests nouveaux : filtres/pagination, validation de formulaire, parcours routé de création
  et modification, fiche absente, sections, erreurs de lecture/écriture, cohérence dashboard,
  conservation du cycle de vie, identifiants et lectures tardives ; unicité des codes,
  cycles directs/indirects, versions minimales, noyau autonome et parcours catalogue.
- Saut de ligne final ajouté au template de connexion, corrigeant le défaut structurel
  préexistant ; aucune autre mise en forme de ce fichier modifiée.
- Avertissements non bloquants : bundle initial ~901 kB (seuil 650 kB, limite 1 MB),
  styles connexion ~4,79 kB, dashboard ~7,59 kB, fiche organisation ~4,98 kB
  ; catalogue grille ~4,43 kB, formulaire ~4,25 kB, fiche ~7,78 kB
  (seuil 4 kB, limite 8 kB). Budgets conservés.

Environnement Node Homebrew 22 :

```sh
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
CI=1 NG_BUILD_MAX_WORKERS=1 NG_BUILD_SASS_EMBEDDED=0 npm run build -- --progress=false
CI=1 NG_BUILD_MAX_WORKERS=1 NG_BUILD_SASS_EMBEDDED=0 npm run test:unit -- --progress=false
npm run check:structure
npm run test:structure
```

Le cache natif de build reste désactivé par CI=1 pour ces vérifications uniquement.
Le tsconfig inclut src/**/*.ts et exclut les spec ; conserver cette configuration.

## Recette visuelle à terminer

Le démarrage depuis l’exécuteur a été tenté : refus `listen EPERM 127.0.0.1:4200`.
Aucun serveur n’est annoncé comme actif. L’utilisateur a explicitement demandé de
conserver entièrement la main sur son navigateur : ne pas le piloter ni l’inspecter.
Les tests jsdom ne prouvent pas le rendu réel desktop/mobile. Grilles de recette dans
`docs/integration/ORGANIZATIONS.md` et `docs/integration/CATALOG.md`.

## Prochaines étapes

1. Recueillir les retours de recette visuelle et d’utilisation sur les Organisations et le Catalogue, puis ajuster les interfaces.
2. Harmoniser avec Spring Boot les champs obligatoires, référentiels, identifiants,
   pagination, erreurs, versions/conflits, codes stables et états du cycle de vie.
   Valider la matrice de dépendances, les permissions et les conditions de publication.
3. Définir et réaliser la configuration de licence et les attributions de modules,
   avec contrôle des dépendances. Aucun code métier ne naît d’une attribution.
4. Préparer le suivi du provisionnement, les reprises contrôlées, l’invitation de
   l’administrateur et les conditions exactes d’activation/suspension/réactivation.
5. Raccorder les API et l’authentification réelle ; définir contexte tenant, permissions
   et tests d’isolation avant accès aux données clientes.
6. Développer le noyau M01/M02/M03/M05, puis les extensions validées.

Détails : `docs/integration/ORGANIZATIONS.md` et `docs/integration/CATALOG.md` ; point de reprise : `docs/SESSION_HANDOFF.md`.
