# ADR 0004 — Source Licences et cycle de vie simulé

Statut : retenu dans l’étape 02 autorisée par « continuons là où on s’était arrêté »,
après identification explicite de la gestion des licences comme prochaine étape.

Une seule application Angular. Domaine platform-admin/licenses avec repository
injectable, adaptateur mémoire, horloge civile testable, règles, store et pages lazy.
Initialiser une seule fois les exemples depuis les instantanés Organisations/Catalogue,
puis projeter les états/modules des organisations et les totaux du dashboard depuis
LicenseStore. Les autres dimensions de l’organisation restent indépendantes.

Les brouillons permettent une configuration préparatoire ; émettre, prolonger ou
réactiver requiert les modules réellement disponibles/validés/publiés. Le catalogue
actuel ne satisfait pas ces conditions. Les exemples historiques ne les contournent
pas. Aucune publication, activation tenant, facturation ou provisioning n’est ajouté.

Hypothèses : un dossier par organisation, association immuable, dates civiles UTC
avec fin inclusive, alerte à 30 jours, renouvellement par prolongation de la même
licence sans reprise implicite d’une suspension. Révisions et historique avant/après.
Ces choix restent à harmoniser avec Spring Boot ; voir integration/LICENSES.md.
