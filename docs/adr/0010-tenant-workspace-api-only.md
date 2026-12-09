# ADR 0010 — Espace organisation exclusivement raccordé au backend

Date : 9 décembre 2026. Statut : accepté (décision de l'utilisateur).

## Décision
- L'espace organisation (`features/tenant-workspace`) n'a plus de mode démonstration :
  dépôts en mémoire, jeu de données de départ (`demo/`), source d'espace simulée et
  données codées en dur sont supprimés. Connexion « Mon organisation » = session réelle.
- Les écrans des modules non encore raccordés sont conservés mais absents du menu
  (`API_CONNECTED_MODULES`) ; leur dépôt est remplacé par `provideNotConnected`, qui
  répond « pas encore raccordé ». Chaque tranche d'intégration écrit le dépôt HTTP et
  ajoute le module à la liste.
- L'espace « Administration BINOV » (`features/platform-admin`) reste en démonstration,
  le backend n'ayant pas de gestion multi-organisations. `DATA_ACCESS_MODE` ne concerne
  plus que cet espace.

## Conséquences
`npm start` suffit (proxy `/api` vers 8080) ; la configuration `api` est supprimée.
Les règles de validation métier des anciens dépôts mémoire ont disparu : le backend fait foi.
Sauvegarde préalable : `sauvegardes/binov-frontend-2026-12-09-avant-suppression-demo.tar.gz`.
