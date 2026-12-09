# ADR 0003 — Catalogue produit central et disponibilité distincte

Statut : retenu dans le périmètre explicitement demandé le 1er décembre 2026.

Une seule application Angular. Le domaine catalogue reste dans platform-admin/catalog,
avec repository injectable, adaptateur mémoire et store local à cet espace. Dashboard
et fiches Organisations consomment ce référentiel sans recopier les noms ou compteurs.
Aucun registre de code distant ou service métier universel ajouté.

Les dix modules initiaux sont déclarés mais non implémentés et non publiés. Développement,
disponibilité et publication sont distincts et non modifiables par le formulaire.
Le cycle est représenté sans simuler de livraison, de validation ou de publication.

Prérequis obligatoires proposés, échanges facultatifs et conditions commerciales sont
séparés. Aucune matrice technique définitive n’est inventée. Les contrôles locaux
préviennent cycles, auto-références, références absentes, versions incompatibles et
couplage obligatoire du noyau aux compléments. Le backend assurera l’intégrité réelle.

Les codes sont immuables après déclaration pour préserver toute référence ; les
identifiants internes sont distincts. La classification des dix modules initiaux est
préservée. Ce choix conservateur et les versions x.y.z restent à harmoniser avec Spring Boot.
Aucune persistance ni nouvelle dépendance. Voir `../integration/CATALOG.md`.
