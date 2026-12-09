# Mise à jour — étapes 10 à 14

Les pages précédemment provisoires Utilisateurs/Rôles/Référentiels/Paramètres/Profil
sont désormais implémentées, ainsi qu’Audit et Notifications. Le contexte intègre les
permissions, les protections de changement de tenant et une projection de projet active
(vide tant que M01 n’existe pas). Voir [Administration tenant](TENANT_ADMINISTRATION.md).
La sécurité réelle et les API ne sont pas intégrées ; tests/recettes reportés.
Le contenu suivant décrit la livraison initiale de 09, conservée pour son historique.

---

# Espace des organisations — étape 09

Implémentation frontend du 2 décembre 2026. Priorité utilisateur : étapes 09 à 14,
avant la reprise des étapes 04 à 08. Procéder par tranche, sans recommencer l’existant.
Tests complets reportés à sa demande ; navigateur réservé à l’utilisateur.

## Interface disponible

À la connexion, choisir « Mon organisation » dans Espace de travail, puis utiliser
les identifiants de test habituels. La connexion reste locale, sans transmission ni
stockage des identifiants. Le choix d’espace n’est pas un rôle ni une autorisation réelle.
Aucun lien de support ne donne implicitement accès à un tenant depuis la console BINOV.

Route `/tenant-workspace` protégée par le guard de parcours local existant. Layout
client distinct : sidebar rétractable/mobile, identité et choix d’organisation, fil
d’Ariane, contexte projet sans faux projet sélectionné, notifications vides, profil
et déconnexion. Le lien de marque ramène à l’espace client, jamais à la console BINOV.
Navigation clavier/mobile : lien d’évitement, piège de focus du tiroir existant,
Échap, arrière-plan inerte et boutons nommés. Pas de badge prototype ou version décorative.

Accueil : présentation de l’organisation, état vide du portefeuille (aucun chiffre métier
inventé), outils de base, compléments souscrits, raccourcis de configuration et résumé
readonly de l’abonnement. Bouton Actualiser. Les dates/modules sont ceux des sources
centrales. Les opérations administratives BINOV et leur audit ne sont pas exposés.

## Sources et périmètre

Le port TENANT_WORKSPACE_SOURCE et TenantWorkspaceContext sont dans core, sans import
de fonctionnalités. `src/app/tenant-workspace-source.ts` est la composition au niveau
application : il projette en lecture seule les repositories Organisations/Licences/
Catalogue existants. Aucun second référentiel de noms, licence ou modules. Les services
métier des deux espaces ne s’importent pas entre eux. Layout et pages consomment cette
projection. Le provider est au niveau de la route client.

Les seules appartenances initiales du personnage client Mariam Diallo sont ORG-048 et
ORG-001. Ce sont des références explicites de simulation, indépendantes du personnage
administrateur central. Une nouvelle organisation créée ou une invitation acceptée ne
crée pas encore d’appartenance client : ce raccordement appartient aux étapes 10/11.
Le libellé Administratrice de l’organisation est une présentation, pas un moteur RBAC.

À chaque entrée dans le layout et actualisation, les repositories sont relus. Les
modules commerciaux disponibles/publiés de la licence alimentent la navigation. Un
tenant non actif, environnement non prêt ou licence non valide affiche un accès
indisponible. Ce filtrage est une base UI, pas une sécurité backend ni la totalité des
règles d’accès de l’étape 10. Il n’existe encore aucun cache de données métier/projet.
Au changement d’organisation, les projections sont recalculées et la route revient à
l’accueil ; à la déconnexion le contexte est vidé. Pas de persistance navigateur.

Le provider local refuse le mode API. Son futur remplacement HTTP devra utiliser les
appartenances/permissions et la référence temporelle serveur. Aucun fallback de données
locales, header tenant ou jeton inventé.

## Écrans à venir

Routes prêtes vers utilisateurs, rôles, référentiels, paramètres et profil. Elles
présentent une page d’attente, sans faux formulaire opérationnel. Les dix entrées
modules dirigent vers une page d’attente adaptée au module autorisé ; un code absent
ou non souscrit n’est pas présenté comme accessible. Aucune interface M01–M10 livrée.

Étape 10 : contexte SaaS complet, appartenances/projet actif, droits effectifs, guards,
expiration actualisée et purge/annulation des futurs états métier. Étapes 11/12 :
utilisateurs, invitations et rôles/permissions. Étape 13 : structure et référentiels.
Étape 14 : paramètres, profil, notifications et audit interne réels dans la simulation.
Le choix de projet sera activé quand des projets seront effectivement disponibles.

## Validation

Build de production exécuté avec succès après implémentation. Bundle initial ~930,94 kB ;
avertissements de taille conservés, budgets inchangés. Aucun test lancé pour cette
tranche, conformément à la demande. L’ancien test du squelette client a été adapté
à la session et au nouveau titre, sans exécution. La validation visuelle/métier reste
à faire par l’utilisateur. Le timeout connu du parcours d’ouverture reste à examiner.
