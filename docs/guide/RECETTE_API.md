# Parcours de recette — espace organisation raccordé au backend

Mots de passe des comptes de test : `suivie_evaluation/.env.backend.local` (`DEV_*_PASSWORD`).

| Compte | Rôle | Sert à |
|---|---|---|
| admin@binov.dev | Administrateur | comptes, rôles, référentiels, paramètres, audit |
| coord@binov.dev | Coordinateur | projets, activités, équipe, validation des mesures |
| dir@binov.dev | Direction | approbation des projets, validation |
| fin@binov.dev | Finance | lignes budgétaires |
| se@binov.dev | Suivi-évaluation | cadre logique, indicateurs, mesures, collecte, évaluations, rapports |
| cp@binov.dev | Chef de projet | avancement des activités, recommandations |
| sup@binov.dev | Superviseur | vérification des avancements et des collectes |
| agent@binov.dev | Agent de terrain | déclaration d'avancement, saisie terrain |

Jeu de données : `python3 tools/dev/seed-dev-data.py ../.env.backend.local` (depuis
`suivie_front`), une fois le backend démarré.

Si un bouton n'apparaît pas, le rôle n'a pas la permission côté serveur : c'est attendu.
Les écarts de droits connus sont listés dans `../integration/BACKEND_TOPO.md` (B1 à B49).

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

## 8. Exécution (M05) — agent@binov.dev, sup@binov.dev, coord@binov.dev
1. (AGENT) Suivi de l'exécution → une activité → déclarer un avancement avec une pièce
   justificative (photo ou document).
2. (SUP ou CP) File « À valider » : rejeter avec un motif ; (AGENT) corriger et renvoyer ;
   valider → le taux d'exécution du projet bouge.
3. (COORD) Ouvrir une action corrective, l'affecter, ajouter un point d'avancement, la clôturer
   avec une preuve.
4. Missions de terrain : préparer, partir, revenir avec un rapport et des constats.

## 9. Risques (M09) — coord@binov.dev
1. Signaler un risque : la notation guidée place le risque dans la matrice.
2. Cliquer une case de la matrice : la liste se filtre.
3. Fiche risque : réévaluer, ajouter une mesure d'atténuation, la faire avancer, la vérifier.

## 10. Bibliothèque (M10) — se@binov.dev
1. Déposer plusieurs fichiers par glisser-déposer : progression puis empreinte affichées.
2. Ouvrir un document : aperçu, téléchargement, nouvelle version, archivage puis restauration.
3. Vérifier que les pièces déposées aux étapes 8 et 9 apparaissent dans la bibliothèque.

## 11. Bénéficiaires (M08) — se@binov.dev puis coord@binov.dev
1. Enregistrer un bénéficiaire et l'inscrire au projet (direct).
2. En saisir un second presque identique : l'alerte de doublon apparaît et demande
   confirmation.
3. Fiche : enregistrer une intervention avec une preuve, la soumettre ; (COORD) la valider ou
   la rejeter avec un motif.
4. Basculer « Tous mes projets » : les chiffres uniques ne comptent chaque personne qu'une fois.

## 12. Collecte (M04) — se@binov.dev, sup@binov.dev
1. (SE) Nouveau formulaire : questions de plusieurs types, une question conditionnelle,
   « Vérifier », puis « Publier ».
2. (SE) Nouvelle saisie : remplir, ajouter une photo et la position GPS, soumettre.
3. (SUP) Vérifier, ou renvoyer pour correction avec un motif. La validation finale doit être
   faite par un **autre** compte SE que l'auteur : créer un second compte SE pour la tester.
   COORD, DIR et CP n'ont aucun droit sur la collecte (B41).
4. (SE) Importer un export KoboToolbox ou un CSV : contrôler la correspondance des colonnes,
   lancer, lire le rapport (importées, doublons, erreurs). Réimporter le même fichier : les
   lignes passent en doublons.

## 13. Évaluation (M07) — se@binov.dev, cp@binov.dev, coord@binov.dev, dir@binov.dev
1. (SE) Planifier une évaluation à mi-parcours avec une période ; ajouter une méthode.
2. (CP ou COORD) Démarrer la réalisation.
3. (SE) Noter des critères, ajouter des questions ; (CP) y répondre.
4. (SE) Ajouter un constat avec une preuve ; (CP ou COORD) « Formuler une recommandation »
   depuis ce constat (SE n'a pas ce droit).
5. (SE) Soumettre (la liste « Avant de soumettre » doit être verte) ; (DIR) retourner avec un
   motif, puis, après correction, approuver et publier ; exporter le PDF.
6. (CP) Recommandation : point d'avancement, mise en œuvre avec preuve ; (SE) vérifier et
   clôturer.

## 14. Analyse et reporting (M06) — dir@binov.dev, se@binov.dev
1. Analyse : un projet puis « Tous mes projets », une période, changer l'axe de répartition ;
   exporter le CSV.
2. (SE) Rapports : générer un rapport « Indicateurs » en PDF, le soumettre en revue.
3. (DIR) Renvoyer avec un motif ; (SE) resoumettre ; (DIR) approuver, publier, partager avec
   un membre de l'équipe, puis retirer le partage.

## 15. Synthèse du projet — coord@binov.dev
1. Choisir le projet : identité, chiffres clés, bénéficiaires uniques.
2. Points d'attention : chaque ligne (risque critique, activité bloquée ou en retard,
   recommandation en retard) mène au bon module.
3. Contrôle : Terminées + En cours + En retard + À venir = total des activités.

## Contrôles transversaux
- Déconnexion puis reconnexion : l'espace se recharge proprement.
- Rechargement de page (F5) : la session est conservée dans l'onglet.
- Un rôle sans droit ne voit pas les boutons d'action ; le serveur refuse de toute façon.
- L'écran Budget et finances n'apparaît pas : il attend le module M11 (cadrage en cours).
