# Mise à jour liée aux invitations centrales (05)

L’identité du compte courant provient désormais de la session cliente explicite. Les
identifiants/email/noms du compte initial ne sont plus figés à USR-001/Mariam. Une
invitation principale acceptée donne l’appartenance locale à son organisation ; l’accès
reste bloqué jusqu’à l’activation BINOV. Lire ADMINISTRATOR_INVITATIONS.md pour les limites.
Les invitations du personnel décrites plus bas restent un domaine distinct.

---

# Espace tenant — étapes 10 à 14

Implémentation frontend du 2 décembre 2026, autorisée en une intervention par l’utilisateur.
Statut : frontend local implémenté, compilation exécutée, tests et recettes en attente.
Le navigateur reste exclusivement à l’utilisateur. Aucune nouvelle dépendance.

## 10 — Contexte, licence et accès

Les sources Organisations/Licences/Catalogue restent communes. La composition racine
projette uniquement les appartenances explicites du personnage client (ORG-048/ORG-001).
TenantWorkspaceContext conserve organisation, projet actif, identité de présentation,
licence, modules commerciaux et permissions. Les contrôles d’éligibilité et dépendances
Licences existants sont réutilisés. Aucun accès implicite aux autres tenants depuis BINOV.

TenantAccessGuard attend la lecture du contexte avant les contrôles. Les routes et la
navigation vérifient les permissions et l’attribution commerciale des modules. Le layout
réévalue également les droits pendant l’affichage ; une permission retirée ne laisse pas
la page affichée. Les commandes de l’adaptateur contrôlent à nouveau tenant et permission.
Une licence doit être actuellement valide, l’organisation active et l’environnement prêt.
La fin de validité est vérifiée avec la date UTC réévaluée chaque minute. Les changements
externes de souscription sont repris par Actualiser ou une nouvelle entrée dans l’espace.

Avant changement de tenant, quitter la route courante déclenche le guard de saisies non
sauvegardées. Si l’utilisateur refuse, le tenant ne change pas. Les projections et le projet
actif sont réinitialisés au changement ; les enregistrements locaux sont indexés par tenant.
Les lectures sont annulées et leurs générations invalidées à la déconnexion. Un chargement
de logo capture son tenant et ignore les retours après changement ou destruction de la page.

Le sélecteur de projet et les affectations utilisateurs consomment une projection minimale
id/nom, volontairement vide tant que M01 n’existe pas. Aucun faux portefeuille n’est créé.
Ces points d’intégration sont prêts ; un parcours sur de vrais projets attend M01.

## 11 — Utilisateurs

Routes `/tenant-workspace/utilisateurs`, `/nouveau`, `/:id`, `/:id/modifier`.
Recherche, filtre actif/désactivé/invité, pagination, fiche, création et modification,
fonction, département partagé avec les référentiels et plusieurs rôles. Email unique
à l’intérieur du tenant, références de rôles/départements/projets contrôlées.

Création directe d’un dossier actif ou invitation. Les invitations ont une échéance
provisoire de sept jours ; renouvellement, révocation et enregistrement de l’acceptation
sont locaux. Acceptation refusée si expirée/révoquée. Une invitation non acceptée ne se
réactive pas comme un compte désactivé. Aucun email, mot de passe ni jeton généré.
L’acceptation administrative ne constitue pas une acceptation sécurisée par le destinataire.

Activation/désactivation des comptes et historique rattaché à l’identifiant, y compris
après renommage. Les droits effectifs sont affichés en tenant compte de l’état du compte
et des modules souscrits. L’utilisateur courant ne peut se désactiver ; au moins un
administrateur prédéfini actif doit être conservé. Aucune administration d’un compte
plus habilité que l’acteur. Une affectation projet étrangère au tenant est refusée.

## 12 — Rôles et permissions

Deux rôles prédéfinis protégés (Administration et Consultation), duplication, rôles
personnalisés, nom unique, description, modification, matrice et export CSV. Les droits
réunissent les permissions des rôles attribués. Leur retrait se répercute sur le menu,
les routes et les commandes. Les exports neutralisent les préfixes de formule CSV.

Le registre est centralisé dans tenant-administration.model.ts et dérivé du catalogue
commercial du tenant : lecture/administration pour les fonctions transversales ;
consultation, création, modification, validation, export et administration pour chaque
module souscrit. Les permissions métier sont des déclarations provisoires ; elles
n’implémentent aucune action M01–M10. Aucun code de permission backend n’est prétendu validé.
La consultation est requise avant l’administration et les autres actions d’un module.
Un acteur ne peut attribuer un rôle ou une permission dépassant ses propres droits.
Le rôle administrateur protégé ne peut être modifié par le formulaire.

## 13 — Structure et référentiels

Un même service fournit départements, services, équipes, bureaux/antennes, pays,
régions, communes, secteurs, unités, types d’indicateurs, financements et partenaires.
Création, recherche, modification, description, code unique par type, rattachement,
archivage/réactivation. Relations provisoires : service→département, équipe→service,
région→pays, commune→région ; liens facultatifs, sans boucle par changement de niveau.
Ces conventions sont à harmoniser, pas une structure organisationnelle universelle imposée.

Pas de suppression destructive. Une référence utilisée par un utilisateur ou un enfant
actif ne peut être archivée ni changer de code. Réactivation d’un enfant interdite si son
parent reste archivé. Les listes de départements utilisées par le formulaire utilisateurs
proviennent de ce référentiel unique. Aucun jeu de pays ou partenaires arbitraires ajouté.

## 14 — Paramètres, profil, audit et notifications

Paramètres : identité administrative BINOV en lecture seule, nom d’affichage client,
logo PNG/JPEG/WebP limité à 200 Ko, couleur, fuseau IANA, format de date et préférence de
synthèses. Logo conservé en mémoire ; aucun stockage distant ou téléversement serveur.
Le nom contractuel et les conditions de licence ne sont jamais modifiés par ces paramètres.
La licence et ses modules sont consultables en lecture seule.

Profil : nom de présentation dans ce tenant, téléphone et préférences de notifications/
densité des listes. Le header, le logo, les dates des écrans client et les listes compactes
suivent les préférences. DisplayDatePipe utilise Intl pour les fuseaux IANA ; les dates
civiles de licence restent en UTC. Pas de changement de mot de passe ou d’email sécurisé
inventé. L’identité centrale devra être harmonisée avec le backend.

Journal interne : uniquement les actions de l’organisation courante, acteur, date,
recherche, filtre, pagination et configurations avant/après. Les données image ne sont
pas inscrites dans les snapshots, seulement une indication de personnalisation. Aucun
audit BINOV confidentiel réutilisé. Notifications générées par les actions locales,
compteur non lu, consultation et marquage comme lues. Les préférences d’email ne déclenchent
aucun envoi. Le journal local n’est ni signé ni un audit serveur infalsifiable.

## Architecture et persistance

Modèle, port injectable, adaptateur mémoire, store et pages dans
`features/tenant-workspace/administration`. Providers au niveau des routes lazy clientes.
Aucun import des stores de l’espace BINOV dans le tenant. Le contexte core reste
indépendant des fonctionnalités ; le store lui projette droits et présentation.

L’adaptateur conserve une Map par tenant et ne retourne que des copies. Les mutations
sont synchrones en mémoire, sans faux serveur HTTP. Le port délimite le remplacement
futur, mais ses signatures synchrones devront évoluer vers Observable pour les API.
Le mode api refuse ces adaptateurs et la session locale. Aucun fallback silencieux.
Données perdues au rechargement ; les deux appartenances locales ne sont pas des droits
issus d’une vraie authentification. L’utilisateur connecté reste le personnage de test
USR-001 : créer un dossier utilisateur ne crée pas une identité authentifiable.

## Coordination backend et contrôles différés

À convenir : identités/appartenances réelles et compte invité, DTO et identifiants,
permissions officielles et délégation, protection du dernier administrateur, concurrence,
projets, durée/token/email des invitations, archivage et hiérarchies, fichiers, préférences,
audit, événements et notifications. Aucun interceptor de tenant ou protocole de jeton
inventé : aucun appel métier HTTP n’existe encore ; T01/T02 fixeront ce transport.
Les guards et contrôles locaux ne remplacent jamais les autorisations serveur.

Compilation Angular de production exécutée après implémentation (~935,22 kB initiaux). Avertissements de
bundle/styles conservés, budgets inchangés. Aucun test ni navigateur pour cette tranche,
conformément à l’instruction. Restent à faire : recette complète des rôles, changement de
tenant avec saisie, invitations, isolement des données, références utilisées et erreurs.
Le timeout connu du test d’ouverture central reste à examiner lors de la reprise qualité.

## Attribution de modules — cohérence après 06

À la relecture du contexte, les rôles prédéfinis incluent les nouveaux modules souscrits
selon leur portée (Administration : actions déclarées ; Consultation : lecture). Les
rôles personnalisés n’obtiennent pas de droits implicites. Les définitions antérieures
sont conservées, les permissions effectives filtrées par la licence. Aucun état métier
n’est supprimé après retrait d’un module. Le nombre affiché est celui des permissions
actuellement disponibles. Voir ORGANIZATION_LIFECYCLE.md et harmoniser avec Spring Boot.
