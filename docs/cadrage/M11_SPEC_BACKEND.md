# M11 Gestion financière : spécification pour le backend

Version 1, 9 décembre 2026. À lire avec :

- `M11_GESTION_FINANCIERE.md` : le pourquoi, les règles métier et l'**exemple chiffré** (annexe A).

Ce document dit **quoi construire** côté backend : données, états, règles, API, droits,
écritures générées et critères d'acceptation. Les conventions sont celles du backend existant
(`/api/v1`, réponse `ApiResponse<T>`, pagination `PageResponse`, UUID, `If-Match` pour les
modifications concurrentes, permissions `ressource:action`, audit `AuditService`).

> Les points marqués **[À VALIDER]** dépendent d'une réponse de la direction ou de
> l'expert-comptable (section 13). Une valeur par défaut est proposée pour ne pas bloquer.

---

## 1. Règles qui ne se discutent pas

| N° | Règle | Où la vérifier |
|---|---|---|
| R1 | **Aucune dépense n'est payée sans la validation du coordinateur** (COORD). | Transition vers `PAYMENT_ORDERED` et `PAID` |
| R2 | Un coordinateur ne valide pas sa propre demande : elle va au directeur (DIR). | Transition `validate` |
| R3 | Personne ne valide, n'ordonne ou ne paie une dépense qu'il a demandée. | Toutes les transitions |
| R4 | Celui qui **ordonne** un paiement (FIN) n'est jamais celui qui l'**exécute** (COMPTA), même s'il a les deux rôles. | `order-payment` / `pay` |
| R5 | Une écriture comptable validée ne se modifie ni ne se supprime ; on l'annule par une écriture d'**extourne**. | Table `journal_entries` |
| R6 | Chaque écriture est **équilibrée** : total débit = total crédit. | Création d'écriture |
| R7 | Une période **clôturée** n'accepte plus aucune écriture. | Création d'écriture |
| R8 | On ne paie pas ce qui n'est pas livré : pour un bon de commande, le paiement exige le **service fait** et une **facture rapprochée**. | `pay` |
| R9 | On n'additionne **jamais** deux devises. Les totaux sont toujours par devise. | Toutes les agrégations |
| R10 | Tout rejet exige un **motif** (≥ 5 caractères) et renvoie la demande au demandeur. | `reject` |
| R11 | Toute étape garde la trace : qui, quand, commentaire, pièces. | Table `expense_events` |

---

## 2. Rôles et permissions

Le rôle `FIN` existe (V13). **Créer le rôle `COMPTA`** (Comptable).

| Permission (à créer) | AGENT | CP | COMPTA | FIN | COORD | DIR | SE | BAIL |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `finance:read` (lire budgets, dépenses, états) | | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | |
| `expense:request` (créer une demande) | ✓ | ✓ | | | ✓ | | | |
| `expense:impute` (imputer, vérifier pièces) | | | ✓ | | | | | |
| `expense:check` (contrôle financier) | | | | ✓ | | | | |
| `purchase_order:prepare` | | | ✓ | | | | | |
| `purchase_order:sign` | | | | ✓ | | | | |
| `purchase_order:endorse` (visa CP) | | ✓ | | | | | | |
| `expense:validate` (validation finale) | | | | | ✓ | ✓¹ | | |
| `delivery:record` (service fait) | ✓ | ✓ | | | | | | |
| `invoice:record` (facture, rapprochement) | | | ✓ | | | | | |
| `payment:order` | | | | ✓ | | | | |
| `payment:execute` | | | ✓ | | | | | |
| `expense:justify` (déposer les pièces) | ✓ | ✓ | | | ✓ | | | |
| `advance:settle` (solder une avance) | | | | ✓ | | | | |
| `cash:manage` (caisse : mouvements) | | | ✓ | | | | | |
| `cash:close` (arrêté de caisse) | | | | ✓ | | | | |
| `bank:reconcile` (rapprochement) | | | ✓ | ✓ | | | | |
| `journal:write` (écriture manuelle OD) | | | ✓ | | | | | |
| `journal:approve` (viser une écriture manuelle) | | | | ✓ | | | | |
| `budget:revise` (préparer une révision) | | | | ✓ | | | | |
| `budget:approve` (approuver une révision) | | | | | ✓ | ✓ | | |
| `period:close` (clôturer un mois) | | | | ✓ | | | | |
| `donor_report:read` | | | ✓ | ✓ | ✓ | ✓ | | ✓² |
| `finance:settings` (plafonds, seuils, plan comptable) | | | | ✓ | | ✓ | | |

¹ DIR valide uniquement les demandes faites par un coordinateur (R2).
² BAIL ne lit que les rapports explicitement partagés avec lui.

Toutes les lectures et écritures passent par le périmètre projet existant
(`ScopeGuard.requireProject`).

---

## 3. Modèle de données

Les montants sont en `NUMERIC(19,2)`, la devise en `VARCHAR(3)` (code ISO 4217, `XOF` par
défaut). Toutes les tables portent `id UUID`, `organization_id`, `created_at`, `created_by`,
`updated_at`, `version` (verrou optimiste), sauf mention contraire.

### 3.1 Référentiel comptable

**`accounts`** : plan de comptes (SYCEBNL).

| Colonne | Type | Règle |
|---|---|---|
| `number` | VARCHAR(20) | Unique par organisation. Ex. `521`, `6181` |
| `label` | VARCHAR(255) | |
| `account_class` | SMALLINT | 1 à 9, déduit du premier chiffre |
| `parent_number` | VARCHAR(20) | Sous-compte d'un compte du référentiel |
| `kind` | ENUM | `BALANCE_SHEET`, `EXPENSE`, `INCOME`, `SPECIAL` |
| `is_reference` | BOOLEAN | `true` = compte du référentiel : non supprimable |
| `active` | BOOLEAN | Désactivation possible si aucune écriture |

**`journals`** : un journal par nature et, pour la banque et la caisse, un par compte.

| Colonne | Type | Règle |
|---|---|---|
| `code` | VARCHAR(10) | Ex. `ACH`, `BQ1`, `CA1`, `OD` |
| `label` | VARCHAR(100) | |
| `type` | ENUM | `PURCHASES`, `BANK`, `CASH`, `MISC` |
| `treasury_account_id` | UUID → `treasury_accounts` | Obligatoire pour `BANK` et `CASH` |
| `next_number` | INTEGER | Numérotation continue, sans trou (R5) |

**`fiscal_periods`** : mois comptables.

| Colonne | Type | Règle |
|---|---|---|
| `year`, `month` | SMALLINT | Unique par organisation |
| `status` | ENUM | `OPEN`, `CLOSED` |
| `closed_at`, `closed_by` | | Renseignés à la clôture |

### 3.2 Budget

**Réutiliser `budget_lines` (V46)** et l'enrichir plutôt que créer une autre table :

| Colonne ajoutée | Type | Règle |
|---|---|---|
| `account_id` | UUID → `accounts` | Compte de charge par défaut de la ligne |
| `donor_id` | UUID → `donors` | Bailleur qui finance la ligne (nul si fonds propres) |
| `component_id`, `subcomponent_id`, `activity_id` | UUID | Axes analytiques par défaut |
| `fiscal_year` | SMALLINT | Exercice du PTBA |
| `budget_version` | INTEGER | Incrémenté à chaque révision approuvée |

`committed_amount` et `actual_amount` ne sont **plus saisis** quand M11 est actif : ils sont
calculés (section 6).

**`budget_revisions`** : révision du budget, approuvée par COORD ou DIR.

| Colonne | Type |
|---|---|
| `project_id`, `fiscal_year` | |
| `status` | `DRAFT`, `SUBMITTED`, `APPROVED`, `REJECTED` |
| `reason` | TEXT obligatoire |
| `lines` | Table fille `budget_revision_lines(budget_line_id, old_amount, new_amount)` |

### 3.3 Trésorerie

**`treasury_accounts`** : comptes bancaires et caisses.

| Colonne | Type | Règle |
|---|---|---|
| `type` | ENUM | `BANK`, `CASH` |
| `label` | VARCHAR | Ex. « Banque projet PRO-AGRI », « Caisse terrain Nord » |
| `account_id` | UUID → `accounts` | 521x pour une banque, 571x pour une caisse |
| `project_id` | UUID | Nul si compte commun à l'organisation |
| `currency` | VARCHAR(3) | Une seule devise par compte |
| `bank_name`, `iban_masked` | | Jamais le numéro complet en clair dans les réponses |

**`cash_counts`** : arrêtés de caisse.

| Colonne | Type |
|---|---|
| `treasury_account_id`, `counted_at` | |
| `theoretical_balance`, `counted_balance`, `difference` | NUMERIC |
| `comment`, `closed_by` | |

**`bank_reconciliations`** : rapprochements.

| Colonne | Type |
|---|---|
| `treasury_account_id`, `statement_date`, `statement_balance`, `book_balance` | |
| `status` | `DRAFT`, `VALIDATED` |
| lignes pointées | table `bank_reconciliation_items(journal_line_id, matched)` |

### 3.4 Fournisseurs

**`suppliers`** : `name`, `tax_id`, `phone`, `address`, `account_id` (sous-compte 401x),
`active`. Recherche par nom.

### 3.5 Dépenses

**`expenses`** : la demande, quel que soit le circuit.

| Colonne | Type | Règle |
|---|---|---|
| `reference` | VARCHAR(30) | Généré : `DEP-2026-0001` |
| `kind` | ENUM | `PURCHASE_ORDER`, `PETTY`, `ADVANCE` |
| `project_id` | UUID | Obligatoire |
| `budget_line_id` | UUID | Obligatoire |
| `object` | VARCHAR(255) | Ce qu'on achète |
| `justification` | TEXT | Pourquoi |
| `estimated_amount` | NUMERIC | Saisi par le demandeur |
| `amount` | NUMERIC | Montant engagé (BC) ou décaissé |
| `currency` | VARCHAR(3) | Devise de la ligne budgétaire |
| `status` | ENUM | Section 4 |
| `requested_by` | UUID | Demandeur |
| `supplier_id` | UUID | Obligatoire pour `PURCHASE_ORDER` |
| `account_id` | UUID | Imputation générale (COMPTA) |
| `component_id`, `subcomponent_id`, `activity_id`, `donor_id`, `zone_id` | UUID | Imputation analytique (COMPTA) |
| `quote_document_ids` | UUID[] | Devis (bibliothèque M10) |
| `due_justification_at` | DATE | Petite dépense et avance |

**`purchase_orders`** : un par dépense `PURCHASE_ORDER`.

| Colonne | Règle |
|---|---|
| `number` | Généré : `BC-2026-014` |
| `expense_id`, `supplier_id`, `amount`, `currency` | |
| `prepared_by` (COMPTA), `signed_by` (FIN), `signed_at` | |
| `lines` | Table fille `purchase_order_lines(designation, quantity, unit_price, amount)` |

**`deliveries`** : service fait. `expense_id`, `received_at`, `received_by`, `note`,
`document_ids` (bon de livraison, PV).

**`invoices`** : `expense_id`, `supplier_id`, `number`, `invoice_date`, `amount`,
`document_id`, `matched` (booléen), `match_gap_percent`.

**`payments`** : `expense_id`, `treasury_account_id`, `method` (`TRANSFER`, `CHEQUE`, `CASH`,
`MOBILE_MONEY` [À VALIDER]), `amount`, `paid_at`, `ordered_by` (FIN), `executed_by` (COMPTA),
`proof_document_id`.

**`justifications`** : pièces d'une petite dépense ou d'une avance. `expense_id`, `lines`
(table fille : `label`, `amount`, `account_id`, `document_id`), `returned_amount` (reliquat
rendu), `submitted_by`, `checked_by`.

**`expense_events`** : journal de toutes les étapes (R11). `expense_id`, `action`,
`from_status`, `to_status`, `actor_id`, `comment`, `document_ids`, `occurred_at`. Jamais
modifié.

### 3.6 Comptabilité générale

**`journal_entries`** : une écriture.

| Colonne | Règle |
|---|---|
| `journal_id`, `number` | Numéro continu par journal : `BQ1-2026-000042` |
| `entry_date` | Dans une période `OPEN` (R7) |
| `label` | Ex. « Paiement BC-2026-014 » |
| `source_type`, `source_id` | Origine : `EXPENSE_LIQUIDATION`, `PAYMENT`, `CASH_TRANSFER`, `DONOR_FUNDS`, `MANUAL`… |
| `status` | `DRAFT` (manuelle seulement), `POSTED` |
| `reversal_of` | UUID : écriture annulée par celle-ci (R5) |
| `document_ids` | Pièces justificatives |

**`journal_lines`** : lignes de l'écriture.

| Colonne | Règle |
|---|---|
| `entry_id`, `account_id` | |
| `debit`, `credit` | Un seul des deux > 0 par ligne |
| `currency` | Identique sur toutes les lignes d'une écriture |
| `project_id`, `component_id`, `subcomponent_id`, `activity_id`, `donor_id`, `zone_id`, `budget_line_id` | Imputations analytique et budgétaire, recopiées de la dépense |
| `label` | |

Contrainte (R6) : `SUM(debit) = SUM(credit)` par `entry_id`, vérifiée avant `POSTED`.

### 3.7 Bailleurs

**`donor_agreements`** : convention. `donor_id`, `project_id`, `reference`, `amount`,
`currency`, `start_date`, `end_date`, `eligibility_rules` (texte).

**`donor_tranches`** : tranches. `agreement_id`, `expected_amount`, `expected_date`,
`received_amount`, `received_at`, `journal_entry_id`.

### 3.8 Paramètres par organisation

**`finance_settings`** (une ligne par organisation) :

| Paramètre | Défaut |
|---|---|
| `petty_expense_ceiling` | 100 000 |
| `quotes_required_above` | 3 000 000 (au-delà : 3 devis) |
| `invoice_gap_tolerance_percent` | 5 |
| `budget_gap_justification_percent` | 10 |
| `justification_delay_days` | 2 (petite dépense), 7 (avance) |
| `petty_validation_mode` | `ONE_BY_ONE` ou `CASH_STATEMENT` **[À VALIDER]** |
| `cp_endorsement_required` | `true` |
| `director_validation_above` | nul (pas de double validation) **[À VALIDER]** |

---

## 4. États et transitions

### 4.1 Dépense avec bon de commande (`kind = PURCHASE_ORDER`)

```
DRAFT ──submit──▶ SUBMITTED ──impute──▶ IMPUTED ──check──▶ CHECKED
  ▲                                                          │
  │                                                 prepare-po + sign-po
  │                                                          ▼
  │                         VALIDATED ◀──validate── ENDORSED ◀──endorse── COMMITTED
  │                             │
  │                     record-delivery
  │                             ▼
  │                         DELIVERED ──record-invoice──▶ LIQUIDATED ──order-payment──▶ PAYMENT_ORDERED
  │                                                                                         │
  │                                                                                        pay
  │                                                                                         ▼
  └──── reject (motif, depuis SUBMITTED … PAYMENT_ORDERED) ◀──                            PAID
```

| Action | Endpoint | De → vers | Permission | Contrôles serveur |
|---|---|---|---|---|
| submit | `POST /expenses/{id}/submit` | DRAFT → SUBMITTED | `expense:request` (demandeur) | Ligne budgétaire, objet, montant estimé > 0, au moins 1 devis |
| impute | `POST /expenses/{id}/impute` | SUBMITTED → IMPUTED | `expense:impute` | Compte de charge actif ; axes analytiques complets ; ligne budgétaire du même projet |
| check | `POST /expenses/{id}/check` | IMPUTED → CHECKED | `expense:check` | Disponible ≥ montant ; nombre de devis ≥ règle ; dépense éligible (déclaration du FIN) |
| prepare-po | `POST /expenses/{id}/purchase-order` | (reste CHECKED) | `purchase_order:prepare` | Fournisseur actif ; lignes ; total = montant |
| sign-po | `POST /purchase-orders/{id}/sign` | CHECKED → COMMITTED | `purchase_order:sign` | Disponible re-vérifié ; **réserve le montant** (engagement) |
| endorse | `POST /expenses/{id}/endorse` | COMMITTED → ENDORSED | `purchase_order:endorse` | Sauté si `cp_endorsement_required = false` |
| **validate** | `POST /expenses/{id}/validate` | ENDORSED → VALIDATED | `expense:validate` | **R1, R2, R3** ; DIR seulement si le demandeur est COORD |
| record-delivery | `POST /expenses/{id}/delivery` | VALIDATED → DELIVERED | `delivery:record` | Au moins une pièce (BL ou PV) |
| record-invoice | `POST /expenses/{id}/invoice` | DELIVERED → LIQUIDATED | `invoice:record` | Écart facture/BC ≤ tolérance, sinon 409 « écart à faire valider » ; **génère l'écriture de liquidation** |
| order-payment | `POST /expenses/{id}/order-payment` | LIQUIDATED → PAYMENT_ORDERED | `payment:order` | R3 |
| pay | `POST /expenses/{id}/pay` | PAYMENT_ORDERED → PAID | `payment:execute` | **R4** (l'exécutant ≠ l'ordonnateur) ; solde du compte de trésorerie suffisant ; preuve ; **génère l'écriture de paiement** |
| reject | `POST /expenses/{id}/reject` | toute étape avant PAID → DRAFT | permission de l'étape courante | R10 ; libère l'engagement s'il existait |
| cancel | `POST /expenses/{id}/cancel` | DRAFT → CANCELLED | demandeur | |

### 4.2 Petite dépense (`kind = PETTY`)

```
DRAFT ─submit─▶ SUBMITTED ─impute─▶ IMPUTED ─validate─▶ VALIDATED ─disburse─▶ DISBURSED
                                                                                │
                                                                           justify
                                                                                ▼
                                                     CLOSED ◀─check-justification─ JUSTIFIED
```

| Action | Contrôles serveur |
|---|---|
| submit | `estimated_amount ≤ petty_expense_ceiling`, sinon 422 « au-delà du plafond, un bon de commande est obligatoire » |
| submit | Détection du fractionnement : même demandeur + même ligne + 7 jours glissants dont la somme dépasse le plafond → la demande passe, mais un **avertissement** est attaché pour le coordinateur |
| impute (COMPTA) | Compte, axes, disponible ≥ montant |
| **validate (COORD)** | R1, R2, R3. Si `petty_validation_mode = CASH_STATEMENT`, la validation se fait par lot : `POST /cash-statements/{id}/validate` |
| disburse (COMPTA) | Caisse suffisante ; reçu signé ; **génère l'écriture caisse** |
| justify (demandeur) | Pièces dont la somme + reliquat rendu = montant décaissé |
| check-justification (COMPTA) | Pièces conformes ; écart éventuel régularisé |

### 4.3 Avance (`kind = ADVANCE`)

```
DRAFT ─submit─▶ SUBMITTED ─impute─▶ IMPUTED ─check─▶ CHECKED ─validate─▶ VALIDATED
   ─disburse─▶ DISBURSED ─justify─▶ JUSTIFIED ─check-justification─▶ CHECKED_JUSTIFICATION ─settle─▶ SETTLED
```

| Contrôle | Règle |
|---|---|
| submit | Refus 409 si le demandeur a une avance non soldée |
| disburse | Écriture : 421 (avance au personnel) / caisse ou banque |
| justify | Lignes de dépenses avec pièce + reliquat rendu |
| check-justification (COMPTA) | Écritures : charges / 421, et caisse / 421 pour le reliquat |
| settle (FIN) | Solde du 421 de l'agent = 0, sinon 409 |
| Alerte | Avance non justifiée après `justification_delay_days` → `overdue = true` |

### 4.4 Disponible d'une ligne budgétaire

```
engagé     = Σ bons de commande signés non encore liquidés
             + Σ petites dépenses et avances validées non encore justifiées
payé       = Σ charges des écritures POSTED imputées sur la ligne
en_attente = Σ demandes SUBMITTED, IMPUTED, CHECKED (non encore engagées)
disponible = budget − engagé − payé − en_attente
```

- Calculé à la demande, jamais stocké en double (ou vue matérialisée rafraîchie à chaque
  transition).
- `disponible < 0` : refus 409 de toute nouvelle demande sur la ligne, sauf révision
  approuvée.

---

## 5. Écritures générées

Elles sont créées **dans la même transaction** que la transition qui les provoque, au statut
`POSTED`, avec le lien `source_type` / `source_id`. Numéros de comptes indicatifs
**[À VALIDER par l'expert-comptable]**.

| Événement | Journal | Débit | Crédit |
|---|---|---|---|
| Réception d'une tranche bailleur | Banque | 521x Banque | Compte de fonds du bailleur **[À VALIDER]** |
| Liquidation d'une facture (BC) | Achats | Compte de charge imputé (6xx) ou immobilisation (2xx) | 401x Fournisseur |
| Paiement d'un fournisseur | Banque ou Caisse | 401x Fournisseur | 521x ou 571x |
| Approvisionnement de caisse | Banque puis Caisse | 585 Virements internes / 571x | 521x / 585 |
| Petite dépense décaissée | Caisse | Compte de charge imputé | 571x Caisse |
| Avance versée | Caisse ou Banque | 421x Personnel, avances | 571x ou 521x |
| Justification d'avance | Opérations diverses | Comptes de charge des pièces | 421x |
| Reliquat d'avance rendu | Caisse | 571x | 421x |
| Extourne | Même journal que l'écriture annulée | Inverse exact | Inverse exact |

Toutes les lignes de charge portent les imputations analytique et budgétaire de la dépense.

---

## 6. API

Préfixe `/api/v1`. Listes paginées (`page`, `size`, `sort`) et filtrables.

### 6.1 Référentiel et paramètres

| Méthode | Chemin | Permission |
|---|---|---|
| GET, POST | `/finance/accounts` | `finance:read`, `finance:settings` |
| PATCH | `/finance/accounts/{id}` | `finance:settings` |
| GET, POST | `/finance/journals` | `finance:read`, `finance:settings` |
| GET, PATCH | `/finance/settings` | `finance:read`, `finance:settings` |
| GET, POST, PATCH | `/finance/suppliers`, `/finance/suppliers/{id}` | `finance:read`, `expense:impute` |
| GET, POST | `/finance/treasury-accounts` | `finance:read`, `finance:settings` |

### 6.2 Budget

| Méthode | Chemin | Permission |
|---|---|---|
| GET | `/projects/{id}/budget-lines?withExecution=true` (existant, enrichi : engagé, payé, en attente, disponible) | `finance:read` |
| GET | `/projects/{id}/budget-execution?fiscalYear=` | `finance:read` |
| POST | `/projects/{id}/budget-revisions` | `budget:revise` |
| POST | `/budget-revisions/{id}/submit`, `/approve`, `/reject` | `budget:revise`, `budget:approve` |

### 6.3 Dépenses

| Méthode | Chemin | Remarque |
|---|---|---|
| GET | `/expenses?projectId&kind&status&requestedBy&budgetLineId&toDo=true&overdue=true` | `toDo=true` : ce qui attend une action de l'utilisateur courant selon ses droits |
| POST | `/expenses` | Crée en `DRAFT` |
| GET, PATCH | `/expenses/{id}` | Modifiable en `DRAFT` seulement |
| POST | `/expenses/{id}/{action}` | Actions de la section 4 |
| GET | `/expenses/{id}/events` | Trace complète |
| GET | `/expenses/{id}/entries` | Écritures générées par cette dépense |
| POST | `/purchase-orders/{id}/sign` | |
| GET | `/purchase-orders/{id}/pdf` | Bon de commande imprimable |
| POST | `/cash-statements`, `/cash-statements/{id}/validate` | Si validation des petites dépenses par lot |

### 6.4 Trésorerie

| Méthode | Chemin | Permission |
|---|---|---|
| POST | `/finance/cash-transfers` (banque → caisse) | `cash:manage` + validation FIN |
| GET | `/finance/treasury-accounts/{id}/movements?from&to` | `finance:read` |
| POST | `/finance/treasury-accounts/{id}/cash-counts` | `cash:close` |
| POST | `/finance/treasury-accounts/{id}/reconciliations` | `bank:reconcile` |
| POST | `/finance/reconciliations/{id}/validate` | `bank:reconcile` (FIN) |

### 6.5 Comptabilité et états

| Méthode | Chemin | Permission |
|---|---|---|
| GET | `/finance/entries?journalId&from&to&accountNumber&projectId` | `finance:read` |
| POST | `/finance/entries` (écriture manuelle OD, statut `DRAFT`) | `journal:write` |
| POST | `/finance/entries/{id}/post` | `journal:approve` (≠ auteur) |
| POST | `/finance/entries/{id}/reverse` | `journal:approve` |
| GET | `/finance/general-ledger?accountNumber&from&to` | `finance:read` |
| GET | `/finance/trial-balance?from&to&projectId` | `finance:read` |
| GET | `/finance/analytic-balance?axis=ACTIVITY|COMPONENT|DONOR|ZONE&from&to&projectId` | `finance:read` |
| GET | `/finance/periods`, POST `/finance/periods/{id}/close` | `finance:read`, `period:close` |
| GET | `/finance/exports/{format}?from&to` (CSV, TOM²PRO **[À VALIDER]**) | `finance:read` |

### 6.6 Bailleurs

| Méthode | Chemin | Permission |
|---|---|---|
| GET, POST | `/projects/{id}/donor-agreements` | `finance:read`, `budget:revise` |
| POST | `/donor-agreements/{id}/tranches/{trancheId}/receive` | `cash:manage` (génère l'écriture) |
| GET | `/donor-agreements/{id}/funds-statement?to=` | `donor_report:read` |
| GET | `/donor-agreements/{id}/financial-report?from&to&format=pdf|xlsx` | `donor_report:read` |

### 6.7 Codes d'erreur attendus

| Code | Cas |
|---|---|
| 403 | Permission absente, ou R2 / R3 / R4 (message explicite : « Vous ne pouvez pas valider votre propre demande ») |
| 404 | Hors périmètre projet |
| 409 | Transition interdite depuis l'état courant ; disponible insuffisant ; période clôturée ; avance non soldée ; écart facture hors tolérance ; version périmée (`If-Match`) |
| 422 | Champ manquant ou invalide (motif trop court, plafond dépassé, écriture déséquilibrée) |

---

## 7. Exemples de requêtes et réponses

Repris de l'annexe A du cadrage (projet PRO-AGRI, Bailleur A, montants en XOF).

### 7.1 Demande d'achat (CP)

```http
POST /api/v1/expenses
```
```json
{
  "kind": "PURCHASE_ORDER",
  "projectId": "…",
  "budgetLineId": "… (B1 Intrants agricoles)",
  "object": "200 sacs de semences de mil améliorées",
  "justification": "Activité A1.2 Distribution de semences, campagne 2026",
  "estimatedAmount": 5000000,
  "currency": "XOF",
  "quoteDocumentIds": ["…", "…", "…"]
}
```

Réponse `201` :

```json
{
  "data": {
    "id": "…",
    "reference": "DEP-2026-0031",
    "kind": "PURCHASE_ORDER",
    "status": "DRAFT",
    "estimatedAmount": 5000000,
    "currency": "XOF",
    "requestedBy": "…",
    "availableActions": ["submit", "cancel"],
    "version": 0
  }
}
```

`availableActions` : liste des actions que **l'utilisateur courant** peut faire sur cette
dépense, calculée par le serveur (état + permissions + R2/R3/R4). Le front n'affiche que ces
boutons et ne recalcule aucune règle.

### 7.2 Contrôle financier refusé (FIN)

```http
POST /api/v1/expenses/{id}/reject
```
```json
{ "comment": "Au-delà de 3 000 000, trois devis sont exigés : il en manque un." }
```

Réponse `200` : `status = "DRAFT"`, un événement `REJECTED` dans `/events`.

### 7.3 Imputation (COMPTA)

```http
POST /api/v1/expenses/{id}/impute
```
```json
{
  "accountNumber": "604",
  "componentId": "…",
  "subcomponentId": "…",
  "activityId": "… (A1.2)",
  "donorId": "… (Bailleur A)",
  "zoneId": "… (Zone Nord)"
}
```

### 7.4 Validation par le coordinateur refusée à l'auteur

COORD a lui-même créé la demande :

```http
POST /api/v1/expenses/{id}/validate
```

Réponse `403` :

```json
{
  "error": {
    "code": "SELF_VALIDATION_FORBIDDEN",
    "message": "Vous ne pouvez pas valider votre propre demande : elle est transmise au directeur."
  }
}
```

### 7.5 Facture et liquidation (COMPTA)

```http
POST /api/v1/expenses/{id}/invoice
```
```json
{
  "supplierInvoiceNumber": "FAC-0457",
  "invoiceDate": "2026-03-15",
  "amount": 5000000,
  "documentId": "…"
}
```

Réponse `200` : `status = "LIQUIDATED"`, et `GET /expenses/{id}/entries` renvoie :

```json
[
  {
    "number": "ACH-2026-000009",
    "journal": "ACH",
    "entryDate": "2026-03-15",
    "label": "Facture FAC-0457 / BC-2026-014",
    "lines": [
      { "account": "604", "debit": 5000000, "credit": 0, "activity": "A1.2", "donor": "Bailleur A", "budgetLine": "B1" },
      { "account": "401", "debit": 0, "credit": 5000000 }
    ]
  }
]
```

### 7.6 Paiement exécuté par l'ordonnateur (refus)

Le financier a ordonné le paiement et tente de l'exécuter avec son rôle COMPTA :
réponse `403`, code `PAYMENT_SEPARATION_REQUIRED`.

### 7.7 Exécution budgétaire

```http
GET /api/v1/projects/{id}/budget-execution?fiscalYear=2026
```
```json
{
  "data": [
    { "code": "B1", "label": "Intrants agricoles", "currency": "XOF", "budget": 12000000, "committed": 0, "paid": 5000000, "pending": 0, "available": 7000000, "rate": 41.7 },
    { "code": "B2", "label": "Fonctionnement terrain", "currency": "XOF", "budget": 1500000, "committed": 0, "paid": 45000, "pending": 0, "available": 1455000, "rate": 3.0 },
    { "code": "B3", "label": "Déplacements", "currency": "XOF", "budget": 2000000, "committed": 0, "paid": 270000, "pending": 0, "available": 1730000, "rate": 13.5 }
  ]
}
```

### 7.8 Situation des fonds du bailleur

```http
GET /api/v1/donor-agreements/{id}/funds-statement?to=2026-03-31
```
```json
{
  "data": {
    "currency": "XOF",
    "received": 30000000,
    "justifiedExpenses": 5315000,
    "balance": 24685000,
    "treasury": { "bank": 24500000, "cash": 185000, "total": 24685000 },
    "consistent": true
  }
}
```

`consistent = false` si le solde à justifier diffère de la trésorerie du projet : signal
d'erreur à investiguer avant tout rapport.

---

## 8. Intégration avec les modules existants

| Module | Lien |
|---|---|
| M01 Projets | Projet, composantes, sous-composantes, bailleurs, zones = axes analytiques |
| M05 Exécution | Quand M11 est actif, `budget_lines.actual_amount` et le coût d'une activité viennent des écritures, **plus de saisie manuelle** (`PATCH budget-lines` refusé sur ces champs) |
| M06 Analyse | Le taux d'exécution budgétaire lit `budget-execution` |
| M07 Évaluation | Coût réel par activité pour le critère « Efficience » |
| M10 Bibliothèque | Toute pièce (devis, BC, BL, PV, facture, preuve de paiement, reçu) est un document M10, référencé par son id ; confidentialité `PROJECT` par défaut |
| Licence | M11 est un module optionnel : sans licence M11, tous les endpoints `/finance/**`, `/expenses/**`, `/purchase-orders/**`, `/donor-agreements/**` répondent 403 `MODULE_NOT_LICENSED` |

---

## 9. Notifications

| Événement | Destinataires |
|---|---|
| Demande soumise | COMPTA du projet |
| Imputée | FIN |
| Contrôlée / BC signé | CP (visa) puis COORD |
| À valider | COORD (ou DIR si R2) |
| Validée | Demandeur, COMPTA, FIN |
| Paiement ordonné | COMPTA |
| Payée | Demandeur |
| Rejetée | Demandeur, avec le motif |
| Justification en retard | Demandeur, COORD |
| Écart d'arrêté de caisse ≠ 0 | FIN, COORD |

---

## 10. Audit

Chaque transition appelle `AuditService.record` (`EXPENSE_SUBMITTED`, `EXPENSE_VALIDATED`,
`PAYMENT_EXECUTED`, `ENTRY_REVERSED`, `PERIOD_CLOSED`…) en plus de `expense_events`. Les
montants et les comptes bancaires masqués n'apparaissent jamais dans les journaux techniques.

---

## 11. Découpage en lots

| Lot | Contenu | Critère de fin |
|---|---|---|
| 1 Socle comptable | `accounts`, `journals`, `fiscal_periods`, `journal_entries`, `journal_lines`, écritures manuelles, extourne, grand livre, balance | R5, R6, R7 vérifiées par des tests |
| 2 Chaîne de la dépense | `expenses`, BC, livraison, facture, paiement, petite dépense, avance, `availableActions`, écritures générées | Le scénario de l'annexe A rejoué donne exactement la balance de l'annexe |
| 3 Trésorerie | Comptes, virements internes, arrêtés de caisse, rapprochements | Arrêté et rapprochement de l'annexe A |
| 4 Bailleurs | Conventions, tranches, situation des fonds, rapport financier | `funds-statement` de l'exemple 7.8 |
| 5 Clôture | Clôtures mensuelle et annuelle, immobilisations, états SYCEBNL, export | Période verrouillée, export accepté par l'expert-comptable |

---

## 12. Critères d'acceptation (tests à écrire côté backend)

1. Rejouer **tout le scénario de l'annexe A** : la balance au 31 mars vaut 41 645 000 au débit
   et au crédit, banque 24 500 000, caisse 185 000, comptes 401, 421 et 585 soldés.
2. Un COORD ne peut pas valider sa demande (403) ; DIR le peut.
3. La personne qui a ordonné un paiement ne peut pas l'exécuter (403), même avec le rôle COMPTA.
4. Payer une dépense `VALIDATED` sans service fait ni facture : 409.
5. Une petite dépense au-dessus du plafond : 422.
6. Une nouvelle avance alors que la précédente n'est pas soldée : 409.
7. Une écriture déséquilibrée : 422. Une écriture dans un mois clôturé : 409.
8. Modifier ou supprimer une écriture `POSTED` : impossible (aucun endpoint) ; l'extourne crée
   l'écriture inverse et garde les deux.
9. Un rejet sans motif : 422. Un rejet libère le montant engagé.
10. Deux devises sur un même projet : aucun total ne les additionne.
11. `availableActions` correspond exactement aux transitions autorisées pour l'utilisateur.
12. Sans licence M11 : 403 `MODULE_NOT_LICENSED` sur tous les endpoints du module.

---

## 13. Points à valider (valeur par défaut proposée)

| N° | Question | Défaut retenu |
|---|---|---|
| 1 | Petites dépenses validées une par une ou par état de caisse ? | Une par une ; le mode lot est prévu par le paramètre |
| 2 | Un coordinateur par projet ou un seul ? Intérim ? | Rôle COORD par projet (périmètre existant) ; délégation datée à prévoir au lot 2 |
| 3 | Double validation DIR au-delà d'un montant ? | Non (paramètre nul) |
| 4 | Nombre de devis selon le montant ? | 3 devis au-delà de 3 000 000 |
| 5 | BINOV remplace TOM²PRO ou exporte vers lui ? | Les deux possibles ; l'export TOM²PRO au lot 5 |
| 6 | Mobile money ? | Méthode de paiement prévue, désactivée par défaut |
| 7 | Rôle caissier séparé ? | Non : le comptable tient la caisse |
| 8 | Le financier vise-t-il les petites dépenses ? | Non : arrêté de caisse périodique |
| 9 | Plan de comptes SYCEBNL par défaut et compte des fonds bailleurs | À fournir par l'expert-comptable avant le lot 1 |
