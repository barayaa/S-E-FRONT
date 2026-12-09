# ADR 0008 — Cycle de vie administratif et conservation

Date : 2 décembre 2026. Règles locales provisoires, à coordonner avec Spring Boot.

Un repository de cycle de vie distinct du CRUD possède suspension/réactivation et
archivage/restauration. Il relit les sources, vérifie les versions puis écrit uniquement
statut, métadonnées et historique de la même organisation. Il ne copie pas les opérations
Licence, Invitations ou Provisionnement. OrganizationStore reste la projection commune.

L’archivage est réversible, sans suppression, et revient vers un état non actif. Les
préconditions conservatrices empêchent une archive pendant une préparation ou une
invitation utilisable, ou avec licence active/future. Écritures de l’archive bloquées.
Les droits métier et données historiques ne sont jamais supprimés par retrait de module.
Les rôles prédéfinis suivent les nouveaux modules à la relecture ; les rôles personnalisés
restent explicites. Aucun renouvellement ne réactive l’organisation implicitement.

Ces conventions ne fixent pas durée de conservation, purge, accès/export après expiration
ou politique commerciale définitive. Mode API refusant les adaptateurs locaux, contrôles
et autorisations serveur à intégrer. Voir ../integration/ORGANIZATION_LIFECYCLE.md.
