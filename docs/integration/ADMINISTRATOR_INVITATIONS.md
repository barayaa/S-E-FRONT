# Étape 05 — Invitations et activation centrale

Frontend local implémenté le 2 décembre 2026. En attente de recette. Aucune intégration
Spring Boot, aucun email, token sécurisé ou compte réellement authentifiable créé.
Tests complets différés et navigateur réservé à l’utilisateur.

## Interfaces et parcours

- `/platform-admin/invitations` : recherche organisation/destinataire/email/référence,
  filtres en attente/acceptée/expirée/révoquée, pagination de douze lignes, chargement,
  erreur, état vide et accès aux dossiers.
- `/platform-admin/invitations/nouvelle` : organisation prête, destinataire proposé
  depuis le contact principal, nom/email contrôlés, vérification puis confirmation motivée.
- `/platform-admin/invitations/:id` : destinataire, dates, validité, configuration du
  profil, renvoi/révocation, historique et activation lorsque les conditions sont réunies.
- `/platform-admin/invitations/organisation/:organizationId` : lien depuis une fiche
  ou l’assistant ; création si aucune invitation n’existe, sinon dossier actuel.
- `/invitation/:id/:revision` : parcours destinataire distinct de la console BINOV.

L’assistant utilise le même registre pour inviter et activer. Le bouton administratif
provisoire d’acceptation est supprimé : le destinataire renseigne désormais son profil
sur la page dédiée. L’ancien ordre accept_invitation de l’assistant est explicitement
refusé. Le dossier Organisation propose le lien vers le registre central.

## États et conditions

État stocké pending/accepted/revoked ; expiration dérivée de expiresAt et de l’horloge,
rafraîchie chaque minute et avant les écritures. Sept jours de validité constituent
une hypothèse provisoire. Une invitation acceptée ne redevient pas expirée.

Créer ou renvoyer requiert organisation en préparation, environnement prêt, licence
émise actuellement valide et configuration commerciale/dépendances cohérente. La
révocation reste possible pour une invitation non acceptée même si la licence a expiré.
Les invitations déjà acceptées ne sont ni révoquées ni réémises comme des invitations
non consommées. Un seul dossier d’administrateur principal par organisation ; remplacer
le destinataire après émission attend une règle explicite, pas une modification silencieuse.

Le renvoi conserve le dossier et l’historique, renouvelle l’échéance et incrémente sa
révision. L’ancien lien devient inutilisable. L’acceptation vérifie à nouveau révision,
état, échéance et préparation de l’organisation ; une révocation, une expiration ou un
renvoi intermédiaire empêche l’acceptation d’un ancien lien. Elle inscrit le profil,
acceptedAt et setupCompletedAt, mais n’active jamais l’organisation.

Activation BINOV séparée : invitation acceptée, configuration initiale présente,
environnement prêt, licence valide et éligible ; organisation preparing uniquement.
La réactivation d’une organisation suspendue n’est pas réalisée par cette activation
initiale. Chaque opération centrale exige un motif de 1 à 500 caractères et capture la
révision d’invitation, l’historique d’organisation et la révision de licence. Un contexte
obsolète est refusé sans faux succès. Les champs généraux ne peuvent écraser ces états.

## Configuration initiale et secrets

Le formulaire destinataire comprend nom, fonction, téléphone, mot de passe et confirmation.
La longueur proposée (12 à 128 caractères) est une validation frontend provisoire, pas une
politique serveur arrêtée. Les deux mots de passe doivent correspondre et ne peuvent être
entièrement vides/espaces. Aucun mot de passe ne passe dans le port mémoire, le journal,
l’identité locale ou un stockage navigateur : les contrôles secrets sont vidés avant
la commande et à la destruction de la page. En cas d’erreur, ils doivent être ressaisis.

Le résultat configure uniquement le profil du scénario. Il ne crée pas de secret utilisable
ni de vérification de mot de passe réelle. Le raccordement d’une création de compte sécurisée
et de la transmission TLS vers Spring Boot sera traité avec les contrats d’authentification.
Aucun hachage frontend ou faux jeton cryptographique n’est inventé.

## Identités et accès locaux

La session BINOV et la session client sont distinguées. Le guard BINOV refuse une session
client, et le guard client exige une identité cliente explicite. Choisir un espace dans
la page de connexion ne constitue toujours pas une authentification de production.

DemoSessionService conserve en mémoire les identités de scénario sans mot de passe.
Le personnage initial CLIENT-001/Mariam conserve seulement ORG-048/ORG-001. Une acceptation
ajoute uniquement l’organisation de l’invitation à l’identité correspondant à l’email ;
une nouvelle adresse reçoit une identité propre. Une adresse déjà enregistrée conserve
son identifiant et réunit ses appartenances explicites. Aucune identité BINOV ne reçoit
implicitement toutes les organisations.

Après acceptation, une session cliente est ouverte et l’organisation invitante est le
contexte préféré. Avant activation, le layout affiche l’indisponibilité et ne rend pas
les pages métier. Le choix d’un autre tenant déjà autorisé reste possible. Le changement
d’identité invalide les projections, annule les lectures et recharge les appartenances
avant les contrôles de routes ; aucun ancien tenant n’est réutilisé pour décider des droits.

Pour reprendre le scénario après une connexion BINOV, choisir Mon organisation et utiliser
l’adresse du destinataire accepté. Dans cette simulation seulement, l’email sélectionne le
personnage local et aucun mot de passe n’est vérifié. Les adresses de test non enregistrées
conservent le personnage initial afin de préserver le parcours précédent. Cela n’est pas
une autorisation serveur. Le mot de passe réel et le contexte appartiendront aux API.

L’administration cliente utilise maintenant l’identifiant/email de l’identité courante,
pas USR-001/Mariam codés en dur. Le premier accès d’un nouveau tenant initialise son
administrateur local avec le nom, la fonction et le téléphone saisis. L’adresse du compte
courant n’est pas éditable sans futur parcours de vérification. Les identités et données
restent en mémoire ; aucune session ou donnée ne survit à un rechargement.

## Source et frontières

CentralInvitationRepository expose list/execute/changes$ ainsi que readPublic/accept.
L’adaptateur mémoire relit les référentiels centraux avant écriture et refuse le mode API.
L’assistant délègue invite/activate à ce registre. OrganizationStore écoute ses changements
pour refléter acceptation, révocation et activation même depuis le parcours destinataire.
L’expiration est projetée grâce aux métadonnées invitationId/invitationExpiresAt du dossier.
Les écritures de compte n’altèrent pas la licence ou le provisionnement.

Le port public ADMINISTRATOR_INVITATION_ACCESS est dans core, lié au registre par une
composition à la racine. Le composant auth n’importe ni store ni composant BINOV. Le DTO
public est limité à l’organisation, au destinataire et à l’état utile au parcours, sans
journal interne, liste globale ou paramètres techniques. Les mutations centrales vérifient
également la présence d’une session BINOV locale.

Le lien id/révision est une référence de navigation du scénario, jamais un token sécurisé.
Il fonctionne pendant la même session SPA (bouton Ouvrir le parcours invité). Copier le lien
dans une autre instance ou recharger ne transporte pas les données mémoire. La route publique
locale est refusée en mode api ; son futur remplacement devra vérifier un jeton serveur
limité/expirable, la possession de l’email et les autorisations réelles. Aucun fallback.

Les historiques initiaux sont dérivés des dossiers déjà acceptés ; ils ne représentent pas
des emails envoyés ni des comptes créés durant cette intervention. Les nouvelles opérations
sont enregistrées uniquement lorsqu’une commande réussit. Les invitations du personnel
client (étape 11) restent un domaine distinct de cette invitation principale BINOV.

## Coordination et recette différée

À valider avec Spring Boot : DTO/identifiants, durée, validité des liens et versions,
concurrence/ETag, email et tokens, preuve du destinataire, création/rattachement d’identité,
politique de mot de passe, activation et reprise, remplacement d’administrateur principal,
autorisations, audit et modèle des appartenances multiples.

Recette en une instance sans rechargement : organisation → licence émise → environnement
prêt → invitation → parcours destinataire → profil accepté → connexion BINOV → activation
→ connexion Mon organisation avec l’email accepté. Contrôler également renvoi/lien obsolète,
révocation/expiration, formulaires erronés, conflits, organisation inactive et absence d’accès
implicite BINOV/client. Les mots de passe ne doivent jamais apparaître dans les stores/logs.

Compilation production exécutée et réussie (~945,93 kB initiaux), budgets inchangés. Aucun test ni navigateur pour cette tranche. Le test de
parcours d’ouverture a été adapté au registre et au profil, sans exécution ; son timeout
antérieur reste à examiner lors de la reprise qualité. Aucun résultat de tests précédents
ne constitue une validation de ces nouvelles fonctionnalités.
