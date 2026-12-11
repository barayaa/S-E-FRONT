# Scénario de recette complet — projet PRO-AGRI

Un vrai projet, du montage au rapport au bailleur. À chaque étape : **qui** se connecte,
**où** aller, **quoi** faire, et **ce que tu dois voir**. Fais les étapes dans l'ordre : chacune
prépare la suivante.

> Le projet : **PRO-AGRI — Semences améliorées pour 500 producteurs**. L'ONG distribue des
> semences certifiées de mil et de niébé, forme les producteurs et suit les rendements.
> Financement : **Union européenne**, 50 000 000 XOF en deux tranches. Durée : 2 ans.

---

## 0. Avant de commencer

### Les comptes

| Profil | Compte | Mot de passe |
|---|---|---|
| CP — Chef de projet | `cp.test@binov.local` | fichier `cp.pw` (dossier `scratchpad/m11`) |
| COORD — Coordinateur | `coord.test@binov.local` | `coord.pw` |
| DIR — Directeur | `dir.test@binov.local` | `dir.pw` |
| SE — Suivi-évaluation | `se@binov.dev` | variable `DEV_SE_PASSWORD` de `.env.backend.local` |
| COMPTA — Comptable | `compta.test@binov.local` | `compta.pw` |
| FIN — Financier | `fin.test@binov.local` | `fin.pw` |

Recopie ces mots de passe dans ton gestionnaire : le dossier `scratchpad` est temporaire.

**Astuce** : ouvre un **profil Chrome par rôle** (ou un navigateur différent par rôle). Une
fenêtre privée ne suffit pas, la session y est partagée. Sinon, déconnecte-toi et reconnecte-toi
à chaque changement de profil.

### Ce qui est déjà en place dans la base locale

- Plan de comptes SYCEBNL et journaux installés ; banque et caisse principales rattachées.
- Novembre 2026 clôturé : toute écriture se fait en **décembre 2026**.
- Des données « [TEST M11] » des essais précédents : ignore-les.

### Une règle à garder en tête

Personne ne valide ce qu'il a lui-même créé. C'est pour ça que l'on change souvent de profil.

---

## Acte 1 — Monter le projet

### 1.1 Créer le bailleur · **CP**

- **Où** : Projets et programmes › « Bailleurs, partenaires et secteurs ».
- **Quoi** : créer le bailleur `UE` — *Union européenne*. Vérifie qu'un secteur `AGRI`
  (Agriculture) existe ; sinon, crée-le.
- **Tu dois voir** : le bailleur dans la liste.

### 1.2 Créer le projet · **CP**

- **Où** : Projets et programmes › « Nouveau projet » (6 étapes).
- **Quoi** :
  1. Informations générales :
     - code `PRO-AGRI` ;
     - nom *Semences améliorées pour 500 producteurs* ;
     - objectif général *Augmenter de 30 % les rendements de mil et de niébé des
       producteurs appuyés* ;
     - du `01/12/2026` au `30/11/2028`.
  2. Périmètre : une zone existante, secteur `AGRI`, financement `UE`.
  3. Ressources : budget `60 000 000` XOF, cible `500` bénéficiaires.
  4. Structure et budget :

     | Composante | Budget | Sous-composantes |
     |---|---|---|
     | C1 Production de semences | 38 000 000 | SC1.1 Intrants et équipements 26 000 000 · SC1.2 Formation des producteurs 12 000 000 |
     | C2 Coordination et suivi | 22 000 000 | SC2.1 Fonctionnement 12 000 000 · SC2.2 Suivi-évaluation 10 000 000 |

  5. Échéances : *Distribution des semences* au `15/01/2027`, *Revue à mi-parcours* au
     `30/11/2027`.
  6. Enregistrer.
- **Tu dois voir** : le projet *En préparation*.
- **Refus à essayer** : mettre 40 000 000 sur C1 → refus `BUDGET_OVERFLOW` (C1 + C2
  dépasserait 60 000 000).

### 1.3 Ajouter les activités · **CP**

- **Où** : fiche du projet › onglet **Activités**.
- **Quoi** :

  | Activité | Sous-composante | Quantité prévue | Budget |
  |---|---|---|---|
  | Distribuer les semences certifiées | SC1.1 | 500 producteurs | 8 000 000 |
  | Former les producteurs aux bonnes pratiques | SC1.2 | 20 sessions | 6 000 000 |
  | Missions de supervision | SC2.2 | 12 missions | 3 000 000 |

### 1.4 Soumettre, approuver, démarrer · **CP**, puis **DIR**

1. **CP** : fiche du projet › « Soumettre » → *Soumis*.
2. **DIR** : même projet › « Approuver » → *Approuvé*.
3. **CP** : « Démarrer » → *En cours*.

- **Pourquoi** : celui qui monte le projet ne l'approuve pas ; seule la direction engage
  l'organisation.
- **Refus à essayer** : avec **CP**, il n'y a pas de bouton « Approuver ».

---

## Acte 2 — Suivi-évaluation

### 2.1 Cadre logique · **SE**, puis **COORD**

1. **SE** : module Cadre logique, projet PRO-AGRI. Saisis la hiérarchie :
   - Impact : *Sécurité alimentaire améliorée dans la zone*.
   - Effet : *Les rendements de mil et de niébé augmentent de 30 %*.
   - Produits : *500 producteurs reçoivent des semences certifiées* et *500 producteurs
     formés*.
   - Hypothèse : *Pluviométrie normale*.

   Relie les activités aux produits, puis « Soumettre ».
2. **COORD** : « Valider », puis « Publier ».

### 2.2 Indicateurs · **SE**

- **Où** : module Indicateurs.
- **Quoi** :

  | Indicateur | Type | Niveau | Cible |
  |---|---|---|---|
  | Nombre de producteurs ayant reçu des semences | Quantitatif | Produit | 500 (dont 200 femmes) |
  | Taux d'adoption des bonnes pratiques | Pourcentage | Effet | 70 % |
  | Rendement moyen du mil (kg/ha) | Quantitatif | Effet | 650 |

### 2.3 Saisir et valider une mesure · **SE**, puis **CP**

1. **SE** : mesure de l'indicateur 1 = `320`, avec une ventilation *Femmes* = `130`.
2. **SE** : mesure de l'indicateur 2 en numérateur / dénominateur : `210` sur `320`. Le serveur
   calcule 65,6 %.
3. **CP** : valide les deux mesures.

- **Tu dois voir** : la performance mise à jour, avec seulement les mesures validées.
- **Refus à essayer** : le SE ne peut pas valider sa propre mesure.

### 2.4 Formulaire de collecte · **SE**

- **Où** : module Collecte.
- **Quoi** : crée le formulaire *Suivi des parcelles* (nom du producteur, sexe, superficie en
  ha, quantité de semences reçue en kg, rendement observé en kg/ha), puis « Publier ».
- **Facultatif** : « Connecteurs Kobo / ODK » si tu as un compte KoboToolbox ; sinon
  « Importer des données » avec un fichier tableur.
- **Limite** : la saisie d'une collecte demande un compte **AGENT**, et la validation
  superviseur un compte **SUP**. Ces comptes de test n'existent pas encore (voir la fin du
  document).

### 2.5 Bénéficiaires · **CP**, puis **SE**

1. **CP** : module Bénéficiaires › enregistrer 3 producteurs. Exemple : *Aïssa Moussa, F,
   34 ans*. Inscris-les à PRO-AGRI.
2. **CP** : pour chacun, une intervention *Remise de semences — 25 kg de mil*, puis
   « Soumettre ».
3. **SE** : valide les interventions.

- **Refus à essayer** : enregistrer deux fois la même personne → alerte de doublon.

### 2.6 Avancement d'une activité · **CP**, puis **COORD**

1. **CP** : module Suivi de l'exécution › activité *Distribuer les semences* › déclarer `320`
   producteurs réalisés, avec une pièce (PV de distribution).
2. **COORD** : valide la déclaration.

- **Tu dois voir** : 320 / 500 validés ; « Terminer » reste impossible tant que 500 n'est pas
  atteint.

### 2.7 Risque · **CP**

- **Où** : module Risques.
- **Quoi** :
  - risque *Retard de livraison des semences par le fournisseur*, probabilité moyenne,
    impact fort, responsable : le COORD ;
  - mesure d'atténuation : *Commander 2 mois avant la saison*.

---

## Acte 3 — Mettre en place les finances

### 3.1 Paramètres · **FIN** (vérification)

- **Où** : Finances et comptabilité › **Paramètres et fournisseurs**.
- **Quoi** : vérifie plafond petite dépense `100 000`, `3` devis au-delà de `3 000 000`,
  tolérance `5 %`.

### 3.2 Fournisseur · **COMPTA**

- **Même onglet** : crée le fournisseur *Semences du Sahel SARL*.

### 3.3 Lignes budgétaires · **FIN**

- **Où** : fiche du projet PRO-AGRI › onglet **Budget**.
- **Quoi** :

  | Code | Libellé | Montant |
  |---|---|---|
  | B1 | Intrants agricoles | 20 000 000 |
  | B2 | Formation | 10 000 000 |
  | B3 | Fonctionnement terrain | 2 000 000 |
  | B4 | Déplacements et missions | 3 000 000 |
  | B5 | Équipements | 5 000 000 |

### 3.4 Comptes de trésorerie du projet · **FIN**

- **Où** : Finances et comptabilité › **Trésorerie** › « Nouveau compte ».
- **Quoi** :
  - *Banque PRO-AGRI* : compte bancaire, projet PRO-AGRI, banque *Ecobank*, un numéro de
    compte quelconque ;
  - *Caisse PRO-AGRI* : caisse, projet PRO-AGRI.
- **Tu dois voir** : deux nouveaux comptes (`5211`/`BQ2` ou suivants, `5711`/`CA2` ou
  suivants), solde 0, numéro bancaire masqué `•••• xxxx`.

### 3.5 Convention avec le bailleur · **FIN**

- **Où** : onglet **Bailleurs** › projet PRO-AGRI › « Nouvelle convention ».
- **Quoi** :
  - bailleur `UE`, référence `CONV-UE-2026-01`, montant `50 000 000` XOF ;
  - du `01/12/2026` au `30/11/2028` ;
  - éligibilité : *Achats de plus de 3 000 000 sur 3 devis ; pas de frais de réception* ;
  - tranches : *Tranche 1* `30 000 000` au `05/12/2026` et *Tranche 2* `20 000 000` au
    `30/06/2027`.
- **Tu dois voir** : la tranche 1 marquée « En retard » (échue, non reçue).
- **Refus à essayer** : une tranche 2 de 30 000 000 (total 60 000 000 > 50 000 000).

### 3.6 Réception des fonds · **COMPTA**

- **Où** : Bailleurs › CONV-UE-2026-01 › Tranche 1 › « Enregistrer la réception ».
- **Quoi** : sur *Banque PRO-AGRI*, date du jour, montant 30 000 000.
- **Tu dois voir** :
  - la tranche « Reçue » ;
  - Trésorerie : Banque PRO-AGRI = 30 000 000 ;
  - l'écriture débit banque / crédit 458 dans **Écritures**.

### 3.7 Alimenter la caisse · **COMPTA**, puis **FIN**

1. **COMPTA** : Trésorerie › Virements internes › de *Banque PRO-AGRI* vers *Caisse PRO-AGRI*,
   `1 000 000`, *Approvisionnement de la caisse* › « Préparer ».
2. **FIN** : « Valider ».

- **Tu dois voir** : banque 29 000 000, caisse 1 000 000 ; deux écritures via le compte 585.
- **Refus à essayer** : le COMPTA n'a pas de bouton « Valider » sur son propre virement.

---

## Acte 4 — Les dépenses

### 4.1 Achat de semences par bon de commande (5 000 000, ligne B1)

| # | Profil | Où / quoi | Tu dois voir |
|---|---|---|---|
| 1 | **CP** | Dépenses › « Nouvelle demande » : bon de commande, PRO-AGRI, ligne B1, objet *200 sacs de semences de mil certifiées*, montant `5 000 000`, **3 devis** joints (3 fichiers PDF ou images) › Soumettre | *Soumis* ; disponible B1 affiché |
| 2 | **COMPTA** | « À traiter par moi » › la demande › Imputer, compte `604` | *Imputé* |
| 3 | **FIN** | Contrôle financier, cocher « éligible » | *Contrôlé* |
| 4 | **COMPTA** | Préparer le bon : fournisseur *Semences du Sahel*, 200 × 25 000 | numéro `BC-2026-…` |
| 5 | **FIN** | Signer le bon | *Engagé* ; B1 : 5 000 000 engagés |
| 6 | **CP** | Visa | *Visé* |
| 7 | **COORD** | **Valider** | *Validé* |
| 8 | **CP** | Service fait : joindre le bon de livraison | *Livré* |
| 9 | **COMPTA** | Facture `FAC-0457`, date du jour, `5 000 000` | *Liquidé* ; écriture ACH (D 604 / C 401) |
| 10 | **FIN** | Ordre de paiement | *Paiement ordonné* |
| 11 | **COMPTA** | Paiement : virement, **Payé depuis : Banque PRO-AGRI** | *Payé* ; écriture BQ (D 401 / C 52x) |

**À la fin** : la ligne B1 a 5 000 000 payés et 0 engagé ; Banque PRO-AGRI = 24 000 000 ; la
fiche montre la frise complète, les pièces, la trace et les deux écritures.

**Refus à essayer en cours de route** :
- étape 7 avec **DIR** : refusé, le directeur ne valide que les demandes du coordinateur ;
- étape 8 avant l'étape 7 : refusé, pas de service fait sans validation ;
- étape 9 avec `6 000 000` : refusé, écart de 20 % avec le bon ;
- étape 11 avec **FIN** : pas d'action, celui qui ordonne ne paie pas.

### 4.2 Petite dépense : carburant (45 000, ligne B3)

| # | Profil | Action | Tu dois voir |
|---|---|---|---|
| 1 | **CP** | Nouvelle demande : petite dépense, B3, *Carburant tournée de supervision*, `45 000` › Soumettre | *Soumis* |
| 2 | **COMPTA** | Imputer, compte `605` | *Imputé* |
| 3 | **COORD** | Valider | *Validé* |
| 4 | **COMPTA** | Décaisser : espèces, **Payé depuis : Caisse PRO-AGRI** | *Décaissé*, date limite de justification |
| 5 | **CP** | Justifier : reçu de la station `40 000` + reliquat rendu `5 000` | *Justifié* |
| 6 | **COMPTA** | Contrôler les pièces | *Clôturé* ; caisse = 960 000 |

**Refus à essayer** :
- une petite dépense de `150 000` : refusée, au-dessus du plafond ;
- à l'étape 4, choisir une banque pour des espèces : refusé.

### 4.3 Avance de mission (300 000, ligne B4)

| # | Profil | Action |
|---|---|---|
| 1 | **CP** | Demande d'avance, B4, *Mission de supervision à Tillabéri*, `300 000` › Soumettre |
| 2 | **COMPTA** | Imputer, compte `6181` |
| 3 | **FIN** | Contrôle financier |
| 4 | **COORD** | Valider |
| 5 | **COMPTA** | Verser, depuis *Caisse PRO-AGRI* |
| 6 | **CP** | Justifier : pièces `270 000` + reliquat `30 000` |
| 7 | **COMPTA** | Contrôler |
| 8 | **FIN** | Solder |

**Refus à essayer** : avant l'étape 8, le **CP** demande une deuxième avance → refusée, la
première n'est pas soldée.

### 4.4 Le coordinateur demande lui-même (90 000, ligne B2)

1. **COORD** : nouvelle demande, petite dépense de formation `90 000` › Soumettre.
2. **COMPTA** : Imputer (`6055` ou `605`).
3. **COORD** : essaie de valider → **refusé** (on ne valide pas sa propre demande).
4. **DIR** : valide. C'est la seule intervention du directeur dans les dépenses.

---

## Acte 5 — Le bailleur et les contrôles

### 5.1 Situation des fonds · **COORD** (ou DIR, FIN, COMPTA)

- **Où** : Bailleurs › PRO-AGRI › CONV-UE-2026-01.
- **Tu dois voir** :
  - reçu 30 000 000 ;
  - dépenses justifiées 5 310 000 (5 000 000 + 40 000 + 270 000 ; la demande du
    coordinateur n'est pas encore décaissée) ;
  - solde à justifier = banque + caisse du projet, avec la mention **« Cohérent »**.
- **Si c'est incohérent** : une opération n'est pas imputée au projet. C'est ce que l'outil
  doit détecter.

### 5.2 Rapport financier · **FIN**

- **Même écran** › Rapport financier : du `01/12/2026` à aujourd'hui › « Préparer » ›
  « Imprimer ».
- **Tu dois voir** : B1 5 000 000 sur 20 000 000 (25 %), B3, B4 et B2 avec leurs montants ;
  le total ; la situation des fonds en bas.

### 5.3 Arrêté de caisse · **COMPTA**, puis **FIN**

1. **COMPTA** : Trésorerie › cliquer *Caisse PRO-AGRI* › comptage = le solde théorique ›
   « Enregistrer le comptage ».
2. **FIN** : « Valider ».

- **Refus à essayer** : compter 10 000 de moins sans explication → refusé.

### 5.4 Rapprochement bancaire · **COMPTA**, puis **FIN**

1. **COMPTA** : cliquer *Banque PRO-AGRI* › date du jour › solde du relevé = `30 000 000`
   (on suppose que la banque n'a pas encore débité le virement ni le paiement) › « Afficher
   les opérations à pointer » › coche seulement la tranche reçue.
2. L'écart estimé doit être **0** › « Enregistrer le rapprochement ».
3. **FIN** : « Valider ».

- **Refus à essayer** : un relevé à 29 000 000 avec la même coche → écart non nul, pas de
  validation possible.

### 5.5 Contrôles comptables · **FIN**

- **Balance** : équilibrée.
- **Grand livre** : compte `401`, il doit être soldé (fournisseur payé).
- **Écritures** : ouvre l'écriture de paiement. Pas de modification possible ; tu peux
  montrer l'**extourne** sur une écriture de test.

### 5.6 Clôture et états · **COMPTA**, puis **FIN**

1. **COMPTA** : Clôture et états › « Nouvelle immobilisation » :
   - *Moto de supervision Yamaha* ;
   - compte `245` ;
   - projet PRO-AGRI ;
   - acquise le `01/12/2026` ;
   - valeur `1 800 000` ;
   - durée `36` mois.
2. Regarde le bilan et le compte de résultat 2026 (provisoires) ; « Imprimer ».
3. « Exporter les écritures (CSV) » : ouvre le fichier dans Excel.

- **Ne clique pas** sur « Passer les dotations 2026 » ni sur « Clôturer l'exercice 2026 » :
  ces deux actions sont définitives et verrouilleraient décembre 2026 dans la base.

---

## Acte 6 — Rapports et évaluation

### 6.1 Rapport · **SE**, puis **DIR**

1. **SE** : module Rapports › nouveau rapport PRO-AGRI (indicateurs, activités,
   bénéficiaires), période décembre 2026 › Générer › Soumettre.
2. **DIR** : Approuver, puis Publier.

- **Tu dois voir** : les bénéficiaires en **décompte** (sexe, vulnérabilité), aucun nom.

### 6.2 Évaluation · **SE**, puis **COORD**

1. **SE** : module Évaluation › *Évaluation à mi-parcours PRO-AGRI* avec une recommandation
   (*Avancer la commande de semences*) › Soumettre.
2. **COORD** : Approuver.

---

## Récapitulatif : qui fait quoi

| Profil | Ce qu'il fait dans ce scénario |
|---|---|
| CP | bailleur, projet, activités, mesures validées, bénéficiaires, avancement, risques, demandes de dépenses, visas, services faits, justifications |
| COORD | cadre logique validé, avancement validé, **validation de toutes les dépenses**, situation des fonds |
| DIR | approbation du projet, validation de la demande du coordinateur, publication du rapport |
| SE | cadre logique, indicateurs, mesures, formulaire, validation des interventions, rapports, évaluation |
| COMPTA | fournisseur, imputations, bons, factures, paiements, réception des fonds, virements, caisse, rapprochement, immobilisation |
| FIN | lignes budgétaires, comptes de trésorerie, convention, contrôles, signatures, ordres de paiement, validations de trésorerie, rapport financier |

## Ce qui n'est pas couvert

- La saisie terrain (**AGENT**) et la validation superviseur (**SUP**) : il faut créer deux
  comptes de test.
- La gestion des comptes et des rôles (**ADMIN**) : le mot de passe administrateur local
  n'est plus valide.
- Si un dépôt de pièce échoue (devis, bon de livraison), note le message : c'est à corriger
  avant la présentation.
