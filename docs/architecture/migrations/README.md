# Préservation du squelette initial

`angular18-initial.tar.gz` conserve les fichiers présents avant notre restructuration :
src, public, package.json, angular.json, configurations TypeScript, README, EditorConfig,
gitignore et configurations VS Code. Aucune fonctionnalité métier n'était présente.
Le favicon est réutilisé dans l'application unique. Le template de démonstration Angular
et ses tests générés sont remplacés par les pages de fondation, mais restent récupérables ici.

SHA-256 :

```text
5766115b268425935a4a2c9d24c02add241d27b9117772f76f66d045ae742ff1
```

Pour inspecter sans écraser le projet :

```sh
tar -tzf docs/architecture/migrations/angular18-initial.tar.gz
```

Extraire vers un dossier temporaire distinct si une comparaison est nécessaire.
La restructuration multi-projets interrompue a aussi été sauvegardée pendant la session
sous `/private/tmp/binov-multiproject-interrupted.tar.gz` avant nettoyage ; cette copie
locale temporaire n'est pas une dépendance ni un élément du déploiement.
