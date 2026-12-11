# Topo du backend S&E et écarts avec le frontend

État au 9 décembre 2026, établi en lisant le code du backend (contrôleurs, DTO, migrations)
et les modèles et formulaires du front. Liste complète des routes : `BACKEND_ROUTES.md`.

## 1. Le backend en bref
- Java 21, Spring Boot 4.2, PostgreSQL ≥ 15, Flyway (68 migrations), JWT RS256 de 15 min
  et refresh token à rotation, OpenAPI sur `/swagger-ui.html`.
- **428 routes, 45 contrôleurs**, toutes sous `/api/v1`. Réponses `{ data, meta }`,
  pages `{ content, page }`, erreurs RFC 7807 avec `code` et `fieldErrors`.
- Autorisation fine par permission (`projet:action`, environ 200 codes) et par périmètre
  (organisation, projet, région → village). Rôles système : ADMIN, DIR, COORD, SUP, AGENT,
  FIN, BAIL.
- **Une seule organisation par déploiement, en pratique** : pas d'administration SaaS
  multi-organisations, pas de licence, pas de catalogue commercial de modules.
- Workflows de validation partout : soumission → validation → publication, avec historique.

## 2. Inventaire par domaine
| Domaine | Routes | Points forts |
|---|---|---|
| Authentification, sessions, MFA, mot de passe | 15 | login, refresh, `/auth/me`, sessions, MFA TOTP, mot de passe oublié |
| Utilisateurs, rôles, permissions, délégations | 18 | création de comptes, affectation de rôles avec périmètre, rôles personnalisés |
| Paramètres, référentiels, notifications, audit | 24 | régions, départements, communes, villages ; matrice des risques ; journal d'audit |
| M1 Projets | 70 | projets, workflow de statut, zones, équipe, composantes et sous-composantes, objectifs, activités et jalons, bailleurs, partenaires, lignes budgétaires, partages, calendrier |
| M2 Cadre logique | 32 | versions, résultats IMPACT/EFFET/PRODUIT, hypothèses, liens vers activités, indicateurs, risques et objectifs, théorie du changement, export |
| M3 Indicateurs | 25 | cibles par période, désagrégations, réalisations à valider, performance, statistiques, export |
| M4 Collecte | 38 | formulaires versionnés, soumissions à double validation, synchronisation mobile, pièces jointes par morceaux, imports CSV/Excel |
| M5 Exécution | 26 | avancement par quantité, validation, écarts, activités en retard, actions correctives, missions terrain |
| M6 Tableaux de bord et rapports | 34 | 17 vues agrégées, séries, répartitions, exports ; rapports avec workflow et partage |
| M7 Évaluations | 49 | évaluations OCDE-CAD, équipe, questions, méthodes, constats, preuves, recommandations suivies jusqu'à clôture, exports PDF/DOCX |
| M8 Bénéficiaires | 46 | individus, ménages (scission, transfert, lignage), inscriptions projet, interventions validées, doublons et fusion, effacement RGPD |
| M9 Risques | 18 | évaluations successives, risque résiduel, mitigations vérifiées, heatmap |
| M10 Documents | 23 | upload reprenable, versions, comparaison, intégrité, archivage, confidentialité |
| Imports transversaux, exports | 11 | projets, bénéficiaires, indicateurs, référentiels |

## 3. Correspondance avec le front
Légende : ✅ aligné · 🟡 adaptable par simple traduction · 🔴 écart de fond, décision nécessaire · ➕ le backend fait plus que le front.

### Administration et accès
| Sujet | Front | Backend | Verdict |
|---|---|---|---|
| Connexion | session simulée | JWT, déjà raccordé | ✅ |
| Organisations, licences, catalogue (espace BINOV) | complets en démo | **absents** | 🔴 rester en démo ou demander l'évolution |
| Utilisateurs | invitation par lien | création de compte, rôles avec périmètre géographique et projet | 🟡 adapter le formulaire |
| Rôles et permissions | `module.Mxx.action` | `ressource:action`, environ 200 codes | 🟡 pont de permissions déjà écrit |
| Paramètres (nom affiché, couleur, logo, format de date) | oui | paramètres génériques, matrice des risques | 🟡 vérifier les clés disponibles |
| Référentiels | listes libres (zones, secteurs, partenaires, financements) | géographie hiérarchique, bailleurs, partenaires | 🔴 voir « secteurs » et « zones » |

### M01 Projets
| Champ ou concept | Front | Backend | Verdict |
|---|---|---|---|
| Code, nom, description, objectif, dates, budget, devise | oui | oui (`generalObjective`) | ✅ |
| Programme (projet parent) | `kind: program`, `programId` | **absent** | 🔴 |
| Secteurs | `sectorIds` | **absent** | 🔴 |
| Zones | identifiants d'un référentiel plat | région, département, commune, village | 🟡 sélecteur hiérarchique à faire |
| Partenaires et financements | listes d'identifiants | bailleur principal (`donorId`) et partenaires associés | 🟡 un seul bailleur principal côté backend |
| Responsable et équipe | `leaderId`, `teamIds` | `managerId`, équipe avec rôle, zone et dates | ➕ |
| Cible de bénéficiaires | une valeur | bénéficiaires et ménages directs | ➕ |
| Objectifs | un texte | liste d'objectifs généraux et spécifiques | ➕ |
| Jalons du projet | liste titre et date | calendrier projet | 🟡 |
| Statuts | brouillon, planifié, en cours, en pause, clôturé, archivé | EN_PREPARATION → SOUMIS → APPROUVE → EN_COURS ↔ SUSPENDU → CLOTURE | 🔴 workflow d'approbation à adopter ; pas d'« archivé » |
| Structure | axe > composante > sous-composante, **budget par niveau** | composante > sous-composante, **sans axe ni budget** | 🔴 |

### M02 Cadre logique
| Sujet | Front | Backend | Verdict |
|---|---|---|---|
| Niveaux | impact, effet (outcome), résultat, produit, activité | IMPACT, EFFET, PRODUIT ; les activités sont celles du projet, liées | 🔴 le niveau « résultat » n'existe pas ; les activités ne sont pas des nœuds |
| Versions et validation | brouillon, approuvé, révision | DRAFT → SUBMITTED → VALIDATED → PUBLISHED, nouvelle version par copie | 🟡 |
| Hypothèses, risques, sources de vérification | champs texte par nœud | hypothèses typées, risques liés au registre M9 | ➕ |

### M03 Indicateurs
| Sujet | Front | Backend | Verdict |
|---|---|---|---|
| Fiche (code, titre, définition, unité, sens, fréquence, source, responsable, baseline) | oui | oui, plus niveau et moyens de vérification | ✅ |
| Type | quantitatif, pourcentage, ratio, qualitatif | texte libre `type` | 🟡 |
| Agrégation | somme, moyenne, dernière, **pondérée** | SUM, AVERAGE, LAST, COUNT, MIN, MAX (mesures validées) | 🟡 « pondérée » n'existe pas côté backend |
| Cible finale et intermédiaires | une cible et des cibles datées | cibles par période, éventuellement désagrégées | ➕ |
| Mesure | valeur, **texte qualitatif, numérateur et dénominateur**, pièces jointes, ventilation multiple | valeur, période, source, justification, zone, **une** désagrégation par réalisation | 🔴 indicateurs qualitatifs et ratios à revoir |
| Validation des mesures | brouillon, à valider, validée, à corriger | SUBMITTED, VALIDATED, REJECTED | ✅ |

### M05 Exécution et finances
| Sujet | Front | Backend | Verdict |
|---|---|---|---|
| Rattachement de l'activité | structure facultative | **sous-composante obligatoire** | 🔴 |
| Avancement | pourcentage déclaré et dépense déclarée | quantité réalisée sur quantité prévue, pondération, validation | 🔴 logique différente |
| Budget d'activité | montant par activité | **aucun** ; le budget est porté par des lignes budgétaires du projet | 🔴 |
| Jalons et livrables | oui | oui, avec pondération et preuves | ✅ |
| Retards et actions correctives | texte libre | actions correctives suivies (affectation, vérification, clôture), missions terrain | ➕ |
| **Module Budget et finances** (conventions bailleurs, tranches, lignes par catégorie et bailleur, réallocations, engagements, dépenses avec pièces) | complet | **lignes budgétaires seules** (prévu, engagé, réalisé, sans bailleur, catégorie ni composante) | 🔴 écart le plus important |

### Compléments
| Module | Verdict | Principal écart |
|---|---|---|
| M04 Collecte | ➕ | backend bien plus riche (versions, double validation, mobile, imports) ; le formulaire front devra être étendu |
| M06 Tableaux de bord | ✅ | client déjà prêt ; manque une série financière côté backend |
| M07 Évaluations | ➕ | backend structuré OCDE-CAD ; le front est plus simple |
| M08 Bénéficiaires | 🟡 | front : nom, sexe, âge, taille, lieu ; backend : identité, village, vulnérabilité, ménages, inscriptions, interventions |
| M09 Risques | 🟡 / 🔴 | catégories et statuts à traduire ; le registre d'**incidents** du front n'existe pas côté backend |
| M10 Documents | 🟡 | backend : catégorie, confidentialité, upload par morceaux ; front : type, description, étiquettes |

## 4. Décisions à prendre avant de brancher les formulaires
1. **Finances** : faire évoluer le backend (conventions, tranches, engagements, dépenses) ou réduire l'écran Finances aux lignes budgétaires ?
2. **Structure du projet** : supprimer l'axe et le budget par composante côté front, ou les ajouter au backend ?
3. **Programmes et secteurs** : à ajouter au backend, ou à retirer du front ?
4. **Statuts de projet** : adopter le workflow d'approbation du backend (recommandé : c'est un vrai besoin de contrôle).
5. **Cadre logique** : passer aux 3 niveaux du backend, les activités devenant des liens.
6. **Avancement des activités** : passer à la quantité réalisée validée (plus robuste), ou garder le pourcentage déclaré ?
7. **Indicateurs qualitatifs et ratios** et **incidents** : évolution backend ou retrait.
8. **Espace « Administration BINOV »** (organisations, licences, catalogue) : reste en démonstration tant que le backend n'a pas de gestion SaaS.

Recommandation : là où le backend est plus riche ou plus rigoureux (workflows, quantités
validées, cadre logique, M4, M7, M8), **aligner le front sur le backend**. Pour les écarts
où le front porte un vrai besoin exprimé en réunion (finances de A à Z, structure budgétée,
programmes), **demander l'évolution du backend** à son équipe, avec ce document à l'appui.

## 5. Retours à faire à l'équipe backend (constatés en intégration)
| # | Constat | Proposition |
|---|---|---|
| B1 | Pas d'endpoint « organisation courante » : le front ne peut pas afficher son nom | `GET /api/v1/organization` ou nom dans `/auth/me` |
| B2 | Objectif général stocké deux fois (`generalObjective` et liste `objectives`), la soumission exige la liste | Une seule source de vérité |
| B3 | Afficher le portefeuille demande 4 à 5 appels par projet (détail, zones, partenaires, composantes, sous-composantes) | Liste enrichie ou `GET /projects/{id}?expand=zones,partners,structure` |
| B4 | Taille de page limitée à 100 sans le documenter dans Swagger | Documenter la limite |
| B5 | Pas de suppression de composante ni de sous-composante | `DELETE` ou archivage |
| B6 | Composantes sans budget ni axe ; activités sans budget | Voir décisions 2 et 6 ci-dessus |
| B7 | Un seul bailleur par projet ; pas de programmes ni de secteurs | Voir décision 3 |
| B8 | Le rôle ADMIN n'a aucun droit métier (voulu ?) | Confirmer la séparation des rôles |
| B9 | `mvnw` non exécutable dans le dépôt ; PostgreSQL ≥ 15 requis mais README mentionne 18 sans le minimum | `git update-index --chmod=+x mvnw` ; préciser la version minimale |
| B10 | La coordination gère l'équipe (`project:manage_team`) mais ne peut pas lister les utilisateurs (`user:read`) | Annuaire minimal des membres de l'organisation pour les rôles projet |
| B11 | Types : « ONG » accepté et converti pour un bailleur, refusé pour un partenaire | Validation homogène, ou endpoint listant les types autorisés |
| B12 | Seul le rôle Finance voit le budget ; la coordination et la direction ne voient pas les lignes | Confirmer la règle métier (lecture du budget pour DIR et COORD ?) |
| B13 | Une activité ne se clôture qu'avec la quantité validée en M5 ; aucun message ne l'annonce avant l'action | Exposer la quantité validée dans `ActivityView` |
| B14 | **Anomalie** : un administrateur de périmètre « organisation » ne peut pas attribuer un rôle limité à une région (404) : `PerimeterScopeGuard.coversZone` ignore les affectations d'organisation | Considérer qu'une affectation d'organisation couvre toutes ses zones |
| B15 | Seul l'ADMIN lit les paramètres : les autres rôles n'ont ni le nom d'organisation ni les préférences d'affichage | Lecture des paramètres d'affichage pour tout utilisateur authentifié (lié à B1) |
| B16 | Paramètres en clé / valeur libres sans liste de clés reconnues | Documenter les clés, ou exposer un schéma |
| B17 | Un utilisateur ne peut pas modifier ses propres coordonnées (téléphone) | `PATCH /auth/me` limité aux champs personnels |
| **B18** | **Bloquant M2** : dès qu'un cadre logique contient un résultat, `GET /logframes/{id}`, `/diagram`, `/theory-of-change`, `GET` et `PATCH /results/{id}` répondent 500 (`LazyInitializationException` sur `LogframeResult.indicatorIds`, `open-in-view: false`) | `LogframeService.java` l. 1004 : `Set.copyOf(result.getIndicatorIds()), Set.copyOf(result.getRiskIds())` au lieu des collections Hibernate brutes |
| B19 | Pas de liens de causalité libres entre résultats (le front proposait un tableau « théorie du changement ») | À confirmer : la hiérarchie stricte Impact → Effet → Produit suffit-elle ? |
| B20 | Ni la coordination ni la direction ne peuvent créer ou modifier le cadre logique (réservé au rôle SE) | Confirmer la répartition des rôles |
| B21 | Une mesure ventilée (ex. « Femmes ») n'entre pas dans le total de l'indicateur | Confirmer la règle : faut-il saisir aussi la mesure globale ? |
| B22 | Type, niveau, unité et fréquence des indicateurs sont du texte libre | Listes de valeurs fermées, comme pour le statut |
| B23 | Pas de niveau « axe stratégique » au-dessus des composantes | Entité `ProjectAxis` (code, nom, description, ordre) et `axisId` facultatif sur la composante |
| B24 | Pas de budget sur composantes et sous-composantes | Champ `budget` (montant prévu) sur les deux, contrôle somme ≤ budget du projet |
| B25 | Un seul bailleur par projet (`donorId`) | Sources de financement multiples : `project_fundings` (bailleur, montant, devise, période) |
| B26 | Pas de secteurs d'intervention | Référentiel `sectors` + liaison projet ↔ secteurs |
| B27 | Aucune suppression de projet | `DELETE /projects/{id}` limité aux projets EN_PREPARATION jamais soumis |
| B28 | M5 : `POST /progress/{id}/validate` ne vérifie pas la séparation des tâches (l'auteur peut valider sa propre déclaration) | Refuser si `reportedBy` = utilisateur courant, comme pour les mesures d'indicateurs (le front masque déjà le bouton) |
| B29 | M5 : une version corrective validée s'additionne à la déclaration d'origine (`sumValidated` compte les deux) | Exclure la déclaration remplacée (`correctiveOfProgressId`) du total |
| B30 | M5 : la coordination (COORD) ne peut ni déclarer ni valider un avancement (`progress:create/validate` réservés à CP, SUP, AGENT) | Confirmer la répartition des rôles |
| B31 | M5 missions : l'AGENT n'a que `field_mission:read` — il ne peut ni déclarer son départ ni déposer son rapport de retour | Autoriser le chef de mission (`agentUserId`) à passer sa mission IN_PROGRESS → DONE avec rapport |
| B32 | M5 missions : `PATCH /field-missions/{id}` ignore les champs `null`, impossible de vider un champ (zone, lieu, superviseur…) | Distinguer « absent » et « vidé » (ex. chaîne vide = effacer) |
| B33 | M09 risques : `ownerId` (risque) n'est pas contrôlé — n'importe quel utilisateur, même d'une autre organisation, peut être désigné ; la ligne est d'ailleurs dupliquée dans `RiskService.update` | Vérifier l'appartenance à l'organisation (comme pour les missions) |
| B34 | M09 : `POST /mitigations/{id}/verify` accepte une mesure encore PLANNED et ne vérifie pas que le vérificateur diffère du responsable de la mesure | Exiger IN_PROGRESS ou DONE, et une autre personne que le responsable |
| B35 | M09 : la coordination (COORD) ne peut ni clôturer un risque ni vérifier une mesure ; la direction (DIR) est en lecture seule | Confirmer la répartition des rôles |
| B36 | M10 : `GET /documents` sans `projectId` renvoie les documents de **tous** les projets de l'organisation, sans appliquer le périmètre projet de l'utilisateur (le filtre n'est appliqué que si `projectId` est fourni) | Restreindre aux projets du périmètre (`scopeGuard`) + documents sans projet |
| B37 | M10 : un document dont l'envoi a échoué reste en `DRAFT` indéfiniment, sans suppression possible pour son auteur (`document:delete` n'est donné à aucun rôle métier) | Purge des brouillons anciens, ou suppression autorisée à l'auteur tant que le document est en `DRAFT` |
| B38 | Preuves (`evidenceDocumentIds`) des avancements, actions correctives et missions : aucun contrôle que les documents existent, sont finalisés et appartiennent au même projet | Valider chaque identifiant (document ACTIVE, même projet ou organisation) |
| B39 | M09 : la preuve d'un avancement de mesure d'atténuation (`evidenceDocumentId`) est enregistrée mais aucune route ne permet de relire les mises à jour d'une mesure | Exposer `GET /mitigations/{id}/updates` (et accepter une liste de preuves comme ailleurs) |
| B40 | M08 : aucune séparation des tâches sur la validation des interventions (l'auteur peut valider sa propre saisie, SE/SUP ayant create et validate) | Refuser `validate`/`reject` par le créateur de l'intervention |
| B41 | M04 : l'AGENT n'a pas `submission:read` — il ne peut ni lister ses collectes, ni rouvrir un brouillon, ni voir celles qu'on lui renvoie pour correction. CP, COORD et DIR n'ont aucun droit `form:*` / `submission:*` (module invisible pour eux) | Donner `submission:read` (limité à ses propres collectes) à l'AGENT ; `form:read` + `submission:read` à CP/COORD/DIR |
| B42 | M04 : une pièce jointe envoyée sans `submissionId` n'est lisible que par son auteur et aucune route ne la rattache ensuite à la collecte (le front crée désormais le brouillon avant le premier fichier) | Rattacher automatiquement les `attachmentId` cités dans le payload à la collecte |
| B43 | M04 : l'intégration de données externes ne passe que par un fichier. Aucun connecteur KoboToolbox / ODK Central (jeton d'API, formulaire source, récupération planifiée des nouvelles soumissions) | Ajouter un connecteur côté serveur (le jeton d'API ne doit jamais transiter par le front) qui réutilise la logique d'`ImportService` |
| B44 | M04 : seuls SE (et ADMIN) ont `import:collections`. L'importateur devient « créateur » des collectes : il ne peut plus faire la validation finale de ce qu'il a importé | Ouvrir l'import au CP/COORD si souhaité ; prévoir que la validation finale soit faite par un autre SE |
| B45 | M07 : `approve` et `publish` ne vérifient pas que le décideur est différent de celui qui a soumis l'évaluation ; un COORD ou SE qui a les deux droits peut soumettre puis approuver seul | Refuser l'approbation par l'auteur de la soumission (séparation des tâches), comme pour la validation des collectes |
| B46 | M06 : le rapport `REALISATIONS` n'est filtré ni par projet ni par organisation ; `BENEFICIARIES` liste les noms de toute l'organisation, et tout porteur de `report:read` de l'organisation peut ensuite le lire. Le front ne propose pas ces deux types | Filtrer par projet et par périmètre ; réserver les listes nominatives aux rôles habilités (`beneficiary:read:pii`) |
| B47 | M06 : `/reports/generate` ignore `periodStart`, `periodEnd` et `filters` ; le contenu est un extrait brut de tables (identifiants techniques, codes d'énumération), pas un rapport narratif de progrès ou pour un bailleur | Appliquer la période ; produire des libellés lisibles ; prévoir des modèles de rapport (progrès, bailleur) |
| B48 | M06 : `publish` n'exige pas l'état `APPROVED` (un brouillon peut être publié directement) ; `ReportJobView` n'expose pas l'auteur, et `approve`/`reject` ne vérifient pas que le relecteur diffère de l'auteur | Exiger `APPROVED` avant publication ; exposer `requestedBy` ; refuser l'auto-approbation. Le front n'affiche « Publier » qu'après approbation |
| B49 | M06 : les partages par rôle (`targetRoleCode`) ne sont jamais pris en compte à la lecture (`roles = List.of()` dans `canReadReport`) ; `cancel` ne s'applique qu'aux rapports en cours alors que la génération est synchrone | Charger les rôles de l'utilisateur ; retirer ou rendre utile l'annulation. Le front ne propose que le partage nominatif |
| B50 | Connexion : quand la double authentification est active, un code absent ou faux renvoie la même erreur qu'un mauvais mot de passe (`INVALID_CREDENTIALS`). Le front ne peut pas savoir qu'il doit demander le code | Renvoyer un code distinct (`MFA_REQUIRED`) quand le mot de passe est bon mais le code manque ou est faux. En attendant, le front propose un lien « J'ai activé la double authentification » |
| B51 | Mot de passe oublié : le lien envoyé par e-mail est `MAIL_RESET_BASE_URL?token=…`. Sans `MAIL_ENABLED`, `MAIL_HOST` et `MAIL_RESET_BASE_URL`, la demande répond 503 | Configurer `MAIL_RESET_BASE_URL` sur `https://<domaine du front>/reinitialiser-mot-de-passe` et un serveur SMTP. Le front affiche un message clair en cas de 503 |
| B52 | M1 : `PATCH /components/{id}` ignore `axisId: null` (impossible de détacher une composante de son axe) et `UpdateSubcomponentRequest` n'a pas de `componentId` (impossible de déplacer une sous-composante). Les axes ne portent pas de budget | Accepter le détachement (`axisId` vide) et le déplacement ; confirmer qu'un axe n'a pas de budget propre (le front affiche la somme de ses composantes) |
| B53 | **Régression M3** (commit `ea286b3`, B22) : `IndicatorService.indicatorNature` renvoie `QUALITATIVE`, `RATIO`, `PERCENTAGE` en majuscules, mais `resolveRealisationValue` les compare à `"qualitative"`, `"ratio"`, `"percentage"`. Résultat : une mesure qualitative est refusée (« value requis »), numérateur et dénominateur sont ignorés, la borne 0-100 d'un pourcentage n'est plus contrôlée. Le libellé `"QUALITATIF"` des alias n'est plus atteignable (comparaison en minuscules) | Comparer aux valeurs renvoyées (`"QUALITATIVE".equals(nature)`…) ; ajouter un test d'intégration par type de mesure |
| B54 | M6 : la série `metric=BUDGET` additionne lignes, engagements et dépenses de tous les projets du périmètre sans tenir compte de leur devise ; ses montants engagés et dépensés viennent de la chaîne financière V72, non validée (voir § 6). Sans `metric`, `/series` renvoie aussi les trois séries budgétaires | Ventiler par devise (ou refuser le mélange) ; rattacher la série au futur M11. Le front ne l'affiche que pour un seul projet, dans sa devise |

## 6. Suivi des retours — état au 11 décembre 2026
Après le pull du 11 décembre (23 commits du 9 au 10 décembre, migrations V69 à V75).

**Traités par le backend** : B1, B2, B3, B4, B5, B9, B10, B11, B12, B13, B14, B15, B16, B17,
B18, B20, B21, B22, B23, B24, B25, B26, B27, B28, B29, B30. B6 et B7 sont couverts par B23
à B26 et le budget prévu par activité (V75). En plus : mesures qualitatives et ratios (V73),
série `metric=BUDGET` des tableaux de bord.

**Non traités** : **B31 à B51** (missions, risques, documents, preuves, séparation des tâches,
collecte, rapports dont **B46**, connexion MFA). B8 et B19 restent des questions ouvertes.

**Attention, numérotation** : les commits « chaîne financière (B31-B36) » ne correspondent pas
à nos B31 à B36. Ils ajoutent dans la base (V72, `/projects/{id}/finances`) conventions,
tranches, lignes enrichies, engagements, dépenses et réallocations, avec une seule décision
de dépense par FIN, DIR **ou** COORD. Cela ne suit pas le cadrage M11 : module à part, toute
dépense validée par le **coordinateur**, rôle COMPTA, phases engagement → liquidation →
ordonnancement → paiement, écritures SYCEBNL. À trancher avec le développeur avant tout
branchement de `/finances`.

## 7. Corrections faites sur notre branche backend — 11 décembre 2026
Branche locale `binov/retours-integration` du dépôt `S-E-BACKEND` (depuis `main`, non poussée).
Migrations V76 et V77 ; démarrage vérifié sur la base locale (V69 à V77 appliquées, entités
validées, santé `UP`). Tests d'intégration non lancés (Docker absent).

| Commit | Retours |
|---|---|
| `b4cecd1` | B53 mesures qualitatives et ratios |
| `75c4417` | B46-B49 rapports : périmètre, aucune donnée nominative, revue par un autre, publication après approbation, partages par rôle ; 4 types de rapport qui échouaient corrigés |
| `9e7e120` | B33, B34, B38, B40, B45 : séparation des tâches, responsables de l'organisation, preuves contrôlées (`EvidenceGuard`) |
| `045a192` | B36, B37, B41, B42, B44 : documents dans le périmètre, brouillon supprimable par son auteur, `submission:read_own`, rattachement des pièces jointes, import ouvert à CP/COORD |
| `830aa4e` | B31, B32, B39, B50 : chef de mission, champs à vider, historique des mitigations, `MFA_REQUIRED` |
| `4efa271` | B35, B51, B52, B54 : droits risques de la coordination, configuration e-mail, structure déplaçable, budget par devise |

Arbitrages retenus (pratique courante des outils de suivi-évaluation) :
- **B8** : l'administrateur reste technique, sans droit métier (séparation des tâches).
- **B19** : cadre logique en hiérarchie stricte Impact → Effet → Produit ; les liens de causalité
  passent par la théorie du changement déjà présente.
- **B35** : la coordination clôture les risques et vérifie les mesures (jamais les siennes) ;
  la direction supervise (lecture, carte, historique).

Reste : **B43** (connecteur KoboToolbox / ODK Central côté serveur, à concevoir), et le module
**M11** (la chaîne financière V72 reste hors cadrage).
