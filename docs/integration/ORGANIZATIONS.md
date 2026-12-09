# Mise à jour — cycle de vie (06)

Le statut administratif inclut désormais archived. Suspension, réactivation conditionnelle,
archivage et restauration vers un état non actif sont implémentés dans une section dédiée.
Les champs de cycle de vie restent protégés des formulaires généraux ; une archive est
consultable mais non modifiable jusqu’à restauration. Lire
[Cycle de vie](ORGANIZATION_LIFECYCLE.md). Les mentions initiales d’actions désactivées
ci-dessous conservent l’historique du premier périmètre et sont remplacées par cette mise à jour.

---

# Organisations clientes — tranche informations générales

Statut : démonstration locale implémentée le 1er décembre 2026. Types, champs et
transitions provisoires ; aucune convention Spring Boot n’est définitivement fixée.
Référence fonctionnelle relue : dossier de conception v1.1, pages 6–9, notamment
« Créer et ouvrir un espace client ». La maquette est une proposition, pas un contrat API.

## Périmètre livré

Routes sous `/platform-admin/organisations` : liste, `/nouvelle`, `/:id`,
`/:id/modifier`. Une application Angular, composants standalone OnPush, chargement
lazy, NG-ZORRO et SCSS. Aucune dépendance supplémentaire.

Liste : recherche insensible aux accents et à la casse par nom, sigle ou identifiant ;
filtres combinables par statut administratif, type et état de licence ; dix lignes
par page, ordre de création décroissant, retour en première page après filtrage.
Chargement, erreur avec reprise, répertoire vide, absence de résultats et dossier
introuvable sont traités. Le tableau défile dans son conteneur sur petit écran.

Création : seule l’étape informations générales enregistre des données. Les trois
étapes suivantes sont visibles et explicitement indisponibles. L’identifiant local
est généré automatiquement ; aucun paramètre PostgreSQL n’est demandé.

Fiche : vue d’ensemble des quatre états, informations générales modifiables,
licence, modules, provisionnement, administrateurs et historique local. Les états
techniques sont consultables ; aucune opération de mise en service n’est exécutée.
Les menus permettent désormais d’ouvrir ou préparer la licence du registre central.
La suspension/réactivation/activation de l’organisation et les invitations restent
indisponibles ; elles sont distinctes des opérations simulées de licence.

## Source de données et remplacement futur

`features/platform-admin/organizations/organization.data.ts` est la seule fixture
organisationnelle. Ses 48 dossiers sont fictifs : 42 actifs, 3 suspendus, 3 en
préparation ; 42 licences actives dont 5 à échéance ; 2 préparations en cours et
1 en échec. Les coordonnées utilisent exclusivement `exemple.invalid`. Les anciennes
fixtures indépendantes d’organisations et d’activités du dashboard ont été supprimées.
Les libellés des modules proviennent désormais du catalogue central, sans métier
livré. Les anciennes attributions restent fictives, pas des activations effectives.

`OrganizationRepository` définit trois opérations Observable : `list`, `create`,
`update`. Le token `ORGANIZATION_REPOSITORY` utilise `InMemoryOrganizationRepository`.
`OrganizationStore` centralise le cache réactif, les états de lecture, les écritures et
les synthèses. Le dashboard calcule ses totaux, récents, historique mensuel, alertes
liées aux organisations et activités depuis ce même store. Le graphique se décale
sur six mois à partir du dernier enregistrement ; le compteur « ce mois-ci » utilise
le mois courant UTC. Les taux et dates d’expiration réels ne sont pas calculés : le
statut fictif `expiring` représente les cinq échéances de la démonstration.

Une lecture ne peut pas écraser une écriture plus récente réalisée pendant son
chargement. Les informations modifiables sont copiées explicitement : même un objet
contenant d’autres propriétés ne peut écraser les quatre états, l’identifiant, les
modules, la date de création ou l’historique. Ce contrôle local n’est pas une frontière
de sécurité et ne remplace aucun contrôle serveur.

Les créations et modifications survivent à la navigation interne et au bouton
Actualiser. Un rechargement du navigateur réinitialise entièrement la démonstration.
Aucun localStorage, sessionStorage, IndexedDB, serveur mock, appel HTTP métier ni
journalisation de coordonnées n’est utilisé. L’historique local n’est pas un audit
sécurisé et ne conserve pas les anciennes coordonnées.

Pour intégrer Spring Boot : fournir un adaptateur HTTP au même token, harmoniser
les DTO et codes d’erreur, puis adapter pagination serveur, filtrage, conflits de
version et habilitations. `list` charge actuellement tous les dossiers ; ce choix
est limité à la démonstration de 48 enregistrements. Aucun endpoint n’est inventé.
Retirer l’adaptateur mémoire de la configuration lors du raccordement réel ; cette
version entière reste une démonstration, y compris son build de production.

## Formulaire — obligations proposées

Obligatoires : dénomination, type, pays, adresse électronique professionnelle,
nom et adresse électronique du contact principal. Facultatifs : sigle, ville,
adresse, téléphone, site web, fonction et téléphone du contact.

Dénomination : 160 caractères maximum ; sigle 30 ; pays et ville 100 ; adresse 300 ;
nom/fonction du contact 120 ; adresses électroniques 254 ; téléphones 30 ; site 250.
Les valeurs obligatoires composées d’espaces sont refusées ; les textes sont élagués
à l’enregistrement. Adresses électroniques validées par Angular. Téléphones fournis :
7 à 20 chiffres, avec espaces, +, parenthèses, points ou tirets. Site facultatif : URL
HTTP/HTTPS avec hôte comportant un point et sans identifiants intégrés. Ces contrôles
n’attestent pas l’existence d’un domaine, d’une adresse électronique ou d’un numéro.
Le pays est un texte libre ; un référentiel partagé reste à convenir.

Le contact est un interlocuteur administratif, pas un utilisateur ni un administrateur
automatiquement invité. L’unicité de nom ou de sigle n’est pas imposée ; les règles
réelles et les identifiants définitifs relèveront de Spring Boot.

## États provisoires et transitions

| Dimension | Valeurs locales | À la création |
|---|---|---|
| Organisation | `preparing`, `active`, `suspended` | `preparing` |
| Licence | `unconfigured`, `draft`, `active`, `expiring`, `expired`, `suspended` | `unconfigured` |
| Provisionnement | `not_started`, `running`, `ready`, `failed` | `not_started` |
| Invitation | `not_sent`, `pending`, `accepted`, `expired` | `not_sent` |

Transitions réellement disponibles : absent → dossier `preparing` par création ;
modification des informations → conservation intégrale des quatre états existants.
Aucune transition de cycle de vie n’est exposée. Les états avancés ne proviennent
que des fixtures identifiées comme fictives.

Parcours futur à valider avec le backend : licence configurée/validée et modules
compatibles ; préparation non démarrée → en cours → prête ou en échec ; invitation
non envoyée → en attente → acceptée ou expirée ; organisation préparée → active après
contrôles. Reprise d’un échec, suspension et réactivation : politiques encore ouvertes.
Un échec ne doit jamais activer le tenant. Le rapport exact entre acceptation de
l’invitation et activation reste à arbitrer. Les modules attribués ne signifient pas
qu’un accès est autorisé ; la liste présente désormais des attributions explicitement
fictives, sans affirmer une activation technique.

## Recette manuelle à compléter

1. Lancer `npm start` depuis `suivie_front`, puis ouvrir l’adresse réellement annoncée.
2. Entrer dans la démonstration, ouvrir Organisations, chercher « solidarite »,
   combiner les filtres, tester les pages et l’absence de résultat.
3. Créer un dossier avec des coordonnées fictives ; vérifier les validations,
   l’identifiant généré et les quatre états initiaux.
4. Revenir à la liste, rechercher le nom, ouvrir la fiche puis modifier les coordonnées.
5. Revenir au dashboard : total augmenté, nouvel élément récent et historique cohérents.
6. Consulter les rubriques provisoires ; vérifier qu’aucun bouton ne simule une mise
   en service. Examiner l’échec d’Association Espoir et un dossier suspendu.
7. Vérifier clavier, focus, menus d’actions, tableau défilant et formulaires à 375 px,
   768 px et en largeur desktop. Un rechargement doit restaurer les fixtures initiales.

Les tests Angular couvrent le parcours routé et les composants dans jsdom ; ils ne
constituent pas une recette visuelle navigateur. Le lancement local depuis l’exécuteur
a été refusé avec `listen EPERM 127.0.0.1:4200`. Le connecteur navigateur signale aussi
que son hôte est indisponible. Aucun rendu réel ni contrôle mobile abouti n’est revendiqué.

## Raccordement à l’étape 02 Licences

LicenseStore devient la source des états et modules commerciaux. Les anciens champs
license/modules des fixtures restent des instantanés utilisés une seule fois pour
initialiser les exemples. OrganizationStore projette les données du registre, sans
muter état administratif, provisioning ou invitation. Les pages attendent le chargement
et affichent les erreurs de cette source. La section Licence ouvre le dossier central
ou préremplit la création pour une nouvelle organisation sans licence. Les modifications
générales de l’organisation conservent l’association et tous les autres états.
Voir LICENSES.md pour la simulation, l’expiration et l’éligibilité au catalogue.
