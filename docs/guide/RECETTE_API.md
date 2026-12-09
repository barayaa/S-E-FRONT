# Parcours de recette — espace organisation raccordé au backend

Mots de passe des comptes de test : `suivie_evaluation/.env.backend.local` (`DEV_*_PASSWORD`).

| Compte | Rôle | Sert à |
|---|---|---|
| admin@binov.dev | Administrateur | comptes, rôles, référentiels, paramètres, audit |
| coord@binov.dev | Coordinateur | projets, activités, équipe, validation des mesures |
| dir@binov.dev | Direction | approbation des projets, validation |
| fin@binov.dev | Finance | lignes budgétaires |
| se@binov.dev | Suivi-évaluation | cadre logique, indicateurs, mesures |

## 0. Démarrage
1. `./start-backend.sh` (racine `suivie_evaluation`), attendre `Started SeBackendApplication`.
2. `npm start` dans `suivie_front`, ouvrir http://localhost:4200.

## 1. Administration — admin@binov.dev
1. Connexion « Mon organisation ».
2. Paramètres : nom affiché « ONG Binov Niger », enregistrer → le nom apparaît dans l'en-tête.
3. Référentiel géographique : Niamey → ajouter un département, une commune, un village.
4. Rôles : ouvrir « Coordinateur » (protégé), le dupliquer, cocher quelques permissions.
5. Utilisateurs : créer un compte, noter le mot de passe temporaire, lui attribuer
   « Agent de terrain » sur le projet SAN-NIA.
6. Journal d'audit : retrouver les opérations précédentes, filtrer par « Utilisateurs ».
7. Mon profil : sessions ouvertes, fermer les autres sessions.

## 2. Création d'un projet — coord@binov.dev
1. Bailleurs et partenaires (depuis Projets) : vérifier UE, AFD, Croix-Rouge, ONG Karkara.
2. Nouveau projet : code, intitulé, dates, budget, devise, région, **bailleur** (obligatoire
   pour soumettre), **objectif général**, partenaires.
3. Fiche du projet → Structure : ajouter une composante et une sous-composante.
4. Activités : créer une activité rattachée à la sous-composante, ajouter un jalon.
5. Échéances : ajouter un jalon de projet (ex. revue à mi-parcours).
6. Équipe : ajouter un membre (la liste dépend des droits du rôle).
7. Cycle de vie : passer le projet à « Soumis ».

## 3. Approbation — dir@binov.dev
1. Ouvrir le projet → Cycle de vie : « Approuvé ».
2. Historique : vérifier la trace de soumission et d'approbation.

## 4. Démarrage — coord@binov.dev
1. Cycle de vie : « En cours ».
2. Vue d'ensemble : le tableau de bord se charge pour ce projet.

## 5. Budget — fin@binov.dev
1. Fiche du projet → Budget : créer une ligne (prévu, engagé, réalisé), la modifier.

## 6. Indicateurs — se@binov.dev puis coord@binov.dev
1. (SE) Indicateurs → Nouvel indicateur sur le projet.
2. (SE ou COORD) Cibles : ajouter une cible annuelle.
3. (SE) Mesures : saisir une mesure trimestrielle → « À valider ».
4. (COORD) Rejeter la mesure avec un motif ; (SE) la corriger et la renvoyer ;
   (COORD) la valider → le taux d'atteinte se met à jour.
5. Désagrégations : ajouter « Sexe : Femmes, Hommes ».

## 7. Cadre logique — se@binov.dev (bloqué par B18)
1. Créer le cadre logique, renseigner la théorie du changement, définir l'impact.
2. Au-delà (lecture d'un cadre avec résultats) : erreur serveur jusqu'au correctif B18.

## Contrôles transversaux
- Déconnexion puis reconnexion : l'espace se recharge proprement.
- Rechargement de page (F5) : la session est conservée dans l'onglet.
- Un rôle sans droit ne voit pas les boutons d'action ; le serveur refuse de toute façon.
