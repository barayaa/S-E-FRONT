# ADR 0007 — Invitation principale et identité de scénario

Date : 2 décembre 2026. Décision de frontend simulé, sans contrat d’authentification définitif.

Le registre central d’invitations est la source commune de l’assistant, des dossiers et
du parcours destinataire. Ce dernier passe par un port public core relié à la racine,
sans dépendance auth→platform-admin. Les événements mettent à jour OrganizationStore.

L’acceptation enregistre le profil et une appartenance locale explicite, pas l’activation
de l’organisation. Le changement BINOV/client est explicite et le contexte précédent
est invalidé. Un petit registre mémoire permet de reprendre le scénario avec l’email
invité, sans stocker ou vérifier un mot de passe. Les secrets de formulaire sont effacés.

Le lien id/révision sert uniquement à la navigation et à l’invalidation locale lors
d’un renvoi ou d’une consommation. Il n’est pas un jeton sécurisé. Tous ces adaptateurs,
la session et la route publique locale sont refusés en mode API. Spring Boot devra
fournir la preuve email, les jetons, comptes, sessions et autorisations réelles.

Durée, politique de mot de passe, remplacement d’administrateur et conditions exactes
restent provisoires. Voir ../integration/ADMINISTRATOR_INVITATIONS.md.
