# ADR 0005 — Parcours de démonstration fonctionnels et frontière API

Statut : demandé explicitement par l’utilisateur après l’étape 02, le 1er décembre 2026.
Cette décision remplace les blocages commerciaux de démonstration décrits dans ADR 0003
et 0004 ; elle conserve leurs exigences pour la future exécution réelle.

Les dix modules initiaux ont une disponibilité/publication commerciale de démonstration
séparée de leurs champs réels. Le code métier reste déclaré et non disponible.
ModuleCommercialPolicy centralise cette projection et les contrôles d’éligibilité.
Dates, socle, références, versions, cycles, transitions et révisions restent validés.
Les modifications des licences émises sont autorisées avec motif, historique avant/après
et conservation de l’association et de l’état. Aucun code distant ni backend complexe.

Le choix demo/api est explicite dans la configuration. Les adaptateurs mémoire et la
session/guard de démo sont interdits en mode api ; les indicateurs simulés n’y donnent
aucune éligibilité. Aucun repli automatique sur des fixtures lors d’un échec API.
Le backend assurera les véritables contrôles de sécurité et d’autorisation.

Les prochaines étapes pourront simuler leurs parcours avant intégration, et afficher
une page à venir lorsque l’interface métier manque. Cela ne démarre pas l’étape 03.
L’utilisateur demande une présentation produit épurée : pas de mentions de prototype
ou de versions décoratives répétées dans les écrans ; limites conservées dans les docs.
La distinction commerciale/technique utile reste visible. Aucun navigateur utilisé.

Détails : `../integration/SIMULATION_POLICY.md`.
