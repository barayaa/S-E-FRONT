# Étape 04 — Supervision du provisionnement

Frontend local implémenté le 2 décembre 2026. Compilation de production réussie ;
recettes fonctionnelle/visuelle et tests en attente, selon l’instruction utilisateur.
Aucun navigateur, backend réel, SQL ou envoi d’email utilisé.

## Interfaces

- `/platform-admin/provisionnement` : registre des opérations, recherche normalisée
  nom/identifiants, filtre d’état, pagination de douze lignes, progression par étapes,
  référence et dernière mise à jour, chargement, erreurs et absence de résultat.
- `/platform-admin/provisionnement/:id` : fiche d’opération.
- `/platform-admin/provisionnement/organisation/:organizationId` : accès direct depuis
  une organisation, y compris avant sa première demande.

Une nouvelle préparation se demande depuis le registre, la fiche ou l’assistant
d’ouverture. Le formulaire vérifie organisation/licence avant confirmation explicite.
La fiche présente plan, erreur éventuelle, tentative, historique, informations de schéma,
liens vers le dossier et la licence. La relance, la validation d’étape et le signalement
d’échec demandent un motif administratif. Les saisies sont conservées en cas d’échec.

L’interface n’expose aucun hôte, connexion PostgreSQL, mot de passe, chaîne de connexion,
script SQL, stack trace ou log brut. Les catégories d’erreur sont des messages contrôlés
et associés à l’étape concernée. La version de schéma reste non renseignée si absente :
aucun numéro ou nom de migration réussie n’est inventé.

## Source commune avec l’assistant et les organisations

`features/platform-admin/provisioning` regroupe modèles/règles, port Observable,
adaptateur mémoire, store et deux pages lazy. L’adaptateur se fonde sur les repositories
existants et conserve un seul dossier d’opération par organisation. Aucun serveur mock.

L’adaptateur d’ouverture délègue désormais request_provisioning et confirm_environment
à ce registre, au lieu de modifier directement le statut de préparation. Les autres
transitions (invitation/activation) restent inchangées et distinctes.

Une écriture met à jour l’opération et le champ provisioning de la même organisation,
puis émet ProvisioningResult. ProvisioningStore suit changes$ et applique les retours dans
OrganizationStore ; l’assistant applique également le résultat de sa commande. Les
compteurs du dashboard, les fiches et listes Organisations suivent le même état. Les
lectures tardives du registre ne remplacent pas les écritures plus récentes.

Aucun changement du statut administratif, de la licence, des modules ou de l’invitation
n’est effectué par ce registre. Environnement prêt ne signifie pas organisation activée.
La projection client reprendra les états depuis les sources existantes lors d’une
actualisation ou d’une nouvelle entrée dans l’espace.

## Étapes et scénarios

Plan provisoire, à harmoniser avec Spring Boot : contrôles préalables, environnement
dédié, migrations du schéma, initialisation et contrôle de disponibilité.

Les états d’étape sont waiting/running/failed/succeeded ; ceux de l’opération sont
running/failed/succeeded, projetés sur running/failed/ready dans l’organisation.
La progression indique la part des cinq étapes terminées, pas un pourcentage de travail
réellement mesuré. Aucun délai, polling serveur ou progression automatique fabriqué.

En simulation, confirmer une étape termine l’étape courante et démarre la suivante ;
la dernière confirmation prépare l’environnement. Le signalement d’échec conserve les
étapes déjà terminées et inscrit catégorie/date/étape dans l’historique.

Une relance reprend la première étape non terminée, incrémente la tentative et conserve
l’historique des échecs. Elle ne recrée pas un environnement déjà prêt. Idempotence,
compensations et reprise réelle restent des décisions backend. La confirmation globale
depuis l’assistant termine les étapes restantes dans la simulation, sans réécrire les
dates connues ni inventer les dates des étapes historiques déjà confirmées.

Les opérations initiales sont dérivées des états existants : 48 dossiers au départ,
45 prêts, 2 en cours et 1 en échec (ORG-043). Les étapes anciennes sont des instantanés
de scénario, pas des preuves de migration exécutée : dates d’étape et version inconnues
restent null. Les anciennes préparations en cours/échec peuvent être consultées avec
une licence encore en brouillon, mais poursuivre ou relancer exige son émission valide.

## Contrôles avant mutation

- Organisation existante et encore en préparation initiale.
- Licence émise et actuellement valide pour demander, poursuivre ou relancer ;
  socle, sélection, versions et dépendances vérifiés par les règles Licences existantes.
- Le signalement d’un échec reste possible même si la licence n’est plus valide.
- Pas de seconde demande si une opération existe ; pas de relance d’un environnement
  prêt ou d’une opération en cours, pas d’avancement d’une opération arrêtée.
- Révision d’opération, historique d’organisation et révision de licence capturés avant
  confirmation ; contexte devenu obsolète refusé avant les écritures.
- Motif non vide, 500 caractères maximum ; erreur connue et correspondant à l’étape.

Les contrôles sont relus dans l’adaptateur avant mutation. Une erreur n’écrit aucun
succès. La mutation d’organisation est réalisée avant publication du nouvel état de
l’opération ; si son contrôle de concurrence échoue, l’opération reste inchangée.

## Séparation API et responsabilités

L’adaptateur mémoire refuse le mode api et expose manualProgress=true. Les commandes
advance/fail/complete servent uniquement aux scénarios locaux. Un adaptateur backend
exposera manualProgress=false et la progression viendra de l’orchestrateur Spring Boot,
pas de confirmations Angular exécutant réellement des migrations. Demandes et relances
restent soumises aux autorisations et règles serveur.

Aucun endpoint, transport tenant, schéma de base ou version de migration définitif n’est
fixé. ProvisioningRepository offre list/execute et un flux de changements permettant de
raccorder les futurs retours serveur. Harmoniser DTO, révisions/ETag, états, événements,
progression, reprise/idempotence, erreurs publiques, migrations et règles d’éligibilité.
L’accès support aux données métier n’est pas introduit.

Comme les autres données locales, toutes les opérations sont perdues au rechargement.
La compilation ne prouve ni une préparation PostgreSQL ni une isolation SaaS réelle.

## Validation à reprendre

Compilation Angular production exécutée après implémentation (~935,22 kB initiaux),
budgets inchangés. Les styles communs et spécifiques aux deux pages sont séparés pour
éviter de livrer tout le détail dans le registre. Avertissements connus de bundle/styles
sur les écrans existants. Aucun test ni navigateur lancé pour cette tranche.

Recette différée : organisation neuve → licence valide → demande → étape → échec →
relance → fin → retour invitation ; licences brouillon/expirée/suspendue ; doubles
demandes, confirmations obsolètes et refus sans faux succès ; cohérence assistant,
registres, dashboard et espace client. Deux anciens attendus de routes ont été ajustés
sans exécution. Le timeout antérieur du parcours d’ouverture reste à examiner.
