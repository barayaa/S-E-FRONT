# Cadrage M11 : gestion financière

Statut : proposition à valider (9 décembre 2026). Aucun code n'est écrit : ce document sert de
base de discussion avec la direction et l'expert-comptable, puis de cahier des charges pour le
backend.

## En bref

- La gestion financière devient un **module complémentaire M11**, vendu en option. La base garde
  un suivi budgétaire léger.
- M11 tient une **vraie comptabilité de projet** conforme au **SYCEBNL** (référentiel OHADA des
  ONG), sur le modèle de **TOM²PRO** : une seule saisie alimente la comptabilité générale,
  l'analytique et le budget.
- **Toute dépense est validée par le coordinateur** avant d'être payée.
- Trois circuits : **avec bon de commande**, **petite dépense** sans bon de commande, **avance**
  au personnel de terrain.
- Deux métiers financiers séparés : le **comptable** prépare et exécute, le **financier**
  contrôle et autorise. Personne ne paie ce qu'il a lui-même ordonné.
- Les écritures sont **générées automatiquement** à chaque étape validée et ne se modifient
  jamais après validation.
- L'annexe A déroule un **mois complet** avec les écritures, la balance et les états.

## Glossaire

| Terme | Sens |
|---|---|
| SYCEBNL | Système comptable OHADA des entités à but non lucratif (associations, fondations, projets de développement) |
| PTBA | Plan de travail et budget annuel du projet |
| BC | Bon de commande |
| PV de réception | Procès-verbal qui constate la livraison ou le service fait |
| Engagement | Réservation d'un montant sur une ligne budgétaire, avant toute dépense réelle |
| Liquidation | Constat de la dette : service fait et facture conforme |
| Ordonnancement | Ordre de payer donné par le financier |
| Imputation | Affectation d'une opération à un compte, à des axes analytiques et à une ligne budgétaire |
| Extourne | Écriture inverse qui annule une écriture erronée, sans l'effacer |
| Arrêté de caisse | Comptage des espèces comparé au solde de la caisse dans les comptes |
| Rapprochement bancaire | Comparaison du relevé de la banque avec le journal de banque |

## 1. Positionnement

| Niveau | Contenu | Offre |
|---|---|---|
| **Suivi budgétaire léger** (base, M01 + M05) | Budget par projet, composante et activité ; dépenses déclarées avec justificatif ; taux de consommation | Inclus dans tous les packs |
| **M11 Gestion financière** (complément) | Comptabilité de projet conforme SYCEBNL, chaîne complète de la dépense avec circuit de validation, trésorerie, fonds des bailleurs, clôture et audit | Option payante |

Règles d'offre :

- M11 exige **M01** : toute dépense se rattache à un projet et à une ligne budgétaire.
- M11 peut être acheté avec le pack Essentiel, le pack S&E complet, ou seulement avec M01.
- Quand M11 est actif, le suivi léger de M05 **n'est plus saisi à la main** : il est alimenté par
  les dépenses payées dans M11. Une seule saisie, une seule vérité.
- Sans M11, une ONG peut importer ses dépenses depuis son outil comptable (CSV).
- M11 **tient une vraie comptabilité de projet**, en partie double, conforme au référentiel
  comptable OHADA applicable aux ONG (voir section 2). Il s'inspire de TOM²PRO : une seule saisie
  alimente à la fois la comptabilité générale, l'analytique et le budget.
- L'export vers un autre logiciel comptable (TOM²PRO, Sage…) reste possible pour les ONG qui
  gardent leur outil.

## 2. Cadre comptable

### 2.1 Référentiel

- **SYCEBNL** : Système comptable des entités à but non lucratif de l'OHADA (Acte uniforme publié
  au Journal officiel de l'OHADA en février 2023, en vigueur depuis le **1er janvier 2024**). Il
  vise notamment les associations, fondations et projets de développement : c'est le référentiel
  des ONG clientes en zone OHADA.
- Le plan de comptes, les journaux, les états financiers et la clôture suivent ce référentiel.
- Le plan de comptes est **paramétrable par organisation** (ajout de sous-comptes), mais les
  comptes du référentiel ne se suppriment pas.
- **À faire valider par un expert-comptable** avant développement : le plan de comptes livré par
  défaut, les schémas d'écritures de la section 2.4 et le traitement des financements affectés
  (fonds reçus d'un bailleur pour un usage précis, à suivre jusqu'à leur emploi).

### 2.2 Principe repris de TOM²PRO : une saisie, trois imputations

Chaque opération validée est imputée en même temps sur trois plans :

| Plan | Question | Exemple |
|---|---|---|
| **Général** (partie double) | Quel compte ? | Achats de fournitures / Fournisseur |
| **Analytique** | Pour quoi et pour qui ? | Projet, composante, activité, bailleur, zone |
| **Budgétaire** | Sur quelle ligne du budget ? | Ligne « Intrants agricoles » du PTBA |

- Les axes analytiques sont ceux déjà présents dans BINOV (projet, composante, activité, zone)
  plus le bailleur et la catégorie de dépense : pas de ressaisie, la structure du projet sert
  directement de plan analytique.
- La qualité des rapports dépend de l'imputation à la saisie : le comptable ne peut pas valider
  une imputation incomplète (compte, axes analytiques et ligne budgétaire obligatoires).

### 2.3 Les quatre phases de la dépense

Le circuit de validation (section 4) suit les phases classiques de l'exécution d'une dépense,
comme dans les projets financés par les bailleurs :

| Phase | Ce qui se passe | Dans BINOV | Effet comptable |
|---|---|---|---|
| **Engagement** | On réserve le montant | Bon de commande signé (FIN), puis validé (COORD) ; montant réservé dès la signature | Comptabilité d'engagement : la ligne budgétaire est réservée, pas d'écriture générale |
| **Liquidation** | On constate la dette | Service fait + facture rapprochée (COMPTA) | Écriture : charge (ou immobilisation) au débit / fournisseur au crédit |
| **Ordonnancement** | On ordonne de payer | Ordre de paiement (FIN) | Pas d'écriture : autorisation |
| **Paiement** | L'argent sort | Paiement (COMPTA) | Écriture : fournisseur au débit / banque ou caisse au crédit |

Les petites dépenses suivent les mêmes phases, regroupées : la validation du coordinateur vaut
engagement, et le décaissement avec pièce vaut liquidation et paiement.

### 2.4 Écritures générées automatiquement

Les écritures ne sont **pas saisies à la main** pour les opérations du circuit : BINOV les génère
à partir de chaque étape validée, ce qui garantit le lien entre la pièce, la validation et
l'écriture.

| Opération | Journal |
|---|---|
| Facture fournisseur liquidée | Achats |
| Paiement par banque | Banque (un journal par compte bancaire) |
| Décaissement en espèces | Caisse (un journal par caisse) |
| Avance au personnel, puis sa justification | Caisse ou banque, puis opérations diverses |
| Fonds reçus d'un bailleur | Banque |
| Transfert entre comptes (banque vers caisse) | Banque et caisse, par un compte de virements internes |
| Écritures manuelles (régularisations, amortissements) | Opérations diverses, réservées au comptable et visées par le financier |

Règles de tenue :

- Partie double stricte : chaque écriture est équilibrée (total débit = total crédit).
- Numérotation chronologique continue par journal, sans trou.
- Une écriture validée **ne se modifie ni ne se supprime** : on la corrige par une écriture
  d'extourne, qui garde la trace.
- Chaque écriture porte sa pièce justificative (lien vers la bibliothèque M10).
- Une période clôturée est verrouillée : aucune écriture ne peut y être ajoutée.

### 2.5 États produits

| État | Usage |
|---|---|
| Journaux, grand livre, balance générale | Tenue et contrôle de la comptabilité |
| Grand livre et balance analytiques | Coûts par projet, composante, activité, bailleur, zone |
| Exécution budgétaire | Budget, engagé, liquidé, payé, disponible, par ligne |
| Rapprochement bancaire | Relevé de la banque pointé contre le journal de banque |
| États financiers SYCEBNL | Fin d'exercice, selon les modèles du référentiel |
| Rapports financiers bailleurs | Emplois des fonds par bailleur, au format de chaque bailleur |
| Demandes de fonds au bailleur | Justification des dépenses pour obtenir la tranche suivante |

## 3. Règle centrale : le coordinateur valide toute dépense

**Aucune dépense n'est payée sans la validation du coordinateur (COORD).** Quel que soit le
type de dépense, le circuit se termine par sa validation, et seul le décaissement vient après.

```
Saisie → contrôles intermédiaires → VALIDATION COORDINATEUR → décaissement / paiement → justification
```

- Le coordinateur ne peut pas valider une dépense qu'il a lui-même demandée : elle passe alors au
  directeur (DIR). C'est la seule exception, pour garantir qu'une personne ne se valide jamais
  elle-même.
- Deux métiers financiers distincts encadrent la validation du coordinateur :
  - le **comptable** (COMPTA) prépare et exécute : imputation, pièces, factures, caisse, paiement ;
  - le **financier** (FIN, responsable administratif et financier) contrôle et autorise : budget,
    règles du bailleur, règles d'achat, ordre de paiement.
- Celui qui prépare un paiement n'est jamais celui qui l'autorise : le comptable exécute ce que le
  financier a ordonné, après la validation du coordinateur.
- Le décaissement n'est jamais fait par le demandeur ni par le coordinateur.
- Un rejet, à n'importe quelle étape, exige un motif écrit et renvoie au demandeur.
- Chaque étape garde la trace : qui, quand, quel commentaire, quelles pièces.

## 4. Trois circuits de dépense

### 4.1 Dépense avec bon de commande (achats, prestations, travaux)

```
 1. Demande d'achat              CP ou agent   besoin, ligne budgétaire, montant estimé, devis
 2. Imputation et pièces         COMPTA        code comptable et code bailleur, devis complets
 3. Contrôle financier           FIN           disponible sur la ligne, dépense éligible chez le
                                               bailleur, règles d'achat (nombre de devis)
 4. Bon de commande              COMPTA        préparé : fournisseur retenu, montant engagé
                                 FIN           signé : le montant est réservé sur la ligne
 5. Visa du chef de projet       CP            conformité au plan d'activités
 6. VALIDATION COORDINATEUR      COORD         décision finale
 7. Réception / service fait     CP ou agent   bon de livraison, PV de réception
 8. Facture                      COMPTA        rapprochement commande ↔ réception ↔ facture
 9. Ordre de paiement            FIN           autorise le paiement
10. Paiement                     COMPTA        virement, chèque ou espèces, avec preuve
```

- Dès la signature du bon de commande (4), le montant est **engagé** : il n'est plus disponible
  sur la ligne.
- Le paiement (10) n'est possible que si la commande est validée par le coordinateur (6), que le
  service fait (7) est constaté **et** que le financier a donné l'ordre de paiement (9).
  On ne paie pas ce qui n'est pas livré.
- Écart entre facture et commande au-delà d'un seuil (ex. 5 %) : retour au financier puis au
  coordinateur.

### 4.2 Petite dépense sans bon de commande (frais courants)

Carburant, transport local, photocopies, rafraîchissements d'atelier, petites fournitures…

```
1. Demande de dépense       CP ou agent      objet, ligne budgétaire, montant
2. Imputation et disponible COMPTA           code comptable, disponible sur la ligne
3. VALIDATION COORDINATEUR  COORD            décision
4. Décaissement             COMPTA (caisse)  remise des fonds, reçu signé
5. Justification            demandeur        facture ou reçu du fournisseur, sous N jours
6. Contrôle des pièces      COMPTA           pièces conformes, dépense soldée
```

- Le financier n'intervient pas sur chaque petite dépense : il contrôle la caisse par un **arrêté
  de caisse** périodique (solde théorique ↔ solde compté, pièces) et approuve son
  réapprovisionnement.
- Plafond par dépense, fixé par l'organisation (ex. 100 000 FCFA). Au-delà, un bon de commande est
  obligatoire et le formulaire bascule de lui-même vers le circuit 4.1.
- Une demande ne peut pas être découpée pour passer sous le plafond : même demandeur, même
  fournisseur, même ligne, même semaine → alerte au coordinateur.
- **À trancher** : le coordinateur valide-t-il chaque petite dépense une par une, ou un **état de
  caisse** groupé (toutes les dépenses de la semaine) ? Le groupé allège son travail ; la
  validation reste la sienne dans les deux cas.

### 4.3 Avances au personnel de terrain

Mission ou activité de terrain sans réseau ni fournisseur formel : on avance l'argent, on justifie
ensuite.

```
Demande d'avance → imputation COMPTA → contrôle FIN → VALIDATION COORDINATEUR
                 → décaissement COMPTA → justification (demandeur) → contrôle COMPTA → solde FIN
```

- La justification reprend les pièces une par une ; le reliquat est remboursé ou retenu.
- Une nouvelle avance est bloquée tant que la précédente n'est pas justifiée.
- Les avances non justifiées après le délai apparaissent en rouge au coordinateur.

## 5. Rôles et droits

| Rôle | Peut | Ne peut pas |
|---|---|---|
| Agent (AGENT) | Demander une petite dépense ou une avance ; justifier | Valider, payer |
| Chef de projet (CP) | Demander ; viser les commandes de son projet ; constater le service fait | Valider en dernier, payer |
| Comptable (COMPTA) | Imputer (codes comptable et bailleur) ; vérifier les pièces ; préparer les bons de commande ; enregistrer et rapprocher les factures ; tenir la caisse ; exécuter les paiements ordonnés ; contrôler les justifications ; préparer l'export comptable | Valider une dépense ; ordonner un paiement ; payer sans ordre du financier |
| Financier (FIN) | Contrôler le budget et l'éligibilité bailleur ; faire respecter les règles d'achat ; signer les bons de commande ; ordonner les paiements ; arrêter la caisse ; solder les avances ; préparer les révisions budgétaires et les rapports financiers bailleurs ; clôturer le mois | Valider une dépense à la place du coordinateur ; exécuter lui-même un paiement |
| **Coordinateur (COORD)** | **Valider ou rejeter toute dépense** ; approuver les révisions budgétaires | Valider sa propre demande ; payer |
| Directeur (DIR) | Valider les demandes du coordinateur ; consulter tout | — |
| Suivi-évaluation (SE) | Consulter les taux d'exécution | Toucher aux dépenses |
| Bailleur (BAIL) | Consulter les rapports financiers partagés | Le reste |

Le rôle FIN existe déjà côté backend ; le rôle **COMPTA est à créer**.

Permissions à créer côté backend, par exemple :

| Permission | Rôle |
|---|---|
| `expense:request`, `advance:request` | AGENT, CP |
| `expense:impute`, `purchase_order:prepare`, `invoice:record`, `payment:execute`, `cash:manage`, `advance:check` | COMPTA |
| `expense:check`, `purchase_order:sign`, `payment:order`, `cash:close`, `advance:settle`, `budget:revise`, `period:close` | FIN |
| `purchase_order:endorse` | CP |
| `expense:validate`, `budget:approve` | COORD (DIR pour les demandes du coordinateur) |

Dans une petite ONG, une même personne peut tenir les deux rôles COMPTA et FIN. La règle de
séparation reste appliquée **par dépense** : la personne qui a exécuté un paiement ne peut pas
l'avoir ordonné.

## 6. Autres blocs du module

| Bloc | Contenu |
|---|---|
| **Budget détaillé** | Lignes avec code comptable et code bailleur ; cofinancement par plusieurs bailleurs ; révisions versionnées, approuvées par le coordinateur |
| **Fonds bailleurs** | Conventions, tranches attendues et reçues, appels de fonds ; dépenses éligibles ou non par bailleur |
| **Trésorerie** | Comptes bancaires et caisses par projet ; plusieurs devises avec taux de change daté ; jamais d'addition de deux devises |
| **Partenaires de mise en œuvre** | Sous-subventions, avances aux partenaires, rapports financiers des partenaires avec le même circuit de validation |
| **Écarts** | Budget comparé au réalisé par ligne ; au-delà d'un seuil (ex. 10 %), justification obligatoire |
| **Plan de travail et marchés** | Plan de travail et budget annuel (PTBA) par projet, rattaché aux activités de M05 ; plan de passation des marchés avec seuils et nombre de devis selon le montant |
| **Immobilisations** | Registre des biens achetés (véhicules, matériel), affectation au projet et au bailleur, amortissements, sortie en fin de projet |
| **Clôture et audit** | Clôture mensuelle avec verrouillage ; clôture d'exercice et reports à nouveau ; piste d'audit complète ; export vers un autre logiciel comptable |

## 7. États d'une dépense

```
BROUILLON → SOUMISE → IMPUTÉE (COMPTA) → CONTRÔLÉE (FIN) → (VISÉE CP) → VALIDÉE (COORD)
          → PAIEMENT ORDONNÉ (FIN) → PAYÉE (COMPTA) → JUSTIFIÉE → CLÔTURÉE
     ↘ REJETÉE (motif, à n'importe quelle étape) → BROUILLON
```

Sur chaque ligne budgétaire, l'application calcule : **budget**, **engagé** (bons de
commande signés non payés), **payé**, **en attente** (demandes soumises
pas encore engagées), **disponible** (budget −
engagé − payé − en attente). Un disponible négatif bloque toute nouvelle demande sur la ligne,
sauf révision budgétaire approuvée.

## 8. Paramètres propres à chaque organisation

- Plafond de la petite dépense.
- Seuils d'écart (facture ↔ commande, budget ↔ réalisé).
- Délai de justification des avances et des petites dépenses.
- Validation des petites dépenses : une par une ou par état de caisse.
- Étapes intermédiaires facultatives (visa du chef de projet, deuxième contrôle financier
  au-delà d'un montant). La validation du coordinateur, elle, **ne se désactive pas**.

## 9. Questions ouvertes

1. Petites dépenses : validation une par une ou par état de caisse groupé ?
2. Un coordinateur par projet ou un seul pour l'organisation ? Faut-il un intérim (délégation
   datée quand il est absent) ?
3. Au-delà d'un certain montant, la direction doit-elle valider **en plus** du coordinateur ?
4. Mise en concurrence : nombre de devis exigé selon le montant (ex. 3 devis au-delà de X) ?
5. Les ONG clientes gardent-elles TOM²PRO à côté de BINOV (export) ou BINOV le remplace-t-il ?
   La réponse fixe la priorité entre le socle comptable complet et l'export.
6. Les paiements sur le terrain (mobile money) entrent-ils dans le périmètre ?
7. Faut-il un rôle **caissier** séparé du comptable pour la caisse, ou le comptable la tient-il ?
8. Le financier doit-il aussi viser les petites dépenses au-delà d'un montant, ou l'arrêté de
   caisse périodique suffit-il ?

## 10. Découpage proposé

1. **Lot 1 : le socle comptable.** Plan de comptes SYCEBNL, journaux, axes analytiques repris de
   la structure des projets, lignes budgétaires, écritures équilibrées et non modifiables,
   balance et grand livre. Sans ce socle, rien d'autre n'est fiable.
2. **Lot 2 : la chaîne de la dépense.** Les circuits avec bon de commande, petite dépense et
   avance, validation du coordinateur, et génération automatique des écritures à chaque phase.
3. **Lot 3 : trésorerie.** Banques, caisses, arrêtés de caisse, rapprochement bancaire, devises.
4. **Lot 4 : bailleurs.** Conventions, tranches, éligibilité, demandes de fonds, rapports
   financiers par bailleur.
5. **Lot 5 : clôture.** Clôtures mensuelle et annuelle, immobilisations, états financiers
   SYCEBNL, export comptable.

En attendant, l'écran `/finances` actuel reste masqué.

## Annexe A. Exemple complet sur un mois

Projet fictif **PRO-AGRI**, financé par un bailleur fictif « Bailleur A ». Montants en FCFA.

> Les numéros de comptes sont **indicatifs** (structure des classes OHADA) : ils seront remplacés
> par ceux du plan SYCEBNL validé par l'expert-comptable. Le compte qui reçoit les fonds du
> bailleur est noté « Fonds Bailleur A » tant que son traitement SYCEBNL n'est pas confirmé.

Comptes utilisés : 521 Banque · 571 Caisse · 585 Virements internes · 401 Fournisseurs ·
421 Personnel, avances · 604 Achats de matières et fournitures · 605 Autres achats ·
6181 Voyages et déplacements · Fonds Bailleur A.

Lignes budgétaires concernées (PTBA) :

| Ligne | Budget annuel |
|---|---|
| B1 Intrants agricoles | 12 000 000 |
| B2 Fonctionnement terrain | 1 500 000 |
| B3 Déplacements | 2 000 000 |

### A.1 Le bailleur verse la première tranche

Le 2 mars, 30 000 000 arrivent sur le compte bancaire du projet. Le comptable enregistre la
réception avec l'avis de crédit de la banque ; le financier la rapproche de la convention.

| Journal | Compte | Débit | Crédit |
|---|---|---:|---:|
| Banque | 521 Banque | 30 000 000 | |
| | Fonds Bailleur A | | 30 000 000 |

### A.2 Achat de semences avec bon de commande

Besoin : 200 sacs de semences pour l'activité A1.2 « Distribution de semences ».

| Date | Étape | Qui | Ce qui se passe | État |
|---|---|---|---|---|
| 3 mars | Demande d'achat | CP | 200 sacs, ligne B1, estimé 5 000 000, 2 devis joints | Soumise |
| 3 mars | Imputation | COMPTA | Compte 604 ; axes : PRO-AGRI / Composante 1 / A1.2 / Bailleur A / Zone Nord | Imputée |
| 4 mars | Contrôle financier | FIN | **Rejet** : au-delà de 3 000 000, 3 devis sont exigés | Rejetée → Brouillon |
| 5 mars | Nouvelle soumission | CP | 3 devis ; le moins-disant propose 25 000 le sac | Soumise |
| 5 mars | Imputation | COMPTA | Inchangée | Imputée |
| 6 mars | Contrôle financier | FIN | Disponible B1 = 12 000 000, dépense éligible, 3 devis | Contrôlée |
| 6 mars | Bon de commande | COMPTA prépare, FIN signe | BC n° 2026-014, fournisseur retenu, 5 000 000 | Engagée |
| 7 mars | Visa | CP | Conforme au plan d'activités | Visée |
| 7 mars | **Validation** | **COORD** | Accord | **Validée** |
| 14 mars | Service fait | CP | 200 sacs reçus, PV de réception signé | Réceptionnée |
| 15 mars | Facture | COMPTA | Facture 5 000 000 = BC = PV : rapprochement conforme | Liquidée |
| 16 mars | Ordre de paiement | FIN | Autorise le virement | Paiement ordonné |
| 17 mars | Paiement | COMPTA | Virement bancaire, avis de débit joint | Payée |

Écritures générées par BINOV :

| Date | Journal | Compte | Débit | Crédit |
|---|---|---|---:|---:|
| 15 mars (liquidation) | Achats | 604 Achats de matières et fournitures | 5 000 000 | |
| | | 401 Fournisseurs | | 5 000 000 |
| 17 mars (paiement) | Banque | 401 Fournisseurs | 5 000 000 | |
| | | 521 Banque | | 5 000 000 |

L'engagement du 6 mars ne crée **pas** d'écriture générale : il réserve le montant sur la ligne.

Ligne B1 au fil des étapes :

| Après | Engagé | Payé | Disponible |
|---|---:|---:|---:|
| Contrôle du 6 mars | 0 | 0 | 12 000 000 |
| Signature du BC (6 mars) | 5 000 000 | 0 | 7 000 000 |
| Paiement (17 mars) | 0 | 5 000 000 | 7 000 000 |

### A.3 Approvisionnement de la caisse

Le 8 mars, le financier approuve un approvisionnement de la caisse terrain de 500 000.

| Journal | Compte | Débit | Crédit |
|---|---|---:|---:|
| Banque | 585 Virements internes | 500 000 | |
| | 521 Banque | | 500 000 |
| Caisse | 571 Caisse | 500 000 | |
| | 585 Virements internes | | 500 000 |

Le compte 585 revient à zéro : l'argent a seulement changé de place.

### A.4 Petite dépense sans bon de commande

Le 10 mars, un agent demande 45 000 de carburant pour la tournée de suivi (plafond de la
petite dépense : 100 000).

| Étape | Qui | Ce qui se passe |
|---|---|---|
| Demande | AGENT | Carburant, ligne B2, 45 000 |
| Imputation | COMPTA | Compte 605 ; axes PRO-AGRI / Composante 1 / Suivi / Bailleur A / Zone Nord ; disponible B2 suffisant |
| **Validation** | **COORD** | Accord |
| Décaissement | COMPTA (caisse) | 45 000 remis, reçu signé par l'agent |
| Justification | AGENT | Ticket de la station sous 48 h |
| Contrôle | COMPTA | Ticket conforme : dépense soldée |

| Journal | Compte | Débit | Crédit |
|---|---|---:|---:|
| Caisse | 605 Autres achats (carburant) | 45 000 | |
| | 571 Caisse | | 45 000 |

### A.5 Avance pour une mission de terrain

Le 18 mars, un agent part 3 jours en mission sans possibilité de payer par banque.

| Étape | Qui | Ce qui se passe |
|---|---|---|
| Demande d'avance | AGENT | 300 000, ligne B3 |
| Imputation | COMPTA | Compte d'avance 421 ; axes de la mission |
| Contrôle | FIN | Disponible B3, aucune avance antérieure non justifiée |
| **Validation** | **COORD** | Accord |
| Décaissement | COMPTA (caisse) | 300 000 remis |
| Justification (22 mars) | AGENT | Pièces pour 270 000 (transport et hébergement) + 30 000 rendus |
| Contrôle | COMPTA | Pièces conformes |
| Solde | FIN | Avance soldée |

| Date | Journal | Compte | Débit | Crédit |
|---|---|---|---:|---:|
| 18 mars (avance) | Caisse | 421 Personnel, avances | 300 000 | |
| | | 571 Caisse | | 300 000 |
| 22 mars (justification) | Opérations diverses | 6181 Voyages et déplacements | 270 000 | |
| | | 421 Personnel, avances | | 270 000 |
| 22 mars (reliquat rendu) | Caisse | 571 Caisse | 30 000 | |
| | | 421 Personnel, avances | | 30 000 |

Le compte 421 de l'agent revient à zéro : l'avance est entièrement justifiée.

### A.6 Fin de mois

**Arrêté de caisse (31 mars, FIN)** : solde théorique 500 000 − 45 000 − 300 000 + 30 000 =
**185 000** ; le financier compte les espèces : 185 000. Écart nul, arrêté signé.

**Rapprochement bancaire (31 mars, COMPTA puis FIN)** : journal de banque 30 000 000 − 5 000 000 −
500 000 = **24 500 000** = solde du relevé bancaire. Rapprochement validé.

**Balance générale au 31 mars**

| Compte | Débit | Crédit | Solde |
|---|---:|---:|---|
| 521 Banque | 30 000 000 | 5 500 000 | 24 500 000 débiteur |
| 571 Caisse | 530 000 | 345 000 | 185 000 débiteur |
| 585 Virements internes | 500 000 | 500 000 | 0 |
| 401 Fournisseurs | 5 000 000 | 5 000 000 | 0 |
| 421 Personnel, avances | 300 000 | 300 000 | 0 |
| 604 Achats de matières et fournitures | 5 000 000 | | 5 000 000 débiteur |
| 605 Autres achats | 45 000 | | 45 000 débiteur |
| 6181 Voyages et déplacements | 270 000 | | 270 000 débiteur |
| Fonds Bailleur A | | 30 000 000 | 30 000 000 créditeur |
| **Total** | **41 645 000** | **41 645 000** | équilibrée |

**Exécution budgétaire au 31 mars**

| Ligne | Budget | Engagé | Payé | Disponible | Taux |
|---|---:|---:|---:|---:|---:|
| B1 Intrants agricoles | 12 000 000 | 0 | 5 000 000 | 7 000 000 | 41,7 % |
| B2 Fonctionnement terrain | 1 500 000 | 0 | 45 000 | 1 455 000 | 3,0 % |
| B3 Déplacements | 2 000 000 | 0 | 270 000 | 1 730 000 | 13,5 % |

**Situation des fonds du Bailleur A** (base du rapport financier et de la prochaine demande de
fonds)

| | Montant |
|---|---:|
| Fonds reçus | 30 000 000 |
| Dépenses justifiées | 5 315 000 |
| Solde à justifier | 24 685 000 |
| Contrôle : banque 24 500 000 + caisse 185 000 | 24 685 000 ✓ |

**Clôture de mars (FIN)** : après l'arrêté de caisse, le rapprochement et la balance équilibrée,
le financier clôture la période. Plus aucune écriture n'est possible en mars ; une erreur trouvée
plus tard se corrige par une écriture d'extourne en avril.

**Ce que voient les autres modules**

- M05 : l'activité A1.2 affiche 5 000 000 dépensés, sans ressaisie.
- M06 : le taux d'exécution budgétaire du projet est mis à jour.
- M07 : l'évaluation lit les coûts réels par activité pour le critère « Efficience ».
- M10 : devis, BC, PV, facture, avis de débit, tickets et reçus sont rangés avec leur écriture.
