# Partie C. Le menu « Budget et finances »

Ce menu est celui qui permet de gérer l'argent d'un projet de bout en bout : d'où il vient (les bailleurs), comment il est réparti (les lignes budgétaires), ce qui est réservé (les engagements) et ce qui est réellement payé (les dépenses justifiées et validées).

Il se trouve dans l'espace client, groupe « Pilotage des projets », juste sous « Suivi de l'exécution ». Il est visible par les personnes qui ont accès au module d'exécution (M05).

## La logique en une page

BINOV ne remplace pas un logiciel de comptabilité comme Tom²Pro. La comptabilité générale (écritures, bilan, rapprochement bancaire) reste dans l'outil comptable. BINOV gère le niveau « gestion de projet » : il relie l'argent aux résultats du projet.

La chaîne de l'argent suit toujours le même ordre :

1. **La convention de financement.** Un bailleur promet un montant, versé en tranches.
2. **La ligne budgétaire.** On découpe le budget approuvé en lignes par nature de dépense (personnel, formation, semences, travaux…). Chaque ligne est rattachée à un élément de la structure du projet (axe, composante ou sous-composante) et, si possible, à un bailleur.
3. **L'engagement.** Avant de payer, on réserve : un bon de commande ou un contrat pris sur une ligne. L'argent n'est pas encore sorti, mais il n'est plus disponible.
4. **La dépense.** Le paiement réel, avec sa pièce justificative. Une personne autorisée la valide. Seules les dépenses **validées** sont officielles.

Pour chaque ligne, l'application calcule en continu :

- **Budget** : le montant approuvé de la ligne.
- **Engagé** : ce qui reste à payer sur les engagements encore ouverts.
- **Dépensé validé** : les dépenses officielles.
- **En attente** : les dépenses saisies, pas encore validées.
- **Disponible** = Budget moins Engagé, Dépensé validé et En attente. Il peut devenir négatif : c'est alors un dépassement, signalé en rouge.

Toutes les sommes sont regroupées **par devise**. BINOV n'additionne jamais deux devises différentes.

### Les droits nécessaires

Le module reprend les droits de M05 : « Consulter » pour voir, « Créer » pour saisir, « Modifier » pour corriger, « Valider » pour valider ou rejeter une dépense, « Exporter » pour les fichiers CSV.

### Le scénario utilisé dans cette partie

Les exemples reprennent le projet « Sécurité alimentaire des ménages agricoles de Kayes » (code SAN-KYS, budget global 480 000 000 XOF), observé début décembre 2026, soit au neuvième mois du projet. Fatoumata Keïta, Responsable administrative et financière, tient les finances. Mariam Diallo, directrice, valide les dépenses.

---

## Vue d'ensemble

**À quoi sert ce menu**

C'est le tableau de bord financier du projet. En un coup d'œil, la direction voit combien est budgété, combien est réservé, combien est dépensé, et où sont les alertes. C'est l'écran à ouvrir avant une réunion de pilotage.

**Qui l'utilise**

La direction, la personne chargée des finances, la coordination du projet. Droit « Consulter » suffisant.

**Ce que vous y trouvez**

- Un sélecteur « Projet » en haut de la page, commun à tous les onglets du menu.
- Un bandeau par devise, intitulé « Situation en XOF » : Budget approuvé, Engagé, Dépensé validé, En attente de validation, Disponible et taux de consommation.
- « Consommation par élément de la structure » : une barre par axe, composante ou sous-composante, en rouge au-delà de 100 %.
- « Financement par bailleur » : pour chaque convention, le montant, ce qui est affecté aux lignes, ce qui est dépensé et ce qui est reçu.
- « Répartition par catégorie » : un anneau qui montre le poids du personnel, de la formation, des équipements, etc.
- « Dépenses validées cumulées et budget » : une courbe mensuelle des dépenses validées comparée au budget.
- « Points d'attention » : les lignes en dépassement, les dépenses à valider, les engagements ouverts depuis plus de 90 jours, les tranches attendues non reçues, les conventions pas entièrement affectées. Chaque point renvoie vers l'écran concerné.

**Pas à pas**

1. Ouvrez « Budget et finances » dans le menu.
2. Vérifiez le projet affiché en haut, changez-le si besoin.
3. Lisez le bandeau de la situation, puis descendez vers les barres par structure.
4. Traitez les « Points d'attention » un par un en cliquant sur « Ouvrir ».

**Exemple concret**

Début décembre 2026, Mariam ouvre la vue d'ensemble du projet SAN-KYS. Elle lit : budget approuvé 390 000 000 XOF, engagé 50 000 000, dépensé validé 205 000 000, en attente 21 100 000, disponible 113 900 000. Le taux de consommation est d'environ 58 %.

Les points d'attention lui indiquent :

- la ligne « Transport et distribution des lots » dépasse son budget de 900 000 XOF ;
- trois dépenses attendent sa validation ;
- l'engagement ENG-2026-002 (animation des champs-écoles) est ouvert depuis plus de 90 jours ;
- la tranche 4 du Fonds de développement rural (60 000 000 XOF), attendue début novembre, n'est toujours pas reçue.

**Règles et points d'attention**

- Si aucune ligne n'existe, l'écran propose « Saisir une convention » et « Créer une ligne budgétaire » : c'est l'ordre conseillé.
- Le budget approuvé affiché est la **somme des lignes budgétaires**, pas le budget global du projet. La différence (ici 480 000 000 moins 390 000 000, soit 90 000 000 XOF) est le budget du projet pas encore réparti en lignes.

---

## Lignes budgétaires

**À quoi sert ce menu**

C'est le budget approuvé du projet, découpé en lignes. Une ligne répond à la question : « combien avons-nous le droit de dépenser, pour quelle nature de dépense, sur quelle partie du projet, avec l'argent de quel bailleur ? »

**Qui l'utilise**

La personne chargée des finances (création et révision), la direction (lecture). Droits « Créer » et « Modifier » pour saisir.

**Ce que vous y trouvez**

- Boutons « Nouvelle ligne », « Réallouer du budget » et « Exporter (CSV) ».
- Filtres : « Toute la structure » (liste hiérarchique axes, composantes, sous-composantes, descendants inclus), « Tous les bailleurs », « Toutes les catégories », recherche, « Réinitialiser les filtres ».
- Un tableau : Code, Intitulé, Catégorie, Structure, Bailleur, Devise, Budget, Engagé, Dépensé validé, En attente, Disponible, Consommation. Une ligne de total par devise.
- Une fiche de ligne avec son historique de révisions, ses engagements et ses dépenses.
- Le formulaire : Code, Intitulé, Catégorie (personnel, équipements et fournitures, formation et ateliers, prestations et sous-traitance, déplacements, fonctionnement, frais indirects, autres), rattachement à la structure, bailleur, Devise, « Montant budgété ». Une jauge indique, pour l'élément de structure choisi, son budget, le déjà alloué aux lignes et le reste.

**Pas à pas : créer une ligne**

1. Cliquez sur « Nouvelle ligne » (ou « Créer la première ligne » si la liste est vide).
2. Renseignez un code court (par exemple `SEM-INT`) et un intitulé clair.
3. Choisissez la catégorie.
4. Rattachez la ligne à un élément de la structure : le plus précis possible, de préférence une sous-composante.
5. Choisissez le bailleur qui la finance.
6. Vérifiez la devise et saisissez le montant. Regardez la jauge : elle vous dit ce qu'il reste à répartir.
7. Cliquez sur « Enregistrer la ligne ».

**Pas à pas : transférer du budget d'une ligne à une autre**

1. Cliquez sur « Réallouer du budget ».
2. Choisissez la ligne source et la ligne cible. Leurs disponibles s'affichent.
3. Saisissez le « Montant à transférer » et un « Motif » d'au moins 5 caractères.
4. Cliquez sur « Réallouer ». Les deux lignes sont modifiées en même temps et l'historique des deux garde la trace.

**Exemple concret**

Fatoumata crée la ligne `SEM-INT` « Semences et intrants » : catégorie « Équipements et fournitures », rattachée à la sous-composante S1.2.1, financée par le Fonds de développement rural, 60 000 000 XOF. Elle crée aussi `TRANS-DIST` « Transport et distribution des lots » : catégorie « Déplacements », même sous-composante, 6 000 000 XOF.

L'élément S1.2.1 est doté de 80 000 000 XOF. Après ces deux lignes, 66 000 000 sont alloués : il reste 14 000 000 de marge. Si Fatoumata tentait une ligne de 20 000 000 sur S1.2.1, l'enregistrement serait refusé.

Plus tard, les transports coûtent plus cher que prévu. Elle réalloue 3 000 000 XOF de la ligne `FORM-CHAMP` (disponible 35 500 000) vers `TRANS-DIST`, avec le motif « Hausse du carburant, convoyage supplémentaire ».

**Règles et points d'attention**

Ces contrôles sont bloquants (l'enregistrement est refusé avec un message précis) :

- La somme des lignes rattachées à un élément de structure et à ses descendants ne peut pas dépasser le budget de cet élément. Pour tout le projet, elle ne peut pas dépasser le budget global.
- La somme des lignes affectées à un bailleur ne peut pas dépasser le montant de sa convention.
- Modifier le montant d'une ligne demande un motif et ne peut pas descendre sous ce qui est déjà engagé et dépensé.
- Une réallocation exige deux lignes différentes, de même devise, un montant qui ne dépasse pas le disponible de la source, et un motif.
- Si le projet a une structure, le rattachement est obligatoire.

---

## Engagements

**À quoi sert ce menu**

Un engagement réserve de l'argent avant qu'il soit payé : bon de commande, contrat, marché. Sans cette étape, on découvre trop tard que le budget est déjà promis à quelqu'un d'autre. C'est l'équivalent du suivi des engagements d'un logiciel comptable.

**Qui l'utilise**

La personne chargée des finances ou des achats. Droits « Créer » et « Modifier ».

**Ce que vous y trouvez**

- Boutons « Nouvel engagement » et « Enregistrer un engagement ».
- Filtres : « Tous les statuts », « Toutes les lignes », recherche, « Réinitialiser les filtres ».
- Un tableau : Référence, Fournisseur, Ligne, Montant, Déjà liquidé, Reste à liquider, Date, Statut (Ouvert, Soldé, Annulé).
- Un message « engagement(s) ouvert(s) » et un signalement des engagements ouverts depuis plus de 90 jours.
- Le formulaire : Référence (proposée sous la forme `ENG-001`), Fournisseur, Description, Ligne (avec son disponible), « Activité liée » (facultatif), « Montant engagé », Date.
- La fiche d'un engagement, avec les dépenses qui lui sont imputées et son historique. Actions « Modifier », « Solder », « Annuler l'engagement » (avec « Motif »).

**Pas à pas**

1. Cliquez sur « Nouvel engagement ».
2. Saisissez la référence du bon de commande ou du contrat, le fournisseur et une description.
3. Choisissez la ligne budgétaire. Son disponible s'affiche : le montant engagé ne doit pas le dépasser.
4. Liez éventuellement l'activité concernée, saisissez le montant et la date.
5. Enregistrez. L'engagement est « Ouvert » : il réduit le disponible de la ligne.
6. Quand la livraison est complète et payée, ouvrez la fiche et cliquez sur « Solder » avec un motif. Si la commande est abandonnée, utilisez « Annuler l'engagement ».

**Exemple concret**

Le 11 juin 2026, Fatoumata engage 48 000 000 XOF auprès du Comptoir Agricole du Sahel pour les semences de la première campagne (référence `ENG-2026-001`, ligne `SEM-INT`, activité « Distribution des semences et intrants »). Le disponible de la ligne tombe de 60 000 000 à 12 000 000.

Deux livraisons sont ensuite payées : 28 000 000 puis 19 500 000, soit 47 500 000. Le fournisseur a tout livré : début septembre, elle clique sur « Solder » avec le motif « Livraison complète et facture soldée ». L'engagement ne réserve plus rien.

À l'inverse, l'engagement `ENG-2026-004` (ciment, fer et gabions, 60 000 000 XOF) reste ouvert : 38 000 000 ont été payés, il reste 22 000 000 à liquider. Ces 22 000 000 comptent comme « Engagé » sur la ligne `MAT-OUV`.

**Règles et points d'attention**

- Le montant engagé ne peut pas dépasser le disponible de la ligne.
- Un engagement soldé ou annulé ne peut plus être modifié. Un engagement soldé ne se rouvre pas.
- On ne peut pas annuler un engagement qui a déjà des dépenses non rejetées imputées.
- La date doit être dans la période du projet. La référence doit être unique.
- Un engagement ouvert depuis plus de 90 jours est signalé : il faut le solder, l'annuler ou vérifier que la livraison est en cours.

---

## Dépenses

**À quoi sert ce menu**

C'est le journal des paiements réels, chacun avec sa pièce justificative. La validation par une personne autorisée sépare la personne qui saisit de celle qui contrôle : c'est le principe des quatre yeux, indispensable pour rendre compte à un bailleur.

**Qui l'utilise**

La personne chargée des finances saisit. La direction ou le contrôle interne valide, avec le droit « Valider ».

**Ce que vous y trouvez**

- Boutons « Nouvelle dépense », « Enregistrer une dépense » et « Exporter le journal (CSV) ».
- Des filtres d'état : « À valider », « Validées », « Rejetées », « Toutes », ainsi que « Toutes les lignes » et la recherche.
- Un tableau : Date, Pièce, Bénéficiaire, Ligne, Montant, Statut.
- Le formulaire : « Pièce justificative (référence) », Date, Bénéficiaire, Libellé, Ligne (avec son disponible), « Activité liée » (facultatif), engagement lié (facultatif, limité à la ligne choisie), Montant, « Lien du justificatif (http ou https) », et « Justification du dépassement » si nécessaire.
- Un panneau de décision pour les validateurs : champ « Commentaire (obligatoire pour un rejet) » et boutons « Valider » et « Rejeter ».
- Un lien « Ouvrir le lien » vers le justificatif, ouvert seulement sur votre clic.

**Pas à pas : saisir une dépense**

1. Cliquez sur « Nouvelle dépense ».
2. Saisissez la référence de la facture ou de la pièce, la date, le bénéficiaire et un libellé.
3. Choisissez la ligne. Si la dépense règle un engagement, sélectionnez-le.
4. Saisissez le montant. Si la ligne n'a plus assez de disponible, un avertissement apparaît et le champ « Justification du dépassement » devient obligatoire.
5. Ajoutez le lien vers la pièce numérisée si vous en avez un, puis enregistrez. La dépense est « À valider ».

**Pas à pas : valider**

1. Filtrez sur « À valider ».
2. Ouvrez la dépense, contrôlez la pièce.
3. Cliquez sur « Valider », ou saisissez un commentaire et cliquez sur « Rejeter ».

**Exemple concret**

Le 26 octobre 2026, Fatoumata saisit la facture `FAC-2026-014` de la Quincaillerie Générale de Kayes : « Ciment et fer à béton », 22 000 000 XOF, ligne `MAT-OUV`, engagement `ENG-2026-004`. Mariam contrôle la facture, clique sur « Valider » avec le commentaire « Pièce contrôlée ». La dépense devient officielle et passe dans « Dépensé validé ».

Le 19 novembre, Fatoumata saisit `FAC-2026-017` : 1 100 000 XOF de transport complémentaire sur la ligne `TRANS-DIST`, qui n'a plus assez de disponible. L'écran exige une justification ; elle écrit « Hausse du prix du carburant et déplacement supplémentaire pour le dernier lot ». La dépense est enregistrée, signalée comme dépassement, et attend la décision de Mariam.

Une autre facture, `FAC-2026-018` de l'Atelier Wassa (2 400 000 XOF), est rejetée avec le commentaire « Facture illisible : produire un justificatif complet ». Elle ne compte plus nulle part.

**Règles et points d'attention**

- La date doit être dans la période du projet. La pièce doit avoir une référence unique. Le bénéficiaire est obligatoire.
- La devise de la dépense est celle de la ligne.
- Un dépassement n'est pas bloqué mais doit être justifié : en pratique, une dépense réelle doit pouvoir être enregistrée, mais le dépassement doit rester visible et déclencher une révision du budget.
- Une dépense validée ou rejetée ne peut plus être modifiée.
- Le rejet exige un commentaire d'au moins 5 caractères.
- Un engagement lié doit appartenir à la même ligne et être encore ouvert.
- Dans la fiche d'une activité du menu « Suivi de l'exécution », vous voyez les dépenses enregistrées ici et rattachées à l'activité, à côté des dépenses simplement déclarées : les dépenses enregistrées ici font foi pour le rapport financier.

---

## Bailleurs et décaissements

**À quoi sert ce menu**

On y saisit les conventions de financement et le calendrier des versements. Il répond à deux questions : combien chaque bailleur a-t-il promis, et quand l'argent arrive-t-il ? C'est la base de la trésorerie du projet.

**Qui l'utilise**

La direction et la personne chargée des finances. Droit « Créer » ou « Modifier » pour saisir.

**Ce que vous y trouvez**

- Boutons « Nouvelle convention » et « Enregistrer une convention ».
- Une carte par convention : nom du bailleur, référence de la convention, période, montant, ce qui est affecté aux lignes, ce qui est dépensé et validé, ce qui est reçu en tranches, solde à recevoir, avec des barres.
- Un tableau des tranches : Tranche, Date prévue, Montant, Reçue le, et le bouton « Marquer comme reçue ». Une tranche non reçue dont la date est passée est signalée en retard.
- Le formulaire : le bailleur (choisi dans la liste « Sources de financement » du menu « Structure et référentiels »), « Référence de la convention », « Montant de la convention », Devise, Début, Fin, et un éditeur de tranches (Libellé, Date prévue, Montant, « Ajouter une tranche », « Supprimer »).
- Si la liste des bailleurs est vide, un lien « Gérer les référentiels » vous mène à l'endroit où les créer.

**Pas à pas**

1. Vérifiez que le bailleur existe dans « Structure et référentiels », type « Sources de financement ». Sinon, créez-le.
2. Cliquez sur « Nouvelle convention » et choisissez le bailleur.
3. Saisissez la référence de la convention, le montant, la devise et la période.
4. Ajoutez les tranches prévues avec leurs dates. Leur somme ne doit pas dépasser le montant de la convention.
5. Enregistrez. Quand un versement arrive, ouvrez la convention et cliquez sur « Marquer comme reçue » en vérifiant la date.

**Exemple concret**

Mariam saisit la convention du Fonds de développement rural : référence `FDR-2026-014`, 360 000 000 XOF, du 1er mars 2026 au 28 février 2028, en quatre tranches :

| Tranche | Date prévue | Montant | État début décembre 2026 |
|---|---|---|---|
| Tranche 1 : démarrage | 1er mars 2026 | 120 000 000 | Reçue le 6 mars |
| Tranche 2 : revue intermédiaire | 1er août 2026 | 90 000 000 | Reçue le 4 août |
| Tranche 4 : solde de l'appui aux ouvrages | 1er novembre 2026 | 60 000 000 | En retard, non reçue |
| Tranche 3 : fin de la deuxième année | 1er mars 2027 | 90 000 000 | À venir |

Elle saisit ensuite la convention de la Fondation Sahel Durable : `FSD-2026-003`, 120 000 000 XOF, deux tranches de 60 000 000 XOF dont la première est reçue.

La carte du Fonds affiche : 309 000 000 XOF affectés aux lignes sur 360 000 000, dépensé validé 185 800 000, reçu 210 000 000, solde à recevoir 150 000 000. Il reste donc 51 000 000 XOF de la convention à affecter à des lignes : le point d'attention « convention non intégralement affectée » s'affiche.

**Règles et points d'attention**

- Le bailleur doit exister dans les référentiels. Le montant doit être strictement positif.
- La somme des tranches ne peut pas dépasser le montant de la convention. Une tranche reçue a une date de réception valide, qui n'est pas dans le futur.
- On ne peut pas baisser le montant d'une convention sous le total des lignes déjà affectées à ce bailleur.
- Le suivi de trésorerie se lit en rapprochant « reçu » et « dépensé validé ». Le projet de l'exemple a reçu 270 000 000 XOF (210 000 000 plus 60 000 000) pour 205 000 000 dépensés : environ 65 000 000 XOF de trésorerie théorique, avant engagements. Cette comparaison est faite à la lecture : BINOV n'est pas un livre de banque.

---

## États

**À quoi sert ce menu**

Il produit les documents que l'on remet : la situation budgétaire pour le pilotage interne, et le rapport au bailleur pour la justification des dépenses. Tout peut être imprimé ou exporté.

**Qui l'utilise**

La personne chargée des finances, la direction. Droit « Exporter » pour les fichiers CSV.

**Ce que vous y trouvez**

Deux onglets.

- **Situation budgétaire** : un sélecteur « Regroupement » (par élément de structure, par ligne, par bailleur, par catégorie), un filtre de période sur les dépenses (« Dépenses du » … « au »), et un tableau Budget, Engagé, Dépensé validé, En attente, Disponible, Taux, avec une ligne « Total » par devise. Boutons « Imprimer », « Exporter la situation (CSV) » et « Exporter le journal des dépenses (CSV) ».
- **Rapport bailleur** : choix du bailleur et de la période, puis le tableau des dépenses **validées** par ligne budgétaire (Date, Pièce, Bénéficiaire, Libellé, Montant), des sous-totaux par ligne, un total, le rappel de la convention (montant, reçu, solde) et un bloc de signature. Le bouton « Imprimer » donne une page propre.

**Pas à pas : le rapport au bailleur**

1. Ouvrez l'onglet « Rapport bailleur ».
2. Choisissez le bailleur et les dates de la période de rapport.
3. Vérifiez les sous-totaux par ligne et le total.
4. Cliquez sur « Imprimer » (ou « Enregistrer en PDF » dans la boîte d'impression), puis faites signer.

**Exemple concret**

Pour le rapport semestriel du Fonds de développement rural, Fatoumata choisit le bailleur « Fonds de développement rural » et la période du 1er mars au 31 août 2026. Le rapport liste les dépenses validées des lignes financées par ce bailleur : par exemple, sous la ligne `FORM-CHAMP`, les factures `FAC-2026-004` (14 000 000) et `FAC-2026-006` (4 500 000), avec un sous-total de la ligne.

Pour son comité de direction, elle choisit plutôt « Situation budgétaire » regroupée « par élément de structure » : elle voit d'un coup que l'axe A1 est à environ 67 % de consommation (dépenses validées et en attente comparées aux lignes) et l'axe A2 à environ 47 %.

**Règles et points d'attention**

- Seules les dépenses validées figurent dans le rapport bailleur.
- La situation regroupée par structure rattache chaque ligne à son élément direct, sans cumul des descendants, pour éviter les doubles comptes. La vue d'ensemble, elle, cumule les descendants.
- Les montants des fichiers CSV utilisent le point comme séparateur décimal.
- Les fichiers CSV neutralisent les formules de tableur pour la sécurité.

---

## Comment ce menu s'articule avec le reste

| Autre menu | Lien avec « Budget et finances » |
|---|---|
| Projets et programmes (M01) | Le budget global et la structure (axes, composantes, sous-composantes) y sont définis. Les lignes budgétaires s'y rattachent. |
| Structure et référentiels | Les bailleurs sont les « Sources de financement » de ce référentiel. |
| Suivi de l'exécution (M05) | Les activités ont leur propre budget de plan de travail. Leur fiche montre les dépenses enregistrées ici. |
| Cadre logique (M02) et Indicateurs (M03) | Pas de lien direct : ils partagent la même structure, ce qui permet de lire résultats et argent par axe. |
| Analyse et tableaux de bord avancés (M06) | Le rapport par périmètre compare l'enveloppe, le budget des activités et les dépenses déclarées. |

**Deux budgets, deux regards, à ne pas confondre.** Le budget d'une activité (dans « Suivi de l'exécution ») est un budget de plan de travail : combien coûte l'activité. Une ligne budgétaire (ici) est un budget financier : combien on peut dépenser, de quelle nature, avec l'argent de quel bailleur. Ils respectent tous deux l'enveloppe de la structure, mais BINOV ne les compare pas automatiquement entre eux. Une bonne pratique consiste à bâtir les deux à partir du même budget approuvé, et à vérifier à chaque révision qu'ils restent cohérents.
