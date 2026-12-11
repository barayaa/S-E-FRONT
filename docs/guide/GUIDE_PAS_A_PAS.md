# Guide pas à pas : de la création des comptes à la clôture du mois

Version du 11 décembre 2026. Ce guide déroule une recette complète de BINOV, dans l'ordre où
une ONG l'utiliserait : comptes et rôles, projet, suivi-évaluation, collecte, exécution,
bénéficiaires, risques, évaluation, rapports, puis finances (module M11). À chaque étape :
**qui** agit, **où**, **ce qu'on doit voir**, et **pourquoi** la règle existe.

Les règles citées (R1 à R11, B1 à B54) renvoient à
`cadrage/M11_SPEC_BACKEND.md` et `integration/BACKEND_TOPO.md`.

---

## 0. Avant de commencer

### Démarrer l'environnement local

| Élément | Commande | Adresse |
|---|---|---|
| Base et backend | `./start-backend.sh` (dossier `suivie_evaluation`) | API `http://localhost:8080`, Swagger `/swagger-ui.html` |
| Front | `npm start` (dossier `suivie_front`) | `http://localhost:4200` |

Le backend doit être celui de la branche `binov/retours-integration` (toutes les corrections
B31 à B54 et le module M11).

### Comptes de test déjà présents en base locale

| Compte | Rôle | Sert à |
|---|---|---|
| `cp.test@binov.local` | Chef de projet (CP) | créer le projet, demander des dépenses, viser |
| `coord.test@binov.local` | Coordinateur (COORD) | valider les dépenses, approuver |
| `dir.test@binov.local` | Directeur (DIR) | approuver le projet, valider une demande du coordinateur |
| `compta.test@binov.local` | Comptable (COMPTA) | imputer, factures, caisse, paiements, écritures |
| `fin.test@binov.local` | Financier (FIN) | budget, contrôle financier, ordre de paiement, clôture |

Mots de passe : fichiers `*.pw` du dossier temporaire `scratchpad/m11` de la session de
développement (à recopier ailleurs : le dossier peut être vidé). Pour une recette « propre »,
suivez plutôt l'étape 1 et créez vos propres comptes.

---

## 1. Les rôles, et pourquoi ils sont séparés

Le principe directeur : **personne ne valide ce qu'il a lui-même produit**. Chaque circuit a
un auteur et au moins un valideur distinct. C'est ce qu'attendent un bailleur et un auditeur.

| Rôle | Métier | Peut notamment | Ne peut pas |
|---|---|---|---|
| ADMIN | Administrateur technique | créer les comptes, attribuer les rôles, paramètres, audit | **aucun droit métier** : ni projet, ni budget, ni bénéficiaire (choix B8) |
| DIR | Direction | approuver un projet, valider cadre logique et évaluations, publier les rapports, valider une dépense **demandée par un coordinateur** | saisir le cadre logique, valider les autres dépenses |
| COORD | Coordination | créer et piloter les projets, **valider toute dépense**, clôturer les risques, valider les avancements | valider sa propre dépense (elle part au directeur) |
| CP | Chef de projet | créer le projet, structure, équipe, avancements, demandes de dépense, **visa** des bons de commande, service fait | approuver son projet, valider ses propres déclarations |
| SE | Suivi-évaluation | cadre logique, indicateurs et mesures, formulaires, validation finale des collectes, évaluations, rapports | valider ce qu'il a créé lui-même |
| SUP | Superviseur | validation superviseur des collectes, avancements, interventions | validation finale des collectes |
| AGENT | Agent de terrain | collecter, déclarer un avancement, demander une petite dépense ou une avance, service fait | lire les collectes des autres (il ne voit que les siennes, B41) |
| FIN | Financier | budget du projet, **contrôle financier**, signature des bons, **ordre de paiement**, solde des avances, validation des écritures, clôture des mois | exécuter un paiement (R4) |
| COMPTA | Comptable | imputation, bons de commande, factures, **exécution des paiements**, caisse, saisie des écritures | valider ses propres écritures, ordonner un paiement |
| BAIL | Bailleur | lire ce qui lui est partagé | accéder aux projets |

**Pourquoi le comptable et le financier sont deux personnes** : l'un prépare et exécute,
l'autre contrôle et autorise. Celui qui ordonne un paiement n'est jamais celui qui le fait
(R4). C'est la séparation ordonnateur / payeur de la comptabilité publique, reprise par
TOM²PRO.

> Deux manques constatés dans les droits actuels, à arbitrer : le **coordinateur n'a pas
> `report:read`** (il ne voit pas les rapports) et le **chef de projet n'a pas `budget:read`**
> (il ne voit pas l'onglet Budget de son projet ; il voit en revanche le disponible de ses
> lignes au moment de demander une dépense).

---

## 2. Étape 1 — Créer les comptes et attribuer les rôles (ADMIN)

**Où** : Administration → **Utilisateurs** → « Ajouter un utilisateur ».

1. Saisir prénom, nom, adresse électronique. Aucun mot de passe : le serveur en génère un,
   **affiché une seule fois** à l'écran. Le transmettre à la personne par un canal sûr.
2. Ouvrir la fiche de l'utilisateur → « Attribuer un rôle » : choisir le rôle et son
   **périmètre** :
   - **Organisation** : tous les projets (DIR, COORD, FIN, COMPTA en général) ;
   - **Projet** : un seul projet (un CP, une équipe projet) ;
   - **Zone** (région, département, commune, village) : un superviseur ou un agent de terrain.
3. À la première connexion, la personne doit changer son mot de passe.
4. Chacun peut ensuite, dans **Mon profil**, modifier son nom et son téléphone (B17), voir
   ses sessions et activer la double authentification.

**Ce qu'on doit voir** : chaque personne ne voit dans le menu que les modules de ses rôles.

**Pourquoi** :
- l'administrateur crée les comptes mais n'a aucun droit métier (B8) : un informaticien ne doit
  pas pouvoir modifier un budget ou lire des bénéficiaires ;
- un mot de passe temporaire généré par le serveur évite qu'un mot de passe circule en clair ;
- la double authentification : si elle est active, la connexion demande le code (réponse
  `MFA_REQUIRED`, B50) ; un code faux compte comme un échec et finit par verrouiller le compte.

**À essayer** : se connecter en AGENT et constater qu'il ne voit pas le module Comptabilité.

---

## 3. Étape 2 — Référentiels (CP ou COORD, et ADMIN pour la géographie)

**Où** : Projets et programmes → « Bailleurs, partenaires et secteurs » ; Administration →
Structure et référentiels (géographie).

1. Créer les **bailleurs** (ex. Union européenne), les **partenaires** de mise en œuvre, les
   **secteurs** d'intervention (ex. SANTE, AGRI) (B26).
2. Vérifier que les régions, départements, communes et villages existent.

**Pourquoi** : ce sont des listes fermées. Un projet choisit dedans au lieu de saisir du texte
libre, ce qui permet ensuite de consolider par bailleur, secteur ou zone.

---

## 4. Étape 3 — Créer le projet (CP ou COORD)

**Où** : Projets et programmes → « Nouveau projet » (fenêtre en 6 étapes).

1. **Informations générales** : code, nom, objectif général, dates. Facultatif : rattacher à
   un **programme** (un seul niveau : un programme ne dépend pas d'un autre programme).
2. **Périmètre** : zones, secteurs, partenaires, **financements** (plusieurs bailleurs
   possibles, B25 ; le premier est le bailleur principal).
3. **Ressources** : budget total et devise, cible de bénéficiaires, responsable, équipe.
4. **Structure et budget** : axes stratégiques (facultatifs) → composantes → sous-composantes,
   chacune avec son budget.
5. **Échéances** : jalons du projet.
6. **Récapitulatif**, puis enregistrer.

Ensuite, dans la fiche du projet, onglet **Activités** : chaque activité est rattachée à une
sous-composante, avec quantité prévue, unité et **budget prévu** (V75).

**Règles contrôlées** :
- budget des composantes ≤ budget du projet ; sous-composantes ≤ composante ; activités ≤
  sous-composante (sinon `BUDGET_OVERFLOW`) ;
- un **axe n'a pas de budget propre** : il vaut la somme de ses composantes (B52) ;
- on peut détacher une composante de son axe et déplacer une sous-composante (B52) ;
- un projet en préparation **jamais soumis** peut être supprimé (B27).

**Pourquoi** : la structure budgétée est la colonne vertébrale du suivi. Elle sert à
l'avancement, au budget, puis à l'imputation analytique des dépenses (M11).

---

## 5. Étape 4 — Faire approuver le projet

| Action | Qui | Effet |
|---|---|---|
| Soumettre | CP ou COORD | EN_PREPARATION → SOUMIS |
| Approuver | **DIR** | SOUMIS → APPROUVÉ |
| Renvoyer ou rejeter (avec motif) | COORD ou DIR | retour en préparation, ou rejet |
| Démarrer | CP, COORD ou DIR | APPROUVÉ → EN COURS |
| Suspendre / reprendre | COORD ou DIR | EN COURS ↔ SUSPENDU |
| Clôturer | CP, COORD ou DIR | CLÔTURÉ |

**Pourquoi** : seule la direction engage l'organisation sur un projet. Celui qui le monte ne
l'approuve pas.

---

## 6. Étape 5 — Cadre logique (SE, validé par COORD ou DIR)

**Où** : module Cadre logique (M02).

1. Le SE saisit la hiérarchie **Impact → Effets → Produits**, les hypothèses, et relie les
   activités du projet aux produits.
2. Il soumet. COORD ou DIR valide, puis publie. Toute modification ultérieure crée une
   nouvelle version.

**Pourquoi la hiérarchie stricte** (B19) : c'est la norme du cadre logique demandée par les
bailleurs. Les liens de causalité plus libres passent par la « théorie du changement »,
disponible dans le même module.

---

## 7. Étape 6 — Indicateurs et mesures (SE, validés par un autre)

**Où** : module Indicateurs (M03).

1. Le SE crée l'indicateur : **type** (quantitatif, pourcentage, ratio, qualitatif),
   **niveau** (impact, effet, produit, activité), **fréquence** : listes fermées (B22).
2. Il pose les cibles par période et les désagrégations (sexe, âge…).
3. Il saisit les mesures :
   - quantitatif : une valeur ;
   - ratio ou pourcentage : numérateur et dénominateur (le serveur calcule) ;
   - qualitatif : un texte décrivant la situation observée.
4. Une autre personne (CP, COORD, DIR ou un autre SE) **valide** la mesure.

**Règles** : seules les mesures validées comptent dans la performance ; une mesure ventilée
(ex. « Femmes ») détaille la mesure globale et ne s'y ajoute pas (B21) ; un pourcentage est
borné à 0–100.

---

## 8. Étape 7 — Collecte de données (SE, AGENT, SUP)

**Où** : module Collecte (M04).

1. Le SE conçoit un formulaire, le publie.
2. L'AGENT saisit des collectes (sur le terrain, l'application Android hors ligne est prévue
   à part). Il ne voit que **ses** collectes (B41).
3. Le SUP fait la validation superviseur ; le SE la validation finale, **jamais sur une
   collecte qu'il a lui-même créée ou importée**.
4. **Données venues d'ailleurs** :
   - fichier : « Importer des données » (Kobo, ODK, SurveyCTO, tableur), les colonnes sont
     reliées aux questions ;
   - **connecteur** : « Connecteurs Kobo / ODK » (B43) : adresse du serveur, formulaire
     source, jeton Kobo ou compte ODK Central ; « Tester et relier les champs », puis
     « Synchroniser maintenant » ou automatiquement toutes les 30 minutes.

**Pourquoi** :
- le jeton du connecteur est chiffré et jamais renvoyé au navigateur ;
- le serveur n'appelle que des adresses publiques en HTTPS, pour qu'un connecteur ne puisse
  pas viser le réseau interne ;
- les collectes importées arrivent « soumises » et suivent la même validation que les autres.

---

## 9. Étape 8 — Suivi de l'exécution (CP, AGENT, SUP, COORD)

**Où** : module Suivi de l'exécution (M05) et onglet Activités du projet.

1. L'agent ou le CP **déclare** un avancement (quantité réalisée, preuves).
2. Un autre (CP, COORD ou SUP) le **valide** : on ne valide jamais sa propre déclaration (B28).
3. Une activité ne se **termine** que lorsque la quantité validée atteint la quantité prévue
   (B13) : le bouton « Terminer » l'indique.
4. Actions correctives et missions de terrain : le chef de mission déclare lui-même son
   départ et son retour (B31).

**Pourquoi** : l'avancement se mesure en quantités validées, pas en pourcentage déclaré. C'est
plus robuste, et la preuve (document finalisé du même projet, B38) est vérifiée.

---

## 10. Étape 9 — Bénéficiaires et interventions (AGENT, SE, SUP)

**Où** : module Bénéficiaires (M08).

1. L'agent enregistre un bénéficiaire. Les doublons sont détectés à la saisie.
2. Il l'inscrit au projet, puis saisit une **intervention** (ex. remise de semences).
3. SE ou SUP valide l'intervention : **pas son auteur** (B40).

**Pourquoi** : les bénéficiaires uniques et les interventions validées alimentent les
indicateurs et les rapports. Les données nominatives restent protégées (voir étape 12).

---

## 11. Étape 10 — Risques (CP, COORD, SE)

**Où** : module Risques (M09).

1. Créer le risque (probabilité × impact), désigner un responsable **de l'organisation** (B33).
2. Ajouter des mesures d'atténuation, faire des points d'avancement (l'historique est
   consultable, B39).
3. Vérifier l'efficacité d'une mesure : seulement si elle est engagée ou réalisée, une fois,
   et **jamais par son responsable** (B34).
4. Clôturer le risque : CP, COORD (B35) ou SE.

---

## 12. Étape 11 et 12 — Évaluation et rapports

**Évaluation (M07)** : le SE ou le COORD la crée et la soumet ; COORD, DIR ou SE l'approuve et
la publie, **mais pas celui qui l'a soumise** (B45). Les recommandations sont suivies jusqu'à
leur clôture.

**Rapports (M06)** : CP, SE ou DIR génère un rapport (projets, indicateurs, mesures,
activités, risques, évaluations, bénéficiaires).
- Le contenu est limité aux projets de celui qui le demande, sur la période choisie (B46, B47).
- Le rapport « bénéficiaires » est un **décompte** (projet, sexe, vulnérabilité) : **aucun nom**
  dans un rapport stocké et partageable. Les listes nominatives passent par les exports M8,
  réservés aux rôles habilités.
- Revue : soumis → approuvé par **un autre que l'auteur** → publié ; on ne publie pas un
  brouillon (B48). Partage nominatif ou par rôle (B49).

---

## 13. Étape 13 — Finances (module M11)

Le cœur de la règle : **aucune dépense n'est payée sans la validation du coordinateur** (R1).

### 13.1 Paramétrage (FIN, une seule fois)

**Où** : Finances et comptabilité → **Plan de comptes**.
1. « Installer le plan SYCEBNL par défaut » : 36 comptes usuels d'une ONG et 4 journaux
   (ACH achats, BQ1 banque, CA1 caisse, OD opérations diverses). **À faire valider par
   l'expert-comptable.** On ajoute ensuite ses sous-comptes (ex. 6056 sous 605).
2. Onglet **Paramètres et fournisseurs** : plafond des petites dépenses (100 000), devis
   exigés (3 au-delà de 3 000 000), tolérance facture / bon (5 %), délais de justification
   (2 jours petite dépense, 7 jours avance), visa du chef de projet.
3. Le comptable crée les **fournisseurs** (même onglet).

**Pourquoi SYCEBNL** : c'est le référentiel OHADA obligatoire pour les ONG depuis 2024. Une
seule saisie produit l'écriture générale, l'imputation analytique (projet, composante,
activité, bailleur, zone) et l'imputation budgétaire (ligne), comme dans TOM²PRO.

### 13.2 Budget du projet (FIN)

**Où** : fiche du projet → onglet **Budget**. Le financier crée les lignes budgétaires (code,
libellé, montant, devise). Exemple de la recette : B1 Intrants 12 000 000, B2 Fonctionnement
1 500 000, B3 Déplacements 2 000 000.

Le **disponible** d'une ligne est calculé, jamais saisi :
`disponible = budget − engagé − payé − en attente`.

### 13.3 Fonds disponibles (COMPTA puis FIN)

Tant que la réception des tranches des bailleurs (lot 4) n'est pas livrée, on enregistre les
fonds par une écriture d'opérations diverses :
1. le comptable saisit `D 521 Banque / C 458 Fonds reçus` (Comptabilité → Nouvelle écriture) ;
2. le financier la **valide** (pas le comptable : on ne valide pas sa propre écriture) ;
3. pour alimenter la caisse : `D 571 Caisse / C 521 Banque`, même circuit.

**Pourquoi** : un paiement est refusé si la banque ou la caisse n'a pas le solde suffisant.

### Comment se pilote une dépense à l'écran

Finances et comptabilité → onglet **Dépenses** :
- « **À traiter par moi** » (coché par défaut) : la corbeille de chacun, ce qui attend **son**
  action ; « Justifications en retard » : les avances et petites dépenses à relancer ;
- « **Nouvelle demande** » : circuit, projet, ligne budgétaire (avec son disponible), objet,
  montant, devis ;
- la **fiche** d'une dépense montre la frise du circuit, les pièces, la trace (qui, quand,
  commentaire) et les écritures produites ; à droite, « **À faire** » ne propose que les
  actions permises à la personne connectée, chacune avec son petit formulaire.

### 13.4 Achat avec bon de commande (exemple : 200 sacs de semences, 5 000 000)

| # | Qui | Action | État après | Contrôle du serveur |
|---|---|---|---|---|
| 1 | CP | Demande d'achat, ligne B1, devis joints, soumettre | SOUMIS | au moins un devis |
| 2 | COMPTA | Imputer (compte 604, axes analytiques) | IMPUTÉ | compte de charge actif |
| 3 | FIN | Contrôle financier, déclarer la dépense éligible | CONTRÔLÉ | disponible suffisant, 3 devis au-delà de 3 000 000 |
| 4 | COMPTA | Préparer le bon de commande (fournisseur, lignes) | CONTRÔLÉ | numéro BC-2026-xxxx |
| 5 | FIN | Signer le bon | ENGAGÉ | **le montant est réservé** sur la ligne |
| 6 | CP | Visa (conformité au plan d'activités) | VISÉ | |
| 7 | **COORD** | **Valider** | VALIDÉ | jamais le demandeur ; DIR seulement si le demandeur est COORD |
| 8 | CP ou AGENT | Service fait (bon de livraison) | LIVRÉ | au moins une pièce |
| 9 | COMPTA | Facture | LIQUIDÉ | écart facture / bon ≤ 5 % ; **écriture d'achat** `D 604 / C 401` |
| 10 | FIN | Ordre de paiement | PAIEMENT ORDONNÉ | |
| 11 | COMPTA | Paiement (virement, chèque, espèces) | PAYÉ | ni le demandeur, ni le valideur, ni l'ordonnateur ; trésorerie suffisante ; **écriture** `D 401 / C 521` |

**Ce qu'on doit voir à la fin** : la ligne B1 a 5 000 000 payés, 0 engagé ; le compte 401 est
soldé ; la banque a diminué de 5 000 000 ; la dépense porte ses deux écritures (ACH, BQ1) et
sa trace complète (qui, quand, commentaire, pièces).

### 13.5 Petite dépense (exemple : carburant 45 000)

| # | Qui | Action | Contrôle |
|---|---|---|---|
| 1 | CP ou AGENT | Demande, soumettre | **≤ plafond** (au-delà : refus, un bon de commande est obligatoire) ; alerte si fractionnement |
| 2 | COMPTA | Imputer (605) | disponible vérifié ici (pas de contrôle financier pour les petites dépenses) |
| 3 | **COORD** | **Valider** | |
| 4 | COMPTA | Décaisser en caisse | écriture `D 605 / C 571` ; date limite de justification |
| 5 | Demandeur | Justifier : pièces + reliquat rendu | pièces + reliquat = montant décaissé |
| 6 | COMPTA | Contrôler les pièces | reliquat : écriture `D 571 / C 605` ; dépense close |

### 13.6 Avance au personnel (exemple : mission 300 000)

| # | Qui | Action | Contrôle |
|---|---|---|---|
| 1 | CP ou AGENT | Demande d'avance, soumettre | **refus si une avance précédente n'est pas soldée** |
| 2 | COMPTA | Imputer (6181) | |
| 3 | FIN | Contrôle financier | disponible |
| 4 | **COORD** | **Valider** | |
| 5 | COMPTA | Verser | écriture `D 421 / C 571` |
| 6 | Demandeur | Justifier (pièces 270 000 + reliquat 30 000) | |
| 7 | COMPTA | Contrôler | écritures `D 6181 / C 421` et `D 571 / C 421` |
| 8 | FIN | Solder | compte 421 de l'avance à zéro, sinon refus |

### 13.7 Quand le coordinateur demande lui-même

Le coordinateur crée une demande : au moment de valider, il est **refusé**
(`SELF_VALIDATION_FORBIDDEN`), et la demande part au **directeur**, qui la valide (R2, R3).
C'est la seule intervention du directeur dans les dépenses courantes.

### 13.8 Rejets

À chaque étape, celui qui doit agir peut **rejeter**, avec un motif d'au moins 5 caractères
(R10). La demande revient au demandeur en brouillon, le montant engagé est libéré ; si la
facture était déjà enregistrée, son écriture est **extournée** automatiquement. Des pièces
justificatives refusées renvoient seulement à la justification.

### 13.9 Contrôles comptables et clôture (FIN)

**Où** : Finances et comptabilité.
- **Balance** (par devise, par classe) : elle doit être équilibrée.
- **Grand livre** : saisir `401`, `421`, `521`, `571` ou `6` pour suivre un compte.
- **Écritures** : une écriture validée ne se modifie ni ne se supprime ; on l'annule par une
  **extourne**, et les deux restent visibles (R5). La numérotation est continue par journal.
- **Périodes** : clôturer le mois (le plus ancien d'abord, sans brouillon restant). Plus
  aucune écriture n'y entre ensuite (R7).

**Pourquoi** : ce sont les garanties qu'un expert-comptable ou un auditeur vérifie en
premier. La base de données elle-même refuse de modifier une écriture validée.

### 13.10 Trésorerie (FIN, COMPTA)

**Où** : Finances et comptabilité › Trésorerie.
1. **FIN** : « Rattacher la banque et la caisse principales » (une seule fois), puis
   « Nouveau compte » pour chaque banque ou caisse de projet. Le logiciel crée le sous-compte
   (`5211`, `5711`…) et un journal dédié (`BQ2`, `CA2`…). Du numéro bancaire, il ne garde que
   les 4 derniers caractères.
2. **COMPTA** : « Virements internes » › préparer un virement (ex. banque projet → caisse
   projet, 500 000). **FIN** le valide : deux écritures passent par le compte `585`. Un rejet
   exige un motif ; un solde insuffisant est refusé à la validation.
3. **COMPTA** : cliquer sur une caisse › « Enregistrer le comptage ». Le solde théorique vient
   du grand livre ; un écart doit être expliqué. **FIN** valide l'arrêté.
4. **COMPTA** : cliquer sur une banque › date et solde du relevé › « Afficher les opérations à
   pointer » › cocher celles du relevé › « Enregistrer le rapprochement ». **FIN** le valide,
   à écart nul uniquement.
5. Au paiement d'une dépense, le comptable choisit « Payé depuis » : la caisse pour les
   espèces, une banque pour un virement ou un chèque, dans la devise de la dépense.

**Pourquoi** : chaque compte a sa propre numérotation de pièces, et chaque mouvement est
préparé par une personne et validé par une autre.

### 13.11 Conventions bailleurs (FIN, COMPTA, COORD, DIR)

**Où** : Finances et comptabilité › Bailleurs, puis choisir le projet.
1. **FIN** : « Nouvelle convention » : bailleur, référence, montant, période, règles
   d'éligibilité et tranches prévues. Le total des tranches ne peut dépasser la convention.
2. **COMPTA** : sur une tranche, « Enregistrer la réception » sur un compte bancaire :
   écriture débit banque / crédit `458` « fonds reçus du bailleur ». Une tranche échue non
   reçue apparaît « En retard ».
3. **COORD, DIR, FIN, COMPTA** : la **situation des fonds** compare le reçu, les dépenses
   justifiées (achats et charges du projet, hors dotations aux amortissements), le solde à
   justifier et la trésorerie du projet. Les deux derniers doivent être égaux, sinon une
   opération manque ou est mal imputée.
4. **Rapport financier** : période › « Préparer » › « Imprimer ». Il donne, par ligne
   budgétaire, le budget, le dépensé sur la période et en cumul, le disponible et le taux.

### 13.12 Clôture de l'exercice (COMPTA, FIN)

**Où** : Finances et comptabilité › Clôture et états.
1. **COMPTA ou FIN** : enregistrer les immobilisations (compte de classe 2, valeur, durée),
   puis « Passer les dotations » de l'année : débit `681`, crédit `28x` au 31 décembre, au
   prorata des mois, une seule fois par an.
2. Bilan et compte de résultat simplifiés, par devise ; bouton « Imprimer ». Ils restent
   **provisoires** tant que l'exercice n'est pas clôturé et doivent être validés par
   l'expert-comptable.
3. **FIN** : clôturer les mois de janvier à novembre, ne laisser aucun brouillon, puis
   « Clôturer l'exercice ». Le résultat est porté au compte `130`, décembre est clôturé, et
   plus aucune écriture n'est acceptée sur l'année, même dans un mois jamais ouvert.
4. « Exporter les écritures (CSV) » : base de la reprise dans TOM²PRO.

> Ne clôturez pas 2026 dans la base de démonstration : l'année serait verrouillée. La
> clôture a été vérifiée sur une copie de la base.

---

## 14. Les refus à essayer (ils doivent tous échouer)

| Essai | Qui | Résultat attendu | Règle |
|---|---|---|---|
| Valider sa propre demande de dépense | COORD demandeur | refus `SELF_VALIDATION_FORBIDDEN` | R3 |
| Valider la demande d'un CP | DIR | refus | R2 |
| Décaisser ou faire le service fait avant la validation | COMPTA, CP | refus | R1 |
| Payer sans ordre de paiement | COMPTA | refus | R8 |
| Exécuter le paiement qu'on a ordonné | FIN (ou une personne ayant les deux droits) | refus `PAYMENT_SEPARATION_REQUIRED` | R4 |
| Petite dépense de 150 000 | CP | refus (plafond) | 4.2 |
| Deuxième avance non soldée | CP | refus | 4.3 |
| Facture 20 % au-dessus du bon | COMPTA | refus (écart à faire valider) | 4.1 |
| Pièces + reliquat ≠ montant versé | Demandeur | refus | 4.2 |
| Rejet sans motif | n'importe qui | refus | R10 |
| Modifier ou supprimer une écriture validée | COMPTA, FIN | refus | R5 |
| Écriture déséquilibrée | FIN à la validation | refus | R6 |
| Écriture dans un mois clôturé | COMPTA | refus | R7 |
| Valider sa propre écriture | COMPTA | pas de bouton « Valider » | R3 |
| Valider sa propre mesure, intervention, évaluation, rapport | auteur | refus | B28, B40, B45, B48 |
| Lire les collectes d'un autre agent | AGENT | absentes de sa liste | B41 |
| Valider son propre virement, arrêté ou rapprochement | COMPTA | refus | séparation |
| Rapprochement avec un écart | FIN | refus | lot 3 |
| Payer en espèces depuis une banque | COMPTA | refus | lot 3 |
| Tranches supérieures à la convention | FIN | refus | lot 4 |
| Recevoir une tranche en caisse ou deux fois | COMPTA | refus | lot 4 |
| Écriture dans un exercice clôturé | COMPTA | refus | lot 5 |

---

## 15. Les choix, et comment les expliquer

| Choix | Pourquoi |
|---|---|
| Le coordinateur valide toute dépense | Décision de l'organisation : un seul point de décision, identifiable, avant tout décaissement. |
| Le directeur seulement pour les demandes du coordinateur | Garantit que personne ne se valide lui-même, sans alourdir les dépenses courantes. |
| Comptable ≠ financier, ordonnateur ≠ payeur | Séparation des tâches de la comptabilité publique (TOM²PRO) : une fraude exige alors deux complices. |
| Engagement à la signature du bon | Le disponible reflète ce qui est déjà promis au fournisseur, pas seulement ce qui est payé. |
| Pas de paiement sans service fait ni facture | On ne paie que ce qui a été livré et facturé au bon prix. |
| Écritures générées automatiquement | Une seule saisie métier ; la comptabilité ne peut pas diverger des dépenses. |
| Écritures immuables, extourne | Exigence du référentiel comptable : l'historique est une preuve. |
| Mois clôturés | Les états remis à un bailleur ne changent plus après coup. |
| Disponible calculé, jamais saisi | Impossible d'avoir un budget « à jour » à la main mais faux. |
| Jamais deux devises additionnées | Un total XOF + EUR n'a pas de sens ; chaque état est ventilé par devise. |
| Plan SYCEBNL par défaut | Référentiel OHADA obligatoire pour les ONG ; point de départ à valider par l'expert-comptable. |
| Administrateur sans droit métier | Un compte technique compromis ne donne accès ni aux budgets ni aux bénéficiaires. |
| Rapports sans noms | Un rapport se partage ; une liste de personnes ne doit pas circuler par ce biais. |
| Connecteurs côté serveur | Le jeton Kobo/ODK ne transite jamais par le navigateur. |
| Virement validé par une autre personne, via le 585 | Chaque sortie de fonds a deux signatures ; le 585 montre les fonds en transit. |
| Situation des fonds avec contrôle de cohérence | Le reçu moins le justifié doit se retrouver en banque et en caisse : c'est la première question d'un auditeur de bailleur. |
| Pas d'écriture d'à-nouveaux | Les soldes d'ouverture sont recalculés sur tout l'historique : une écriture AN les compterait deux fois. |
| Collecte hors ligne dans l'app Android | Le terrain est sans réseau ; le site web reste pour la conception, la validation et l'import. |

---

## 16. Ce qui n'est pas encore livré

| Sujet | État |
|---|---|
| Validation des montages comptables (458, 585, 130, états) par l'expert-comptable | à faire, hors logiciel |
| Gabarit exact de l'export TOM²PRO | CSV générique livré, gabarit à confirmer |
| Licence du module M11 (refus « module non souscrit ») | non géré par le backend |
| Validation des petites dépenses par état de caisse groupé | prévue en paramètre, non livrée |
| Application Android de collecte hors ligne | projet séparé |

Vérifications faites en conditions réelles sur le backend local : socle comptable (14
contrôles), chaîne de la dépense (67), trésorerie, bailleurs, immobilisations et états
(58), clôture annuelle sur une copie de la base (14), tous réussis.
