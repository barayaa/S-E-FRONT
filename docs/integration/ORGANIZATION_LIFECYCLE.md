# Étape 06 — Cycle de vie des organisations

Frontend local implémenté le 2 décembre 2026. Statut : En attente de recette.
Aucun backend, base ou compte réel modifié. Tests complets différés à la demande ;
aucun navigateur utilisé. Les conditions ci-dessous sont provisoires, à valider avec Spring Boot.

## Interfaces

La fiche Organisation possède une section Cycle de vie. Les menus du répertoire
proposent suspension/réactivation et accès à cette section selon le statut. Un lien
prépare uniquement la confirmation, jamais une mutation automatique.

La section réunit les quatre états distincts (organisation, licence, environnement,
invitation), le dernier motif, les actions disponibles, les blocages et les liens utiles.
Le formulaire confirme un motif de 1 à 500 caractères ; l’archivage demande également
l’identifiant exact de l’organisation. Les saisies non enregistrées déclenchent une
confirmation avant de quitter la section ou le dossier.

## Transitions administratives

| Action | Avant | Après | Conditions locales |
|---|---|---|---|
| Activation initiale | preparing | active | Parcours Invitations existant (05), non dupliqué |
| Suspension | active | suspended | Motif obligatoire |
| Réactivation | suspended | active | Licence valide/éligible, environnement prêt, invitation acceptée et compte configuré |
| Archivage | preparing ou suspended | archived | Licence non active/non à venir, aucune préparation en cours, aucune invitation utilisable en attente, motif et identifiant confirmé |
| Restauration | archived | preparing ou suspended | État non actif avant archivage connu, motif obligatoire |

Une suspension ne suspend pas la licence. Un renouvellement de licence ne réactive pas
l’organisation. Une restauration ne réactive ni l’accès ni la licence : elle reprend
l’état non actif mémorisé. L’état archived et les métadonnées lifecycle sont nouveaux,
provisoires et protégés des formulaires d’informations générales.

L’archivage exige de suspendre une licence active/à échéance ou à venir. Une licence
brouillon, suspendue, expirée ou absente ne bloque pas par elle-même cette opération.
Une invitation pending devenue expired ne reste pas utilisable et ne bloque pas
l’archivage ; une invitation encore valide doit être révoquée. Une invitation acceptée
n’est pas une invitation en attente et ne supprime pas son compte lors de l’archivage.
Il n’y a aucune suppression de base, utilisateur, rôle, module, document ou historique.

## Cohérence avec licences, modules et espace client

Les liens de renouvellement ouvrent l’opération existante de Licence, sans nouvelle
implémentation des dates ou transitions. Les modules et dates restent édités dans le
formulaire de licence existant, avec socle, dépendances, éligibilité, motif et révision.
La fiche Organisation réunit maintenant ses événements et ceux de sa licence ; les
sources d’historique restent propriétaires, sans recopier ces événements dans un autre registre.

Un dossier archivé reste consultable dans BINOV, filtre et compteur inclus. Informations
générales, invitations et opérations commerciales sont fermées à l’écriture jusqu’à
restauration ; les adaptateurs contrôlent cette règle en plus des interfaces. Une règle
pure organizationLicenseIssues est partagée par écrans et adaptateur Licence.

Le contexte client conserve ses appartenances explicites, mais ne permet le travail que
pour une organisation active avec licence et environnement valides. Une suspension ou un
archivage est donc repris à l’actualisation ou à la prochaine entrée/changement d’identité.
Il n’existe pas de canal de révocation serveur en temps réel dans cette simulation. La
sécurité et l’invalidation effective des sessions resteront assurées par Spring Boot.

Les données d’administration cliente sont conservées en mémoire indépendamment des
modules souscrits. Retirer un module ne supprime aucune donnée ni définition historique
pour le rétablir ultérieurement. Les permissions effectives restent filtrées par la
licence. Les rôles prédéfinis Administration et Consultation sont dérivés de leur portée
(tous les modules souscrits / lecture) et prennent en compte les nouvelles attributions
à la relecture du contexte. Les rôles personnalisés ne reçoivent pas de droits additionnels
implicitement. Le compteur de la matrice indique les permissions actuellement disponibles.
Les modules métier M01–M10 restent des pages d’attente, pas des données métier livrées.

## Source et architecture

OrganizationLifecycleRepository expose execute et changes$. L’adaptateur mémoire relit
organisations, licences, catalogue et invitations, vérifie les versions et appelle une
écriture interne ciblée dans InMemoryOrganizationRepository. Aucun second jeu d’organisations
ni tableau de transitions exécutées dans les composants. OrganizationStore reçoit les
résultats et protège les écritures récentes contre les lectures tardives ; listes,
fiches, compteurs et activité du dashboard suivent les mêmes enregistrements.

Les commandes capturent identifiant, statut et longueur d’historique d’organisation,
révisions de licence et d’invitation. La mutation est refusée si le contexte a changé.
Les événements enregistrent motif, date, statut avant et statut après. Les métadonnées
lifecycle conservent dernière action/motif/date et état non actif avant archivage. Aucun
horodatage de décision passée n’est inventé pour les anciens dossiers sans métadonnées.

Le mode API refuse l’adaptateur mémoire. Une session BINOV locale est exigée pour les
commandes ; une session cliente ne dispose pas de ces opérations. Ce contrôle local
n’est pas une authentification ou une autorisation serveur. Les futures commandes HTTP,
DTO, versions/ETag et droits seront convenus avec le backend, sans endpoint inventé.
L’activation initiale reste dans CentralInvitationRepository, le provisionnement dans
son registre et la licence dans LicenseRepository.

## Conservation, consultation et décisions ouvertes

La conservation décrite concerne la mémoire de l’instance frontend. Tous les scénarios
sont réinitialisés au rechargement, comme les tranches précédentes. Aucun délai de purge,
facturation, paiement, durée de conservation ou mécanisme d’export métier après expiration
n’est défini. L’accès client est bloqué lorsque le contexte n’est plus valide ; consultation,
export et rétention réels après suspension/expiration/désactivation restent à valider.
La console centrale ne donne aucun accès implicite aux données confidentielles des clients.

Coordonner états/transitions, archivage et réversibilité, suspension commerciale séparée,
préconditions de réactivation, rôles prédéfinis, propriété des historiques, audit, acteurs,
concurrence, sessions et règles de conservation avec Spring Boot. Le compteur d’historique
est une convention locale, pas un contrat de version serveur définitif.

## Validation et recette différée

Compilation Angular production exécutée et réussie, budgets inchangés ; avertissements
connus de bundle/styles. Aucun test ni navigateur pour cette tranche. Ne pas déduire une
validation fonctionnelle ou de sécurité des anciennes suites ou de cette compilation.

Recette à reprendre : suspension avec licence inchangée ; réactivation refusée avant
renouvellement/reprise de licence ; archivage refusé si licence active/invitation utilisable/
préparation en cours ; archive confirmée puis restauration non active ; dossier/compteurs/
historiques conservés ; refus d’écriture sur archive ; retrait puis réattribution d’un
module avec permissions effectives recalculées et aucun effacement ; confirmations devenues
obsolètes, erreurs et changement de contexte avec saisie. Le timeout du test d’ouverture
antérieur reste à examiner lors de la reprise qualité.
