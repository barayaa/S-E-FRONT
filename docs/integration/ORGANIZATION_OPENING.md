# Mise à jour après l’étape 05

Invitations et activation sont désormais déléguées au registre central commun. L’ancien
bouton d’acceptation administrative est remplacé par un parcours destinataire avec profil.
Le compte doit être configuré avant activation explicite BINOV. Lire
[Invitations centrales](ADMINISTRATOR_INVITATIONS.md). Les descriptions initiales ci-dessous
conservent l’historique de 03 et ne définissent plus la source de ces transitions.

---

# Mise à jour après l’étape 04

Les commandes de préparation de l’assistant sont désormais déléguées au registre de
provisionnement commun. Supervision détaillée, étapes, erreur et relance sont
implémentées ; les liens de l’assistant et des organisations y conduisent.
Voir [Provisionnement](PROVISIONING.md). Les limites PostgreSQL/API demeurent.
Le texte suivant conserve le périmètre initial de 03 ; les passages annonçant la
supervision de 04 comme future sont remplacés par cette mise à jour.

---

# Étape 03 — Assistant d’ouverture d’une organisation

Implémentation frontend du 2 décembre 2026. Validation technique complète, recette
visuelle et métier en attente. L’utilisateur a demandé de privilégier les implémentations
concernant les tenants et de reporter les tests et contrôles complets.

## Parcours disponible

Route lazy `/platform-admin/organisations/:id/ouverture`. La création des informations
générales y conduit directement. La fiche et le menu de la liste donnent accès à la
reprise. La modification des informations depuis l’assistant y revient après sauvegarde.
Le formulaire Licence existant est réutilisé, sans second référentiel ni second éditeur.
L’organisation associée est fixée par le contexte de l’assistant.

1. Informations générales : formulaire existant, dossier en préparation.
2. Licence et modules : dates, socle, compléments et contrôles existants ; sauvegarde
   du brouillon puis récapitulatif. Émission explicite avec motif et révision.
3. Préparation : demande explicite passant à running, puis confirmation explicite
   passant à ready. Pas de progression automatique ni de fausse migration exécutée.
4. Administrateur : nom et email proposés depuis le contact mais à confirmer ;
   invitation pending, enregistrement explicite de l’acceptation accepted puis activation.

Chaque opération comporte une confirmation. Les erreurs conservent le contexte et
n’ajoutent aucun succès. Historique et compteurs Organisations/dashboard suivent la
source existante. Le changement d’organisation réinitialise saisies et confirmations.

## Simulation et limites

Toutes ces transitions sont locales, conformément à SIMULATION_POLICY.md. Elles ne
créent aucune base PostgreSQL, migration, boîte email, compte réel ou lien sécurisé.
Enregistrer l’acceptation est une commande administrative de simulation, pas une preuve
d’identité ou une acceptation sécurisée par le destinataire. Aucun email n’est envoyé.
Ces limites restent dans la documentation, conformément à la consigne graphique.

L’assistant réalise le minimum nécessaire au parcours. Les étapes 04/05 restent à
réaliser pour la supervision détaillée : opérations, progression, erreurs/relance,
migrations, registre d’invitations, renvoi/révocation/expiration, acceptation sécurisée
et configuration initiale du compte. Une préparation échouée et une invitation expirée
ne sont pas contournées par cet assistant. Pas de réactivation d’organisation suspendue.

## Données, contrôles et raccordement

OrganizationOpeningRepository expose execute(id, command). Son adaptateur mémoire
relit organisations, licences et catalogue, puis applique openingIssues avant mutation.
Il accède à l’adaptateur Organisations en mémoire pour une écriture limitée aux états
et au destinataire ; cette écriture n’est pas ajoutée au port général CRUD. Le raccordement
réel remplacera le provider d’ouverture par un adaptateur HTTP, sans mutation locale.
L’adaptateur d’ouverture est refusé en mode api ; aucun repli de production.

OrganizationStore reçoit le résultat et conserve sa protection contre les lectures
tardives. Les états de licence et modules restent projetés depuis les sources existantes.
La reprise est déduite des états enregistrés, sans second objet de parcours divergent.
Seules les données enregistrées sont reprises pendant la session. Les saisies non
sauvegardées et toutes les données après rechargement ne sont pas persistées.

Hypothèses provisoires à valider avec Spring Boot : licence émise actuellement valide
(active/expiring), éligibilité commerciale et dépendances cohérentes à chaque transition ;
organisation preparing uniquement ; environnement ready avant invitation ; invitation
accepted et environnement ready avant activation. Une période future, expirée ou suspendue
ne suffit pas. Activation séparée et explicite. Les opérations conservent les quatre
états indépendants. Les confirmations capturent l’organisation, la révision de licence
et la longueur de l’historique pour refuser un contexte devenu obsolète. Ce dernier
compteur est une convention locale, à remplacer par une révision serveur/ETag.

## État de validation

Les sources applicatives et nouveaux tests ont compilé via le builder de tests avant
la dernière demande de report. Dernière exécution : 91 tests réussis sur 92 ; le long
parcours complet a dépassé le délai de 5 secondes. Son résultat reste à examiner, sans
supposer qu’il réussit. Les modifications suivantes n’ont pas fait l’objet d’une nouvelle
exécution : protection du changement de tenant et derniers liens d’interface.
Aucun build final validé n’est revendiqué. Aucun navigateur utilisé. Recette utilisateur
et contrôles complémentaires reportés selon l’instruction du 2 décembre 2026.
