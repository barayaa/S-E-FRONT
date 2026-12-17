# Scénario de recette complet — projet PRO-AGRI

Un vrai projet, du montage au rapport au bailleur. À chaque étape : **qui** se connecte,
**où** aller, **quoi** faire, et **ce que tu dois voir**. Fais les étapes dans l'ordre : chacune
prépare la suivante.

> Le projet : **PRO-AGRI — Semences améliorées pour 500 producteurs**. L'ONG distribue des
> semences certifiées de mil et de niébé, forme les producteurs et suit les rendements.
> Financement : **Agence française de développement**, convention `CONV-26-014`,
> 60 000 000 XOF en deux tranches de 30 000 000. Durée : 2 ans.

## Où on en est (14/12/2026)

| Acte | État |
|---|---|
| 1 à 7 | **tout est fait : projet clôturé le 14/12/2026** |

Ce qui a changé dans l'application pendant la recette :
- **la règle des 3 devis est supprimée** : un devis au moins pour un bon de commande, le
  fournisseur choisi dans la demande ;
- **circuit court des dépenses** : *demande (CP) → approbation (COORD) → paiement (COMPTA)* ;
  le bon de commande est généré à l'approbation, la facture saisie au paiement ;
- chaque dépense se rattache à une **activité** du projet ;
- **pièces de la convention** (convention signée, budget annexé) ;
- **demande de tranche** : le financier monte un dossier (rapport financier, dépenses et
  leurs pièces, avancement des activités), le coordinateur l'envoie au bailleur ;
- écrans Bailleurs, Trésorerie et rapport financier refaits ; le rapport s'imprime seul ;
- convention saisie dans une fenêtre, pré-remplie et plafonnée au budget du projet ;
- **synthèse d'exécution** (Vue d'ensemble et Synthèse du projet) : diagrammes par
  composante et sous-composante, exécution financière face à l'avancement physique.

---

## 0. Avant de commencer

### Les comptes

**Mot de passe de tous les comptes (base locale) : `1234567`.**

| Profil | Compte |
|---|---|
| **DEMO — tous les accès (présentations)** | `demo@binov.local` |
| CP — Chef de projet | `cp.test@binov.local` |
| COORD — Coordinateur | `coord.test@binov.local` |
| DIR — Directeur | `dir.test@binov.local` |
| SE — Suivi-évaluation | `se@binov.dev` |
| COMPTA — Comptable | `compta.test@binov.local` |
| FIN — Financier | `fin.test@binov.local` |
| ADMIN, AGENT | `admin@binov.dev`, `agent.test@binov.dev` |

Le compte **DEMO** voit et ouvre tout, sans se déconnecter. Les règles de séparation des
tâches restent actives : il ne peut pas approuver une dépense qu'il a lui-même demandée, ni
envoyer une demande de tranche qu'il a montée. Pour montrer ces contrôles, utilise les
comptes par profil.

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

### 3.5 Convention avec le bailleur · **FIN** · *fait*

- **Où** : onglet **Bailleurs** › « Nouvelle convention ».
- **Quoi** :
  - bailleur *Agence française de développement*, référence `CONV-26-014`, `60 000 000` XOF ;
  - du `11/12/2026` au `30/11/2028` ;
  - tranches : *Tranche 1* `30 000 000` au `11/12/2026`, *Tranche 2* `30 000 000` au
    `31/12/2026` ;
  - pièces : la convention signée et son budget annexé (champ « Pièces »).
- **Tu dois voir** : la fiche de la convention, avec la jauge des fonds reçus et l'état de
  chaque tranche.
- **Refus à essayer** : des tranches dont le total dépasse le montant de la convention.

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

> **Circuit court (depuis le 14/12/2026)** : toute dépense suit *demande → approbation →
> paiement*. Le demandeur, l'approbateur et le payeur sont trois personnes différentes.
> L'avance ajoute la justification des pièces.

### 4.1 Achat de semences par bon de commande (5 000 000, ligne B1) · *fait*

| # | Profil | Où / quoi | Tu dois voir |
|---|---|---|---|
| 1 | **CP** | Dépenses › « Nouvelle demande » : bon de commande, ligne B1, objet *200 sacs de semences de mil certifiées*, `5 000 000`, fournisseur *Semences du Sahel SARL*, au moins **1 devis** › Soumettre | *Soumise* |
| 2 | **COORD** | Approuver | *Approuvée* ; bon `BC-2026-…` généré et signé ; B1 : 5 000 000 engagés |
| 3 | **COMPTA** | Payer : compte `604`, facture `FAC-0457`, `5 000 000`, virement depuis une banque | *Payée* ; écritures ACH (D 604 / C 401) et BQ (D 401 / C 52x) |

**Refus à essayer** : approuver avec le **DIR** (il n'approuve que les demandes du
coordinateur) ; payer avec une facture de `6 000 000` (écart de 20 % avec le bon).

### 4.2 Petite dépense : carburant (45 000, ligne B3) · *fait (ancien circuit)*

Circuit actuel : **CP** demande (B3, `45 000`) › **COORD** approuve › **COMPTA** paie
(compte `605`, espèces, depuis une caisse) : la dépense est **close**.

**Refus à essayer** : une petite dépense de `150 000` (au-dessus du plafond) ; payer en
espèces depuis une banque.

### 4.3 Avance de mission (300 000, ligne B4)

| # | Profil | Action | Tu dois voir |
|---|---|---|---|
| 1 | **CP** | Demande d'avance, B4, *Mission de supervision à Tillabéri*, `300 000` › Soumettre | *Soumise* |
| 2 | **COORD** | Approuver | *Approuvée* |
| 3 | **COMPTA** | Décaisser l'avance : espèces, depuis *Caisse principale* | *Décaissée*, date limite de justification |
| 4 | **CP** | Déposer les pièces : `270 000` (compte `6181`) + reliquat `30 000` | *Pièces déposées* |
| 5 | **COMPTA** | Contrôler les pièces | *Soldée* |

**Refus à essayer** : avant l'étape 5, le **CP** demande une deuxième avance → refusée.

### 4.4 Le coordinateur demande lui-même (90 000, ligne B2) · *optionnel*

1. **COORD** : nouvelle demande, petite dépense de formation `90 000` › Soumettre.
2. **COORD** : pas de bouton « Approuver » (on n'approuve pas sa propre demande).
3. **DIR** : Approuver. C'est la seule intervention du directeur dans les dépenses.
4. **COMPTA** : Payer (compte `605`, espèces).

### 4.5 Consommer la tranche 1 par activité · *fait (créé par script)*

Huit bons de commande, demandés par le **CP**, approuvés par le **COORD**, payés par le
**COMPTA**, chacun rattaché à une activité :

| Dépense | Activité | Objet | Montant |
|---|---|---|---|
| DEP-2026-0003 | ADSC | Semences de niébé (300 sacs) | 6 000 000 |
| DEP-2026-0004 | ADSC | Engrais NPK, 500 parcelles | 4 500 000 |
| DEP-2026-0005 | ADSC | Transport des semences, 10 villages | 1 700 000 |
| DEP-2026-0006 | ADSC | Balances et bâches, 10 magasins | 2 000 000 |
| DEP-2026-0007 | FP | Honoraires des formateurs, 10 sessions | 4 000 000 |
| DEP-2026-0008 | FP | Restauration des participants | 3 000 000 |
| DEP-2026-0009 | FP | Impression de 500 guides | 800 000 |
| DEP-2026-0010 | MSP | Véhicule et carburant, missions T1 | 2 400 000 |

Avec DEP-2026-0001 (carburant) et DEP-2026-0002 (semences de mil) : **29 444 990
dépensés sur 30 000 000 reçus**.

> Points connus : les dépenses n'ont que leur devis (ni facture ni preuve de paiement
> jointes) ; l'activité ADSC dépasse son budget prévu (19,2 M pour 8 M). Le dossier de
> demande les fait apparaître.

---

## Acte 5 — Le bailleur et les contrôles

### 5.1 Situation des fonds · **COORD** (ou DIR, FIN, COMPTA) · *fait*

- **Où** : Bailleurs : la convention du projet actif s'ouvre d'office.
- **Tu dois voir** : reçu 30 000 000 ; dépenses justifiées 29 444 990 (98,1 %) ; solde
  555 010 = trésorerie du projet ; mention **« Cohérent »**.
- **Si c'est incohérent** : une opération n'est pas imputée au projet. C'est ce que l'outil
  doit détecter.

### 5.2 Rapport financier · **FIN** · *fait*

- **Même écran** › Rapport financier : du `11/12/2026` à aujourd'hui › « Préparer » ›
  « Imprimer ».
- **Tu dois voir** : l'en-tête du bailleur, 4 chiffres clés, l'exécution par ligne avec sa
  jauge, la situation des fonds, les signatures. L'impression ne sort que le rapport.

### 5.3 Demande de la tranche 2 · **FIN**, puis **COORD**, puis **COMPTA** · *fait*

| # | Profil | Où / quoi | Tu dois voir |
|---|---|---|---|
| 1 | **FIN** | Bailleurs › *Pièces de la convention* › « Joindre » : la convention signée (un PDF quelconque) › « Enregistrer les pièces » | la pièce listée ; la fiche affiche « 1 pièce(s) jointe(s) » |
| 2 | **FIN** | Tranche 2 › « Préparer la demande » : du `11/12/2026` au `14/12/2026`, note proposée, ajoute une lettre de demande si tu veux › « Monter le dossier » | « Dossier prêt, à envoyer » ; le dossier s'ouvre |
| 3 | **FIN** | Lis le dossier : rapport par ligne, dépenses groupées par activité avec leurs pièces, avancement des activités › « Imprimer » | un document complet, avec 3 signatures |
| 4 | **COORD** | Bailleurs › Tranche 2 › « Voir le dossier » › « Envoyer au bailleur » | « Envoyée le 14/12/2026 » ; la tranche passe à « Demandée » |
| 5 | **COMPTA** | Tranche 2 › « Enregistrer la réception » : *Banque PRO-AGRI*, `30 000 000` | « Reçue » ; 60 000 000 reçus (100 %) |

**Refus à essayer** :
- le **FIN** n'a pas de bouton « Envoyer au bailleur » sur le dossier qu'il a monté ;
- une fois envoyée, la demande ne se modifie plus ;
- une fin de période dans le futur est refusée.Ω
Ω
### 5.4 Arrêté de caisse · **COMPTA**, puis **FIN** · *fait*

1. **COMPTA** : Trésorerie › cliquer *Caisse PRO-AGRI* › comptage = le solde théorique ›
   « Enregistrer le comptage ».
2. **FIN** : « Valider ».

- **Refus à essayer** : compter 10 000 de moins sans explication → refusé.

### 5.5 Rapprochement bancaire · **COMPTA**, puis **FIN** · *fait*

1. **COMPTA** : cliquer *Banque principale* (la tranche y a été reçue et le paiement y est
   passé) › date du jour › solde du relevé = le solde comptable affiché › « Afficher les
   opérations à pointer » › coche toutes les opérations.
2. L'écart estimé doit être **0** › « Enregistrer le rapprochement ».
3. **FIN** : « Valider ».

- **Refus à essayer** : un relevé inférieur de 1 000 000 avec les mêmes coches → écart non
  nul, pas de validation possible.

### 5.6 Contrôles comptables · **FIN** · *fait*

- **Balance** : équilibrée.
- **Grand livre** : compte `401`, il doit être soldé (fournisseur payé).
- **Écritures** : ouvre l'écriture de paiement. Pas de modification possible ; tu peux
  montrer l'**extourne** sur une écriture de test.

### 5.7 Clôture et états · **COMPTA**, puis **FIN** · *fait*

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

### 6.1 Rapport · **SE**, puis **DIR** · *fait*

1. **SE** : module Rapports › nouveau rapport PRO-AGRI (indicateurs, activités,
   bénéficiaires), période décembre 2026 › Générer › Soumettre.
2. **DIR** : Approuver, puis Publier.

- **Tu dois voir** : les bénéficiaires en **décompte** (sexe, vulnérabilité), aucun nom.

### 6.2 Évaluation · **SE**, puis **COORD** · *fait*

1. **SE** : module Évaluation › *Évaluation à mi-parcours PRO-AGRI* avec une recommandation
   (*Avancer la commande de semences*) › Soumettre.
2. **COORD** : Approuver.

---

## Acte 7 — Achever et clôturer · *fait*

| # | Profil | Action | Résultat |
|---|---|---|---|
| 1 | **CP** puis **COORD** | Avancement final de chaque activité (ADSC +380 producteurs, FP +20 sessions, MSP +12 missions) : le CP déclare, le COORD valide | quantités validées = quantités prévues |
| 2 | **COORD** | « Terminer » chaque activité | ADSC, FP, MSP **achevées** (refusé tant que la quantité validée est insuffisante) |
| 3 | **CP** puis **SE** | 498 producteurs inscrits au projet et servis (semences, 25 kg) ; le SE valide les interventions | IND01 : 500 / 500, calculé depuis le registre |
| 4 | **SE** puis **CP** | Mesure finale d'INDO2 : 500 producteurs formés | INDO2 : 500 / 500 validé |
| 5 | **CP** | Clore le risque *Retard de livraison des semences* | aucun risque ouvert |
| 6 | **SE** puis **COORD** | Évaluation finale : critères efficacité, efficience, durabilité ; recommandation sur le reliquat | approuvée |
| 7 | **SE** puis **DIR** | Rapport final : généré, soumis, approuvé, publié | publié |
| 8 | **DIR** | Clôturer le projet, avec une note de clôture | projet **clôturé** : plus aucune saisie possible |

Bilan : avancement physique 100 %, exécution financière 49,1 % (29 444 990 dépensés sur
60 000 000 reçus). **Reliquat de 30 555 010 XOF** : à restituer au bailleur ou à
reprogrammer (phase 2), comme le dit la recommandation de l'évaluation finale.

---

## Récapitulatif : qui fait quoi

| Profil | Ce qu'il fait dans ce scénario |
|---|---|
| CP | bailleur, projet, activités, mesures validées, bénéficiaires, avancement, risques, **demandes de dépenses** (avec fournisseur, devis, activité), justification des avances |
| COORD | cadre logique validé, avancement validé, **approbation des dépenses**, situation des fonds, **envoi de la demande de tranche** |
| DIR | approbation du projet, approbation des dépenses du coordinateur, publication du rapport |
| SE | cadre logique, indicateurs, mesures, formulaire, validation des interventions, rapports, évaluation |
| COMPTA | fournisseurs, **paiement des dépenses** (compte, facture), réception des fonds, virements, caisse, rapprochement, immobilisation |
| FIN | paramètres, lignes budgétaires, comptes de trésorerie, convention et ses pièces, **dossier de demande de tranche**, validations de trésorerie, rapport financier |

## Ce qui n'est pas couvert

- La saisie terrain (**AGENT**) et la validation superviseur (**SUP**) : il faut créer deux
  comptes de test.
- La gestion des comptes et des rôles (**ADMIN**) : le mot de passe administrateur local
  n'est plus valide.
- Si un dépôt de pièce échoue (devis, bon de livraison), note le message : c'est à corriger
  avant la présentation.
