# Partie D. Un projet fictif de A à Z

Cette partie déroule, étape par étape, la vie complète d'un projet dans BINOV : de la préparation de l'espace jusqu'à la clôture. Chaque étape indique le menu à ouvrir, ce qu'il faut saisir, les valeurs exactes de l'exemple et ce que l'application contrôle à votre place.

Le projet est le même que celui du jeu de démonstration. Vous pouvez donc suivre ce chapitre en regardant l'application, ou le rejouer entièrement dans une organisation vide.

## Le projet

- **Organisation** : Association Jigiya Développement, ONG malienne basée à Kayes.
- **Projet** : « Sécurité alimentaire des ménages agricoles de Kayes », code `SAN-KYS`.
- **Durée** : 24 mois, du 1er mars 2026 au 28 février 2028.
- **Budget global** : 480 000 000 XOF.
- **Cible** : 1 200 ménages agricoles dans la région de Kayes.
- **Bailleurs** : le Fonds de développement rural (360 000 000 XOF) et la Fondation Sahel Durable (120 000 000 XOF).
- **Équipe** : Mariam Diallo (directrice, administratrice de l'espace), Aminata Traoré (Coordinatrice terrain), Ibrahima Sow (Responsable suivi-évaluation), Fatoumata Keïta (Responsable administrative et financière).
- **Situation observée** : début décembre 2026, au neuvième mois.

## Le parcours en 12 étapes

| Étape | Menu | Ce que l'on fait |
|---|---|---|
| 1 | Console BINOV | L'organisation est ouverte, licenciée et activée |
| 2 | Utilisateurs, Structure et référentiels | On prépare l'équipe et les listes communes |
| 3 | Projets et programmes | On crée le projet et sa structure budgétaire |
| 4 | Budget et finances, Bailleurs | On saisit les conventions de financement |
| 5 | Budget et finances, Lignes budgétaires | On découpe le budget en lignes |
| 6 | Cadre logique | On construit la chaîne de résultats et on la fait approuver |
| 7 | Gestion des indicateurs | On définit les indicateurs, les cibles et les mesures |
| 8 | Suivi de l'exécution | On planifie les activités et leurs jalons |
| 9 | Budget et finances | On engage, on dépense, on valide |
| 10 | Suivi de l'exécution, Indicateurs | On suit, on replanifie, on corrige |
| 11 | Tableau de bord, Synthèse, Analyse | On pilote et on rend compte |
| 12 | Évaluation, Risques, Bénéficiaires, Documents | On évalue, on capitalise, on clôture |

---

## Étape 1. L'organisation est prête (console BINOV)

L'équipe BINOV a ouvert l'organisation « Association Jigiya Développement » : licence d'un an avec les modules de base et deux compléments, environnement préparé, invitation envoyée à Mariam Diallo, qui l'a acceptée. La partie A de ce guide détaille ces opérations.

Ce que Mariam constate à sa première connexion à l'espace « Mon organisation » : le menu contient les modules de sa licence, la licence est valide, et elle est administratrice de l'espace.

---

## Étape 2. Préparer l'espace

**Menu « Utilisateurs »**

Mariam ajoute les trois autres membres de l'équipe avec le bouton « Ajouter un utilisateur » : nom, adresse e-mail professionnelle, fonction et rôle.

| Nom | Fonction | Rôle |
|---|---|---|
| Aminata Traoré | Coordinatrice terrain | Administrateur de l'organisation |
| Ibrahima Sow | Responsable suivi-évaluation | Administrateur de l'organisation |
| Fatoumata Keïta | Responsable administrative et financière | Administrateur de l'organisation |

Dans une organisation réelle, on créerait des rôles personnalisés plus restreints (menu « Rôles et permissions »), par exemple un rôle « Finances » avec les droits de saisie sur le suivi de l'exécution mais sans droit de validation, et un rôle « Validation » réservé à la direction.

**Menu « Structure et référentiels »**

Mariam crée les listes communes, une entrée à la fois :

| Type | Code | Libellé |
|---|---|---|
| Pays | `ML` | Mali |
| Régions | `KAYES` | Région de Kayes (rattachée à Mali) |
| Secteurs d'intervention | `AGRI` | Agriculture et sécurité alimentaire |
| Sources de financement | `FDR` | Fonds de développement rural |
| Sources de financement | `FSD` | Fondation Sahel Durable |
| Partenaires | `JIGIYA` | Coopérative Jigiya |
| Unités de mesure | `AGR` | Agriculteurs |
| Unités de mesure | `KGHA` | kg/ha |

Pourquoi maintenant ? Parce que le projet, les conventions et les indicateurs vont les utiliser. Les unités sont indispensables aux indicateurs chiffrés, et les sources de financement servent de liste de bailleurs.

---

## Étape 3. Créer le projet

**Menu « Projets et programmes », bouton « Nouveau projet »**

Un assistant en six étapes s'ouvre. Rien n'est enregistré avant la dernière.

**Étape 1 de l'assistant, « Informations générales »**

- Intitulé : Sécurité alimentaire des ménages agricoles de Kayes.
- Code : `SAN-KYS` (unique dans l'organisation).
- Objectif : Améliorer durablement la sécurité alimentaire et les revenus de 1 200 ménages agricoles de la région de Kayes.
- Description : Accompagnement de 1 200 ménages agricoles : formation en champ-école, intrants, petits aménagements hydrauliques.
- Début : 01/03/2026. Fin : 28/02/2028.

**Étape 2, « Périmètre »**

- Zones : Région de Kayes. Secteur : Agriculture et sécurité alimentaire.
- Partenaire : Coopérative Jigiya.
- Financements : Fonds de développement rural et Fondation Sahel Durable.

**Étape 3, « Ressources et équipe »**

- Budget : 480 000 000, devise XOF.
- Bénéficiaires cibles : 1 200.
- Responsable : Mariam Diallo. Équipe : Aminata, Ibrahima, Fatoumata.

**Étape 4, « Structure et budget »**

C'est ici que le budget est réparti. Voici l'arbre à construire, avec les boutons « Ajouter un axe », puis « Ajouter une composante » sur la ligne de l'axe, puis « Ajouter une sous-composante » sur la ligne de la composante :

| Code | Niveau | Intitulé | Budget (XOF) |
|---|---|---|---|
| `A1` | Axe | Productions agricoles résilientes | 250 000 000 |
| `C1.1` | Composante | Formation et accompagnement | 150 000 000 |
| `S1.1.1` | Sous-composante | Champs-écoles | 110 000 000 |
| `S1.1.2` | Sous-composante | Recensement et ciblage | 25 000 000 |
| `C1.2` | Composante | Intrants et équipements | 100 000 000 |
| `S1.2.1` | Sous-composante | Semences et intrants | 80 000 000 |
| `A2` | Axe | Gestion de l'eau et gouvernance | 200 000 000 |
| `C2.1` | Composante | Ouvrages hydrauliques | 190 000 000 |
| `S2.1.1` | Sous-composante | Micro-barrages | 170 000 000 |

La jauge affiche en continu : budget du projet 480 000 000, alloué au premier niveau 450 000 000 (250 plus 200), reste à allouer 30 000 000. Ces 30 000 000 sont une réserve volontaire.

Ce que l'application vérifie pour vous : une composante doit être sous un axe quand le projet a des axes, les budgets des enfants ne dépassent pas celui de leur parent (C1.1 vaut 150 000 000 et ses deux sous-composantes 135 000 000), et le premier niveau ne dépasse pas 480 000 000.

**Étape 5, « Échéances »**

Les jalons du projet : « Lancement opérationnel » le 01/04/2026, « Revue à mi-parcours » le 01/03/2027, « Évaluation finale » le 01/02/2028. Ils doivent être dans la période du projet.

**Étape 6, « Récapitulatif »**

Vérification, liens « Modifier » si besoin, puis création. Le projet naît en « Brouillon ».

**Passer le projet « En cours »**

Depuis la fiche du projet, Mariam fait passer le statut de « Brouillon » à « Planifié » (motif : « Dossier complet et financement confirmé. »), puis à « En cours » (motif : « Démarrage des activités sur le terrain. »). Chaque changement exige un motif et est tracé dans l'historique.

---

## Étape 4. Saisir les conventions de financement

**Menu « Budget et finances », onglet « Bailleurs et décaissements », bouton « Nouvelle convention »**

**Convention 1 : Fonds de développement rural**

- Référence `FDR-2026-014`, 360 000 000 XOF, du 01/03/2026 au 28/02/2028.
- Quatre tranches :
  - « Tranche 1 : démarrage », 01/03/2026, 120 000 000 ;
  - « Tranche 2 : revue intermédiaire », 01/08/2026, 90 000 000 ;
  - « Tranche 4 : solde de l'appui aux ouvrages », 01/11/2026, 60 000 000 ;
  - « Tranche 3 : fin de la deuxième année », 01/03/2027, 90 000 000.

**Convention 2 : Fondation Sahel Durable**

- Référence `FSD-2026-003`, 120 000 000 XOF, même période.
- Deux tranches : « Tranche 1 : lancement » (01/04/2026) et « Tranche 2 : à la revue à mi-parcours » (01/01/2027), 60 000 000 chacune.

Au fil du temps, Fatoumata clique sur « Marquer comme reçue » à chaque versement : la tranche 1 du Fonds le 6 mars, la tranche 2 le 4 août, la tranche 1 de la Fondation début avril. Fin novembre, la tranche 4 du Fonds, attendue le 1er novembre, n'est pas arrivée : elle est signalée en retard.

---

## Étape 5. Découper le budget en lignes

**Menu « Budget et finances », onglet « Lignes budgétaires », bouton « Nouvelle ligne »**

Onze lignes sont créées, chacune rattachée à un élément de la structure, avec son bailleur :

| Code | Intitulé | Catégorie | Structure | Bailleur | Budget (XOF) |
|---|---|---|---|---|---|
| `FORM-CHAMP` | Formation en champ-école | Formation et ateliers | `S1.1.1` | FDR | 70 000 000 |
| `PERS-ANIM` | Animateurs des champs-écoles | Personnel | `S1.1.1` | FDR | 30 000 000 |
| `CIBL-ENQ` | Enquête de recensement et de ciblage | Prestations | `S1.1.2` | FDR | 18 000 000 |
| `PERS-COORD` | Équipe de coordination | Personnel | `C1.1` | FDR | 20 000 000 |
| `SEM-INT` | Semences et intrants | Équipements | `S1.2.1` | FDR | 60 000 000 |
| `TRANS-DIST` | Transport et distribution des lots | Déplacements | `S1.2.1` | FDR | 6 000 000 |
| `FIND-A1` | Frais indirects de l'axe 1 | Frais indirects | `A1` | FDR | 15 000 000 |
| `MAT-OUV` | Matériaux des ouvrages | Équipements | `S2.1.1` | FDR | 90 000 000 |
| `ENT-TRAV` | Entreprises de travaux | Prestations | `S2.1.1` | Fondation | 55 000 000 |
| `GOUV-EAU` | Appui aux comités de gestion de l'eau | Formation et ateliers | `A2` | Fondation | 12 000 000 |
| `FONC-KAYES` | Fonctionnement du bureau de Kayes | Fonctionnement | `A2` | Fondation | 14 000 000 |

**Total : 390 000 000 XOF** (309 000 000 affectés au Fonds, 81 000 000 à la Fondation).

Les contrôles qui travaillent pour Fatoumata :

- Sous l'axe A1 (250 000 000), les lignes totalisent 219 000 000 : c'est accepté. Une ligne supplémentaire de 40 000 000 serait refusée.
- Les lignes affectées au Fonds totalisent 309 000 000, sous le plafond de la convention (360 000 000). Il reste 51 000 000 à affecter.
- Les 90 000 000 XOF du budget global non répartis en lignes (480 000 000 moins 390 000 000) sont une marge à répartir plus tard.

---

## Étape 6. Construire le cadre logique

**Menu « Cadre logique et théorie du changement »**

Ibrahima choisit le projet et clique sur « Créer le cadre logique ».

**Onglet « Objectifs »**

- Objectif global : Améliorer durablement la sécurité alimentaire et les revenus des ménages agricoles de la région de Kayes.
- Objectifs spécifiques : augmenter les rendements des cultures pluviales de 35 % en deux ans ; renforcer la gestion collective de l'eau dans 20 villages ; accroître la participation des femmes aux instances de décision des coopératives.

**Onglet « Chaîne de résultats »**

Il clique sur « + Ajouter un impact », puis, sur chaque élément, sur « Ajouter un élément enfant ». Voici la chaîne, avec le rattachement à la structure :

| Niveau | Intitulé | Rattachement |
|---|---|---|
| Impact | La sécurité alimentaire des ménages agricoles de Kayes s'améliore durablement. | (transversal) |
| Effet | Les ménages augmentent leurs rendements et diversifient leurs revenus. | (transversal) |
| Résultat | Les agriculteurs appliquent les techniques agroécologiques. | `C1.1` |
| Résultat | Les organisations paysannes gèrent collectivement l'eau. | `C2.1` |
| Produit | 1 200 agriculteurs formés et accompagnés. | `C1.1` |
| Produit | 20 micro-barrages construits et gérés par des comités. | `S2.1.1` |
| Activité | Organiser les sessions de formation en champ-école. | `S1.1.1` |
| Activité | Distribuer les semences et intrants. | `S1.2.1` |
| Activité | Construire les micro-barrages. | `S2.1.1` |
| Activité | Recenser et cibler les ménages bénéficiaires. | `S1.1.2` |

Pour chaque élément, il renseigne aussi les hypothèses, les risques et les sources de vérification. Exemple pour le résultat « Les agriculteurs appliquent les techniques agroécologiques » : hypothèse « Semences et intrants disponibles à temps », risque « Retard de la saison des pluies », source « Fiches de suivi des parcelles ».

**Pourquoi rattacher à la structure ?** Parce que cela permet ensuite de filtrer le cadre sur « A1 » avec le filtre « Axe / composante », et de produire un rapport par axe qui réunit résultats, indicateurs, activités et budget.

**Onglet « Théorie du changement »**

Il ne se saisit pas : il présente la même chaîne en colonnes, du concret (activités) vers le durable (impacts). On y vérifie que chaque marche mène à la suivante.

**Validation**

Ibrahima clique sur « Soumettre à validation » (commentaire : « Cadre complet, prêt pour validation. »). Mariam ouvre le cadre, clique sur « Approuver » (« Cadre validé par la direction. »). La version 1 est maintenant **approuvée et figée**. Pour la faire évoluer, on ouvrira une révision avec un motif, qui crée une version 2 sans toucher à la version 1.

---

## Étape 7. Définir les indicateurs

**Menu « Gestion des indicateurs », bouton « Nouvel indicateur »**

Les indicateurs sont créés tant que le cadre logique peut encore être associé. Chacun est rattaché à un élément de la chaîne.

| Code | Indicateur | Type | Unité | Calcul | Départ | Cible | Rattaché à |
|---|---|---|---|---|---|---|---|
| `IND-01` | Agriculteurs formés aux techniques agroécologiques | Quantitatif | Agriculteurs | Somme des périodes | 0 | 1 200 | Produit « 1 200 agriculteurs formés » |
| `IND-02` | Ménages appliquant au moins trois techniques | Pourcentage | (%) | Rapport des sommes | 22 % | 60 % | Résultat « Les agriculteurs appliquent… » |
| `IND-03` | Rendement moyen du mil | Quantitatif | kg/ha | Dernière valeur validée | 650 | 900 | Effet « Les ménages augmentent leurs rendements… » |
| `IND-04` | Femmes dans les comités de gestion | Pourcentage | (%) | Dernière valeur validée | 18 % | 40 % | Résultat « Les organisations paysannes gèrent… » |

Pour `IND-01`, une cible intermédiaire de 700 est fixée au 28 février 2027. La fréquence est trimestrielle, la source est « Fiches de suivi et enquêtes périodiques », le responsable est Ibrahima.

**Saisir et valider les mesures**

Chaque trimestre, Ibrahima saisit une mesure et la soumet. Mariam la valide.

| Indicateur | Trimestre 1 (mars à mai) | Trimestre 2 (juin à août) | Trimestre 3 (sept. à nov.) |
|---|---|---|---|
| `IND-01` | 180 | 240 | 210 |
| `IND-02` | 120 sur 400 | 190 sur 450 | (pas encore) |
| `IND-03` | 710 | 780 | (pas encore) |
| `IND-04` | 28 sur 100 | 34 sur 100 | (pas encore) |

Les résultats calculés à partir des seules mesures **validées** :

- `IND-01` : 180 + 240 + 210 = 630 agriculteurs formés sur 1 200, soit 52,5 % de la cible.
- `IND-02` : (120 + 190) sur (400 + 450) = 36,5 %, soit 38 % du chemin entre 22 % et 60 %.
- `IND-03` : dernière valeur 780 kg/ha, soit 52 % du chemin entre 650 et 900.
- `IND-04` : dernière valeur 34 %, soit environ 73 % du chemin entre 18 % et 40 %.

Une mesure n'est jamais comptée avant sa validation, et l'absence de mesure n'est pas un zéro : elle reste « Aucune mesure validée ».

---

## Étape 8. Planifier les activités

**Menu « Suivi de l'exécution », bouton « Nouvelle activité »**

Pour chaque activité : intitulé, code, responsable, période, budget, devise, **rattachement budgétaire** (obligatoire parce que le projet a une structure), et lien avec l'activité du cadre logique.

| Code | Activité | Responsable | Période prévue | Budget (XOF) | Rattachement |
|---|---|---|---|---|---|
| `ACT-001` | Recensement et ciblage des ménages | Aminata | 01/03/2026 au 30/04/2026 | 18 000 000 | `S1.1.2` |
| `ACT-002` | Sessions de formation en champ-école | Aminata | 01/05/2026 au 01/05/2027 | 96 000 000 | `S1.1.1` |
| `ACT-003` | Distribution des semences et intrants | Fatoumata | 01/06/2026 au 01/11/2026 | 64 000 000 | `S1.2.1` |
| `ACT-004` | Construction des micro-barrages | Aminata | 01/08/2026 au 01/07/2027 | 150 000 000 | `S2.1.1` |
| `ACT-005` | Enquête de mi-parcours | Ibrahima | décembre 2026 à février 2027 | 22 000 000 | `C1.1` |
| `ACT-006` | Atelier de capitalisation | Ibrahima | 01/11/2027 au 01/01/2028 | 15 000 000 | `A1` |

Le contrôle de l'enveloppe en action : sous la composante C1.1 (150 000 000), les activités rattachées à C1.1 et à ses sous-composantes totalisent 18 + 96 + 22 = 136 000 000. Une activité de 20 000 000 supplémentaires serait refusée : le message indiquerait le reste disponible de `C1.1` (14 000 000).

**Jalons et livrables.** Chaque activité peut en porter. Exemple de `ACT-002` : « Rapport de formation, cycle 1 » (01/08/2026), « cycle 2 » (01/12/2026), « cycle 3 » (01/03/2027). On les marque « atteint » au fur et à mesure.

---

## Étape 9. Engager, dépenser, valider

**Menu « Budget et finances »**

Le travail courant de Fatoumata se résume en trois gestes.

**1. Engager (onglet « Engagements »).** Avant d'acheter, elle réserve. Exemple : le 11 juin 2026, bon de commande `ENG-2026-001`, Comptoir Agricole du Sahel, semences améliorées, 48 000 000 XOF sur la ligne `SEM-INT`. Six engagements sont ouverts au cours de l'année :

| Référence | Fournisseur | Ligne | Montant (XOF) | État début décembre |
|---|---|---|---|---|
| `ENG-2026-001` | Comptoir Agricole du Sahel | `SEM-INT` | 48 000 000 | Soldé |
| `ENG-2026-002` | Association Jigiya | `FORM-CHAMP` | 30 000 000 | Ouvert, plus de 90 jours, 8 000 000 à liquider |
| `ENG-2026-003` | Entreprise Sahel Travaux | `ENT-TRAV` | 40 000 000 | Ouvert, 14 000 000 à liquider |
| `ENG-2026-004` | Quincaillerie Générale de Kayes | `MAT-OUV` | 60 000 000 | Ouvert, 22 000 000 à liquider |
| `ENG-2026-005` | Transport Kayes Logistique | `TRANS-DIST` | 2 500 000 | Ouvert, entièrement liquidé |
| `ENG-2026-006` | Radio rurale de Kayes | `GOUV-EAU` | 6 000 000 | Ouvert, 6 000 000 à liquider |

**2. Dépenser (onglet « Dépenses »).** Chaque paiement est saisi avec sa pièce. Vingt-six dépenses sont enregistrées sur neuf mois. Quelques-unes à titre d'exemple :

| Pièce | Date | Bénéficiaire | Ligne | Montant (XOF) | Statut |
|---|---|---|---|---|---|
| `FAC-2026-001` | 21/03/2026 | Bureau d'enquêtes Faso Stat | `CIBL-ENQ` | 9 500 000 | Validée |
| `FAC-2026-005` | 06/07/2026 | Comptoir Agricole du Sahel | `SEM-INT` | 28 000 000 | Validée |
| `FAC-2026-014` | 26/10/2026 | Quincaillerie Générale de Kayes | `MAT-OUV` | 22 000 000 | Validée |
| `FAC-2026-017` | 19/11/2026 | Transport Kayes Logistique | `TRANS-DIST` | 1 100 000 | À valider, dépassement justifié |
| `FAC-2026-018` | 21/11/2026 | Atelier Wassa | `GOUV-EAU` | 2 400 000 | Rejetée |

**3. Valider.** Mariam filtre « À valider » et décide pour chaque dépense. Au total, début décembre : 205 000 000 XOF validés, 21 100 000 en attente (trois dépenses), une dépense rejetée.

Ce que l'application empêche à ce moment-là :

- un engagement de 30 000 000 sur `GOUV-EAU` (budget 12 000 000, dont 6 000 000 déjà réservés par `ENG-2026-006`) : refusé ;
- une dépense hors de la période du projet : refusée ;
- une dépense qui dépasse le disponible sans justification : refusée.

La seule exception acceptée est le dépassement **justifié**, comme les 900 000 XOF au-dessus de la ligne `TRANS-DIST`.

---

## Étape 10. Suivre, replanifier, corriger

**Menu « Suivi de l'exécution »**

Chaque mois, les responsables d'activité cliquent sur « Mettre à jour le suivi » : état, avancement physique en pourcentage, dates réelles, dépenses déclarées, actions correctives. La direction valide les réalisations.

Début décembre 2026, voici l'état des six activités :

| Activité | État | Avancement déclaré | Particularité |
|---|---|---|---|
| `ACT-001` | Terminée | 100 % | Terminée le 27 avril, réalisation validée |
| `ACT-002` | En cours | 55 % | Trois cycles sur cinq réalisés |
| `ACT-003` | En cours | 85 % | **En retard** : échéance initiale 1er novembre, **replanifiée** au 15 novembre, dépenses déclarées 71 000 000 pour 64 000 000 budgétés |
| `ACT-004` | **Bloquée** | 30 % | Huit ouvrages réalisés, autorisations en attente pour les sites 11 à 20 |
| `ACT-005` | Planifiée | 0 % | Démarre dans trois semaines |
| `ACT-006` | Planifiée | 0 % | Prévue fin 2027 |

Ce qui s'est passé pour `ACT-003` : le 1er novembre, l'activité n'était pas terminée. Fatoumata a utilisé « Modifier le planning », saisi la nouvelle fin (15 novembre) et le motif « Retard de livraison des fournisseurs : prolongation de la période. » Le **planning initial est conservé** : dans le Gantt, il apparaît en pointillés à côté de la nouvelle période, et l'historique garde les deux dates.

Pour `ACT-004`, l'application a exigé une action corrective à la mise en « Bloquée » : « Réunion avec la préfecture pour obtenir les autorisations des sites 11 à 20 ».

**Le Gantt.** L'onglet « Gantt » montre toutes les activités sur une frise : période prévue avec remplissage selon l'avancement, planning initial en pointillés, période réelle, repère du jour et losanges pour les jalons. L'onglet « Échéances » classe les activités par date de fin.

**La validation d'une réalisation.** Une réalisation est « Déclarée » tant qu'une personne autorisée ne l'a pas « Validée » (ou « Renvoyée pour correction »). Si le responsable met ensuite le suivi à jour, la réalisation redevient « Déclarée » et doit être validée de nouveau.

---

## Étape 11. Piloter et rendre compte

### Le tableau de bord (« Vue d'ensemble »)

À la connexion, Mariam voit : projets en cours, activités en retard, indicateurs avec données validées, budget des projets ; le portefeuille ; puis, pour le projet choisi, l'état des activités, la consommation du budget, les points d'attention, les échéances des 60 prochains jours et le tableau des indicateurs avec leur atteinte.

### La synthèse du projet

Le menu « Synthèse du projet » réunit sur une page le cadre logique (version, objectif, nombre d'éléments par niveau), les indicateurs (référence, réalisé validé, cible), l'exécution (activités, budget par devise, prochains jalons) et le bloc « Budget par axe et composante ».

Trois mesures distinctes à ne jamais mélanger :

| Mesure | Question | Valeur début décembre |
|---|---|---|
| Atteinte des indicateurs | A-t-on obtenu les changements attendus ? | 52,5 %, 38 %, 52 %, 73 % selon l'indicateur |
| Avancement des activités | A-t-on réalisé le travail prévu ? | 1 terminée, 3 en cours dont 1 bloquée, 2 à venir |
| Consommation financière | A-t-on dépensé selon le budget ? | environ 58 % des lignes budgétaires |

Pourquoi ne pas les moyenner ? Parce qu'on peut avoir dépensé 58 % du budget pour 52 % de la cible : l'écart est précisément ce qu'on veut voir, et une moyenne le cacherait.

### Un rapport sur un axe

**Menu « Analyse et tableaux de bord avancés »**, sélecteur « Périmètre » : « Tout le projet », ou un axe, une composante, une sous-composante.

En choisissant l'axe `A1` pour le comité de pilotage :

| Élément | Valeur |
|---|---|
| Enveloppe de l'axe | 250 000 000 XOF |
| Budget des activités rattachées | 215 000 000 XOF (`ACT-001`, `002`, `003`, `005`, `006`) |
| Dépenses déclarées sur ces activités | 146 200 000 XOF |
| Indicateurs de l'axe | `IND-01` (52,5 %), `IND-02` (38 %) |
| Activités en retard | `ACT-003` |

L'axe `A2`, lui, contient surtout `ACT-004` (150 000 000 de budget, 38 000 000 déclarés, bloquée) et l'indicateur `IND-04` (73 %).

`IND-03` (le rendement du mil) est rattaché à un effet transversal : il n'apparaît pas dans un rapport d'axe mais dans le rapport « Tout le projet ».

**Côté finances**, le menu « Budget et finances » donne les chiffres validés. Pour l'axe `A1` : 219 000 000 de lignes, 139 000 000 dépensés et validés, 7 100 000 en attente, soit environ 67 % de consommation. Pour l'axe `A2` : 171 000 000 de lignes, 66 000 000 validés, 14 000 000 en attente, soit environ 47 %.

**Remarque utile.** Le chiffre « dépenses déclarées sur les activités » (146 200 000 pour A1) vient d'un champ saisi à la main dans le suivi de l'exécution ; le chiffre « dépensé validé » (139 000 000) vient du journal de dépenses justifiées. L'écart doit être expliqué et corrigé : en rapport officiel, les dépenses enregistrées dans « Budget et finances » font foi.

### Les rapports

- **Rapport au bailleur** (« Budget et finances », onglet « États », « Rapport bailleur ») : pour le Fonds, période du 1er mars au 31 août 2026 : dépenses validées par ligne, sous-totaux, convention, reçu, signature. Impression ou PDF.
- **Rapport de progrès** (« Analyse et tableaux de bord avancés ») : modèle « rapport de progrès », sections cochées, aperçu, impression, historique conservé.
- **Export CSV** de la liste des activités, des indicateurs, du cadre logique, des dépenses.

---

## Étape 12. Évaluer, capitaliser, clôturer

Ces modules complémentaires s'utilisent selon les besoins. Les exemples ci-dessous sont des cas à saisir ; ils ne sont pas préchargés dans la démonstration.

**Risques et incidents (M09).** Ibrahima enregistre un risque « Retard d'autorisation des travaux » : probabilité 4, impact 4, criticité 16 (critique), mesure d'atténuation « Réunion hebdomadaire avec la préfecture », responsable Aminata. La matrice 5 par 5 le place dans la case rouge. Un incident « Facture illisible, dépense rejetée » est lié au risque financier correspondant.

**Évaluation (M07).** Une évaluation « Évaluation à mi-parcours » est planifiée avec l'évaluateur, la période et les questions évaluatives. À la remise du rapport, les recommandations sont saisies (par exemple « Accélérer l'obtention des autorisations pour les sites 11 à 20 », priorité haute, responsable Mariam, échéance dans trois mois), avec suivi du taux de mise en œuvre.

**Bénéficiaires (M08).** Les ménages sont enregistrés (individus, ménages, groupements), les services reçus sont saisis. L'écran de statistiques distingue les bénéficiaires **uniques** des **participations** : un ménage qui reçoit trois services compte pour un bénéficiaire et trois participations. C'est ce qui permet de comparer honnêtement la cible de 1 200 ménages.

**Gestion documentaire (M10).** Les conventions, rapports, comptes rendus et pièces sont déposés avec leurs versions successives. Rien n'est supprimé : on archive.

**Collecte avancée (M04).** Un formulaire de collecte « Fiche de suivi des parcelles » est publié, une campagne affecte des agents, les soumissions sont validées avant d'alimenter les indicateurs.

**Clôture du projet.**

1. Dernière mesure validée de chaque indicateur, évaluation finale, rapport final au bailleur.
2. Toutes les dépenses sont validées ou rejetées, tous les engagements soldés ou annulés.
3. Dans « Projets et programmes », la fiche du projet est passée à « Clôturé » avec un motif, puis éventuellement « Archivé ». Rien n'est effacé : le dossier et son historique restent consultables.

---

## Ce que l'application empêche, en résumé

| Situation | Réaction de BINOV |
|---|---|
| Axes dont le total dépasse le budget du projet | Enregistrement refusé |
| Lignes dont le total dépasse l'enveloppe d'une composante | Refusé |
| Lignes affectées à un bailleur au-delà de sa convention | Refusé |
| Activité dont le budget dépasse le reste de son enveloppe | Refusé, avec le reste disponible |
| Engagement supérieur au disponible de la ligne | Refusé |
| Dépense hors de la période du projet | Refusée |
| Dépense supérieure au disponible, sans justification | Refusée |
| Dépense au-dessus du disponible, avec justification | Acceptée et signalée en rouge |
| Cadre logique approuvé que l'on veut modifier | Modification refusée : on ouvre une révision motivée |
| Mesure d'indicateur non validée | Non comptée dans le calcul |
| Activité bloquée sans action corrective | Refusée |
| Activité terminée sans 100 % ni date de fin | Refusée |
| Replanification sans motif | Refusée |

## À retenir

1. **Tout part de la structure.** Axes, composantes et sous-composantes portent le budget et servent de colonne vertébrale aux résultats, aux indicateurs, aux activités et aux lignes.
2. **L'argent suit une chaîne** : convention, ligne, engagement, dépense, validation.
3. **Rien n'est officiel avant validation** : les cadres logiques, les mesures, les dépenses, les réalisations.
4. **Les trois mesures restent distinctes** : atteinte des indicateurs, avancement des activités, consommation financière.
5. **On ne supprime pas, on historise** : chaque changement important demande un motif.
