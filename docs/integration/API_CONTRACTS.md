# Intégration Spring Boot — orientations et sujets ouverts

Aucun contrat métier ni endpoint n'est figé. La gestion des organisations dispose
désormais d’un adaptateur de données en mémoire et d’un store commun au dashboard.
Aucun mock serveur, appel HTTP métier, authentification réelle ou transport tenant
n’est implémenté. Voir [Organisations](ORGANIZATIONS.md).
`apiBaseUrl: '/api'` est une valeur publique provisoire centralisée dans les environnements,
à harmoniser avec le reverse proxy et le backend ; aucune configuration secrète.

## Principes retenus
- API sécurisées Spring Boot ; PostgreSQL invisible du frontend.
- OpenAPI comme référence versionnée et validée conjointement.
- DTO provisoires identifiés comme tels ; génération éventuelle quand le contrat se stabilise.
- Services propres aux fonctionnalités ; infrastructure commune dans core seulement si utile.
- Le backend contrôle tenant, appartenance, état organisation, licence, permission et périmètre.
- Ne pas recalculer officiellement agrégations, unicité ou réalisations dans Angular.

## Conventions proposées, à valider
Identifiants opaques ; dates civiles séparées des instants horodatés ; pagination et tri
cohérents ; erreurs structurées avec code métier, erreurs de champs et corrélation ;
version/ETag pour les conflits ; identifiant et étapes pour les traitements asynchrones.
401 à traiter par la session, 403 comme refus d'action sans déconnexion automatique.
Éviter une relance automatique d'écriture sans idempotence garantie.

## Arbitrages nécessaires
Mécanisme d'authentification, stockage et renouvellement ; CSRF/CORS selon le choix ;
transport explicite du tenant et comportement multi-onglets ; contrat des permissions
et périmètres ; actualisation des licences et droits ; activation/invitation ; reprise de
provisionnement ; consultation/export des historiques désactivés.
Ne pas confondre synchronisation d'une collecte et validation métier.

## Travail parallèle futur
Préparer les contrats du parcours organisation/licence/provisionnement/invitation,
puis les adaptateurs d’API validés des deux espaces de la même application. Le
repository local Organisations est une première étape autorisée, sans API métier tenant. Remplacer les endpoints par groupes cohérents, conserver
les mêmes DTO validés et les mêmes scénarios de réussite/échec. Exclure les mocks de production.

## Démonstration graphique actuelle
La connexion et la récupération sont simulées sans appel HTTP. Le booléen de session
et le guard de démonstration ne préjugent d'aucun contrat d'authentification réel.
Le tableau de bord et les organisations utilisent le même répertoire en mémoire,
sans serveur mock ni données métier de tenants.

## Catalogue central

Le port CatalogRepository et son adaptateur mémoire servent de référence au dashboard
et aux libellés de modules des Organisations. Aucun endpoint n’est inventé. Les codes,
versions, catégories, états et contrôles locaux de dépendances sont provisoires.
Harmoniser stabilité/renommage des codes, matrice technique, permissions, versions
compatibles et attestations de publication avec Spring Boot. Aucune transition réelle
ni attribution commerciale dans cette tranche. Voir [Catalogue](CATALOG.md).

## Licences — étape 02

LicenseRepository (list/create/update/execute) fournit la simulation locale. Le registre
Licences est désormais la source des états/modules commerciaux présentés par les
Organisations et des totaux du dashboard. Aucun endpoint, contrat ou tarif définitif.
Harmoniser unicité par organisation, dates civiles et fin inclusive UTC, alerte, grâce,
révisions/ETag, renouvellements/avenants, transitions et disponibilité des modules.
Les opérations relisent les références avant écriture et n’activent pas de tenant.
La politique centrale autorise émission, prolongation et réactivation en simulation,
sans certifier une disponibilité technique réelle. Les validations métier sont conservées. Voir [Licences](LICENSES.md).

## Convention de simulation désormais applicable

La disponibilité commerciale locale ne certifie aucune livraison réelle. Les dix
modules ont des indicateurs demoCommercial distincts. DATA_ACCESS_MODE=api ignore ces
indicateurs et interdit les adaptateurs mémoire et la session de démo. Aucun repli
silencieux ; fournir les providers HTTP et la sécurité convenus. Tous les futurs
parcours (préparation, invitations, comptes, rôles et accès) appliqueront ce principe
sans supprimer règles de cohérence ni isolation. Voir SIMULATION_POLICY.md.

## Administration tenant — contrats à harmoniser

Interfaces locales 10–14 : appartenances, utilisateurs/invitations, rôles et permissions,
projets (projection id/nom), référentiels hiérarchiques, identité visuelle/préférences,
profil, audit interne et notifications. Les codes de permissions sont provisoires et
n’attestent pas une implémentation des opérations métier. Durée d’invitation de 7 jours,
protection d’un administrateur prédéfini actif, délégation limitée et relations de
référentiels sont des hypothèses. Le port synchrone local devra devenir asynchrone
avec concurrence/version et erreurs convenues. Aucun header, cookie, jeton, endpoint,
stockage fichier ou contrôle de sécurité Spring Boot inventé. Voir TENANT_ADMINISTRATION.md.

## Provisionnement — contrats à harmoniser

ProvisioningRepository local : list, execute et changes$ d’opération+organisation.
Confirmer états, cinq étapes proposées, référence de schéma, erreurs publiques,
versions/ETag, événements/progression, reprise/idempotence et conditions licence.
Le compteur d’historique d’organisation n’est qu’un contrôle de concurrence local.
Les commandes advance/fail/complete ne doivent pas être transmises comme des ordres de
migration de production : le serveur orchestre et atteste l’état. Demande/relance
nécessitent autorisations serveur. Aucun endpoint ou paramètre PostgreSQL inventé.
Voir PROVISIONING.md.

## Invitation principale — étape 05

Modèle local : révision, échéance, pending/accepted/revoked, profil/setup et historique.
Expiration dérivée. Commandes centrales create/resend/revoke/activate distinctes de
l’acceptation destinataire. Harmoniser durée (7 jours proposée), validation des profils,
politique de mots de passe (12–128 proposée dans l’UI), preuve email, jeton limité,
consommation/renvoi, rattachement d’identité, dernières révisions et conditions d’activation.
Le lien local id/révision ne doit jamais être utilisé comme autorisation de production.
Le port mémoire n’accepte aucun mot de passe ; le raccordement sécurisé du formulaire
nécessitera le contrat auth backend. Les identités email/membres locales ne sont ni une
base de comptes ni des habilitations serveur. Voir ADMINISTRATOR_INVITATIONS.md.

## Cycle de vie des organisations — 06

Harmoniser archived et sa réversibilité, transitions administratives, motif et identifiant
confirmé, périodes de licence, reprise d’accès, protection d’archives, conservation/export,
acteur/audit et révisions d’organisation/licence/invitation. lifecycle et le compteur
d’historique sont des conventions frontend locales, pas un contrat serveur définitif.
Définir la portée dynamique des rôles prédéfinis après attribution/retrait de modules.
Aucun renouvellement/suspension commercial implicite, aucune purge ou suppression de base.
Voir ORGANIZATION_LIFECYCLE.md.
