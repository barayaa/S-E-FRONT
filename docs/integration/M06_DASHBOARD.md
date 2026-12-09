# Tableau de bord client (vue d'ensemble) et contrat M6

Retour DG du 4 décembre : vue d'ensemble trop plate. Refonte du 9 décembre 2026.

## Lecture proposée (révision du 9 décembre, après recette)
Retours : bandeau bleu en dégradé jugé « généré », et trop de défilement. Désormais :
1. Barre projet sobre (blanche) : code, nom, statut, période, jours restants, rythme
   (avancement physique comparé au temps écoulé). Le choix du projet se fait dans
   l'en-tête de l'application, sans doublon.
2. Ligne « santé » : cartes KPI colorées (mini-jauges, repère du temps écoulé), jamais fusionnées en score (temps écoulé,
   avancement physique, atteinte des résultats, exécution budgétaire) ; le repère
   indique le temps écoulé.
3. Onglets avec badges (retards, indicateurs mesurés, taux budgétaire, risques
   critiques) : Synthèse (tendance + points d'attention), Exécution (donut + Gantt),
   Résultats (indicateurs par niveau de performance), Finances (montants +
   répartition), Risques (mode API), Échéances et portefeuille.
   Zone d'onglet calée sur la hauteur d'écran (clamp 360–660 px) : pas de défilement
   de page sur un écran portable courant ; défilement interne aux listes longues.
   En dessous de 1100 px, les panneaux s'empilent. Navigation clavier par flèches.

## Architecture
- `home/dashboard/dashboard-api.model.ts` : copie du contrat backend
  `com.ong.se.dashboard.api.dto` (taux en pourcentage 0–100+).
- `home/dashboard/project-dashboard.model.ts` : modèle de restitution unique
  `ProjectDashboard`, construit par `buildLocalDashboard` (dépôts de démonstration)
  ou `mapApiDashboard` (sections M6). Les graphes ne connaissent que ce modèle.
- `home/dashboard/dashboard-api.client.ts` : client HTTP de `/api/v1/dashboards`
  (`me`, `overview`, `portfolio`, `projects/{id}`, sections, `series`, `breakdown`).
  `projectDashboard(id)` agrège `projects/{id}`, `series?granularity=MONTH` et
  `breakdown?groupBy=ZONE` ; séries et répartition sont facultatives (403 toléré).
- `home/charts/*` : composants SVG sans dépendance (jauge, donut, tendance, barres,
  matrice des risques).
- Sélection de la source : `DATA_ACCESS_MODE` (`environment.dataMode`). En `api`,
  aucun repli vers la démonstration ; réponse tardive annulée au changement de projet.

## Brancher le backend
- `proxy.conf.json` relaie `/api` vers `http://localhost:8080` pour `npm start`.
- Passer `dataMode: 'api'` dans `src/environments/environment.development.ts`.
- **Bloquant** : intercepteur `Authorization: Bearer` (JWT de `/api/v1/auth/login`)
  et stockage de session à arrêter dans la tranche authentification. Sans lui, les
  appels M6 répondent 401. Le tenant est porté par le JWT : aucun en-tête tenant.
- Permissions backend requises : `dashboard:project:read` (obligatoire),
  `dashboard:trend:read` (séries), `dashboard:overview:read` (répartition).

## Écarts connus entre sources
- Démonstration : la tendance est la courbe de consommation budgétaire (prévu étalé
  selon le planning des activités, cumul des dépenses validées). API : cumul des
  activités terminées et des interventions validées (le backend n'expose pas encore
  de série financière).
- Répartition : par composante (démonstration) ; par zone, budget seul (API).
- Risques et bénéficiaires : affichés uniquement en mode API (dépôts de démonstration
  limités à leurs routes).
- Avancement physique : moyenne déclarée (démonstration) ; `executionRate` validé (API).
