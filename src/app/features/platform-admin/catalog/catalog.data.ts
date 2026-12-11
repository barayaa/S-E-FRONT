import type { CatalogModule, ModuleInformation } from './catalog-module.model';

type Definition = Pick<
  ModuleInformation,
  'code' | 'name' | 'category' | 'icon' | 'description' | 'objectives' | 'features'
>;
/** Référentiel initial unique. Capacités prévues au dossier, aucune implémentation livrée. */
const DEFINITIONS: readonly Definition[] = [
  {
    code: 'M01',
    name: 'Projets et programmes',
    category: 'base',
    icon: 'folder',
    description:
      'Structure les projets, programmes, composantes et zones d’intervention dans un référentiel partagé.',
    objectives: 'Donner un cadre commun aux équipes, aux budgets et aux résultats suivis.',
    features: [
      'Gestion des projets, programmes et composantes',
      'Zones d’intervention et équipes projet',
      'Budgets de référence et périodes de mise en œuvre',
    ],
  },
  {
    code: 'M02',
    name: 'Cadre logique et théorie du changement',
    category: 'base',
    icon: 'network',
    description:
      'Organise les résultats, les hypothèses et les liens de causalité du cadre d’intervention.',
    objectives:
      'Relier les actions aux changements attendus et conserver les versions approuvées du cadre logique.',
    features: [
      'Chaînes de résultats et hypothèses',
      'Théorie du changement',
      'Révisions justifiées et versions approuvées',
    ],
  },
  {
    code: 'M03',
    name: 'Gestion des indicateurs',
    category: 'base',
    icon: 'target',
    description:
      'Décrit les indicateurs et suit leurs valeurs de référence, cibles, mesures et désagrégations.',
    objectives:
      'Mesurer les progrès à partir de données validées, en distinguant les données manquantes des valeurs nulles.',
    features: [
      'Définition des indicateurs et désagrégations',
      'Baseline et cibles versionnées',
      'Saisie ou import simple et validation des mesures',
      'Justificatifs et synthèses essentielles',
    ],
  },
  {
    code: 'M05',
    name: 'Suivi de l’exécution',
    category: 'base',
    icon: 'checklist',
    description:
      'Suit les activités, le calendrier, les livrables et l’avancement physique et budgétaire.',
    objectives:
      'Comparer l’exécution au planning initial et documenter les retards et corrections.',
    features: [
      'Planification des activités et livrables',
      'Avancement physique et suivi budgétaire',
      'Retards et actions correctives',
      'Dépôt de justificatifs sans dépendance à M10',
    ],
  },
  {
    code: 'M04',
    name: 'Collecte avancée des données',
    category: 'complementary',
    icon: 'clipboard',
    description:
      'Prépare les formulaires et missions de collecte, la synchronisation et les connecteurs de données.',
    objectives:
      'Alimenter les mesures avec des soumissions contrôlées, tout en préservant leur provenance.',
    features: [
      'Formulaires versionnés et publiés',
      'Missions et soumissions terrain',
      'Synchronisation distincte de la validation',
      'Correspondance des soumissions avec les mesures',
    ],
  },
  {
    code: 'M06',
    name: 'Analyse et tableaux de bord avancés',
    category: 'complementary',
    icon: 'chart',
    description:
      'Consolide les données validées pour les analyses, les rapports et la cartographie avancée.',
    objectives: 'Éclairer les décisions avec des restitutions transversales et traçables.',
    features: [
      'Tableaux de bord consolidés',
      'Rapports et exports avancés',
      'Cartographie et analyses croisées',
    ],
  },
  {
    code: 'M07',
    name: 'Évaluation des projets',
    category: 'complementary',
    icon: 'compass',
    description: 'Organise les études d’évaluation et le suivi des constats et recommandations.',
    objectives: 'Documenter les enseignements et suivre la mise en œuvre des recommandations.',
    features: [
      'Planification des évaluations',
      'Constats, méthodes et preuves',
      'Recommandations et suivi des réponses',
    ],
  },
  {
    code: 'M08',
    name: 'Gestion des bénéficiaires',
    category: 'complementary',
    icon: 'users',
    description:
      'Structure le registre des bénéficiaires et l’historique des interventions qui leur sont associées.',
    objectives:
      'Distinguer bénéficiaires uniques et participations répétées selon des règles à valider.',
    features: [
      'Registre des bénéficiaires et ménages',
      'Historique des interventions',
      'Statistiques et règles de dédoublonnage à préciser',
    ],
  },
  {
    code: 'M09',
    name: 'Gestion des risques et incidents',
    category: 'complementary',
    icon: 'alert',
    description:
      'Répertorie les risques et incidents, leur criticité et les mesures d’atténuation.',
    objectives: 'Anticiper les difficultés et suivre les actions de maîtrise des risques.',
    features: [
      'Registre des risques et incidents',
      'Analyse de criticité',
      'Plans d’atténuation et suivi des actions',
    ],
  },
  {
    code: 'M10',
    name: 'Gestion documentaire avancée',
    category: 'complementary',
    icon: 'files',
    description:
      'Organise la bibliothèque documentaire, les versions, la recherche et l’archivage.',
    objectives:
      'Capitaliser les documents sans rendre le dépôt des justificatifs du noyau dépendant de ce complément.',
    features: [
      'Bibliothèque et recherche documentaire',
      'Versions et droits d’accès',
      'Archivage et capitalisation',
    ],
  },
  {
    code: 'M11',
    name: 'Gestion financière et comptable',
    category: 'complementary',
    icon: 'ledger',
    description:
      'Tient la comptabilité du projet (SYCEBNL) : plan de comptes, écritures, grand livre et balance.',
    objectives:
      'Rendre compte de chaque dépense avec une comptabilité conforme, validée par le coordinateur.',
    features: [
      'Plan de comptes SYCEBNL et journaux',
      'Écritures en partie double, validées par un tiers',
      'Grand livre, balance et clôture des mois',
    ],
  },
];
export function createCatalogFixtures(): readonly CatalogModule[] {
  const idFor = (code: string): string => `MOD-${code.slice(1).padStart(3, '0')}`;
  return DEFINITIONS.map((definition): CatalogModule => {
    // Échanges proposés, jamais transformés implicitement en prérequis techniques.
    const exchanges =
      definition.code === 'M04'
        ? [
            {
              code: 'M03',
              direction: 'provides' as const,
              description:
                'Les soumissions validées peuvent alimenter les mesures des indicateurs.',
            },
          ]
        : definition.code === 'M06'
          ? [
              {
                code: 'M03',
                direction: 'consumes' as const,
                description: 'Exploiter les mesures validées pour les analyses.',
              },
              {
                code: 'M08',
                direction: 'consumes' as const,
                description:
                  'Enrichir les analyses lorsque le registre des bénéficiaires est activé.',
              },
            ]
          : definition.code === 'M07'
            ? [
                {
                  code: 'M02',
                  direction: 'consumes' as const,
                  description: 'Réutiliser le cadre de résultats lors des évaluations.',
                },
              ]
            : [];
    const id = idFor(definition.code);
    const createdAt = '2026-12-01T08:00:00.000Z';
    return {
      ...definition,
      id,
      version: '0.1.0',
      development: 'declared',
      availability: 'unavailable',
      publication: 'unpublished',
      demoCommercial: { available: true, publication: 'published' },
      dependencies: [],
      interactions: exchanges.map((item) => ({
        moduleId: idFor(item.code),
        direction: item.direction,
        description: item.description,
        validation: 'proposed',
      })),
      permissions: [],
      systemDefined: true,
      createdAt,
      updatedAt: createdAt,
      history: [
        {
          id: `${id}-declared`,
          date: createdAt,
          title: 'Déclaration initiale au catalogue',
          detail: 'Capacités prévues au dossier de conception. Référencement initial du module.',
        },
      ],
    };
  });
}
