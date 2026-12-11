/**
 * Cadre logique tel que le gère le backend (`com.ong.se.logframe`).
 *
 * Règles du serveur :
 * - un seul Impact par version, sans parent ;
 * - un Effet a pour parent l'Impact, un Produit a pour parent un Effet ;
 * - les activités du projet (M1) se rattachent aux Produits par des liens ;
 * - seule une version brouillon se modifie ; workflow : brouillon → soumis → validé → publié ;
 * - celui qui soumet ne peut pas valider sa propre soumission.
 */

export type LogframeLevel = 'IMPACT' | 'EFFET' | 'PRODUIT';
export type LogframeStatus = 'DRAFT' | 'SUBMITTED' | 'VALIDATED' | 'PUBLISHED';

export const LEVELS: Record<
  LogframeLevel,
  {
    label: string;
    plural: string;
    parent: LogframeLevel | null;
    child: LogframeLevel | null;
    prompt: string;
  }
> = {
  IMPACT: {
    label: 'Impact',
    plural: 'Impact',
    parent: null,
    child: 'EFFET',
    prompt: 'Quel changement durable le projet vise-t-il ?',
  },
  EFFET: {
    label: 'Effet',
    plural: 'Effets',
    parent: 'IMPACT',
    child: 'PRODUIT',
    prompt: 'Quel changement de situation ou de pratique est attendu ?',
  },
  PRODUIT: {
    label: 'Produit',
    plural: 'Produits',
    parent: 'EFFET',
    child: null,
    prompt: 'Quel bien ou service le projet livrera-t-il ?',
  },
};

export const STATUS_LABELS: Record<LogframeStatus, string> = {
  DRAFT: 'Brouillon',
  SUBMITTED: 'Soumis pour validation',
  VALIDATED: 'Validé',
  PUBLISHED: 'Publié',
};

// ---------------------------------------------------------------------------
// Contrat backend
// ---------------------------------------------------------------------------

export interface LogframeSummary {
  readonly id: string;
  readonly projectId: string;
  readonly versionNumber: number;
  readonly status: LogframeStatus;
  readonly title: string | null;
  readonly createdAt: string;
  readonly submittedAt: string | null;
  readonly validatedAt: string | null;
  readonly publishedAt: string | null;
}

export interface Assumption {
  readonly id: string;
  readonly resultId: string;
  readonly description: string;
  readonly assumptionType: 'HYPOTHESIS' | 'EXTERNAL_CONDITION';
  readonly likelihood: string | null;
  readonly impactLevel: string | null;
  readonly monitoringPlan: string | null;
}

export interface LogframeResult {
  readonly id: string;
  readonly logframeId: string;
  readonly parentResultId: string | null;
  readonly level: LogframeLevel;
  readonly code: string | null;
  readonly title: string;
  readonly description: string | null;
  readonly sortOrder: number;
  readonly verificationSources: string | null;
  readonly activityIds: readonly string[];
  readonly indicatorIds: readonly string[];
  readonly riskIds: readonly string[];
  readonly objectiveIds: readonly string[];
  readonly assumptions: readonly Assumption[];
}

/** Récit de la théorie du changement, porté par la version du cadre. */
export interface LogframeNarrative {
  readonly title: string;
  readonly description: string;
  readonly problemStatement: string;
  readonly causes: string;
  readonly expectedChanges: string;
  readonly resultChain: string;
  readonly externalConditions: string;
}

export interface Logframe {
  readonly id: string;
  readonly projectId: string;
  readonly versionNumber: number;
  readonly status: LogframeStatus;
  readonly title: string | null;
  readonly description: string | null;
  readonly problemStatement: string | null;
  readonly causes: string | null;
  readonly expectedChanges: string | null;
  readonly resultChain: string | null;
  readonly externalConditions: string | null;
  readonly submittedBy: string | null;
  readonly sourceLogframeId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly results: readonly LogframeResult[];
}

export interface LogframeEvent {
  readonly id: string;
  readonly resultId: string | null;
  readonly action: string;
  readonly statusFrom: string | null;
  readonly statusTo: string | null;
  readonly actorId: string | null;
  readonly comment: string | null;
  readonly occurredAt: string;
}

export interface ResultInput {
  readonly level: LogframeLevel;
  readonly parentResultId: string;
  readonly code: string;
  readonly title: string;
  readonly description: string;
  readonly verificationSources: string;
}

export interface AssumptionInput {
  readonly description: string;
  readonly assumptionType: 'HYPOTHESIS' | 'EXTERNAL_CONDITION';
}

/** Objectifs du projet (M1), affichés dans l'onglet « Objectifs ». */
export interface ProjectObjective {
  readonly id: string;
  readonly type: 'GENERAL' | 'SPECIFIC';
  readonly text: string;
  readonly sortOrder: number;
}

// ---------------------------------------------------------------------------
// Lecture de l'arbre
// ---------------------------------------------------------------------------

export interface ResultBranch {
  readonly result: LogframeResult;
  readonly children: readonly ResultBranch[];
}

/** Arbre Impact → Effets → Produits, trié selon l'ordre du serveur. */
export function buildTree(results: readonly LogframeResult[]): ResultBranch[] {
  const byParent = (parentId: string | null): ResultBranch[] =>
    results
      .filter((item) => item.parentResultId === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((result) => ({ result, children: byParent(result.id) }));

  return byParent(null);
}

export const HISTORY_LABELS: Readonly<Record<string, string>> = {
  LOGFRAME_CREATED: 'Version créée',
  LOGFRAME_UPDATED: 'Théorie du changement modifiée',
  LOGFRAME_SUBMITTED: 'Soumis pour validation',
  LOGFRAME_VALIDATED: 'Validé',
  LOGFRAME_PUBLISHED: 'Publié',
  LOGFRAME_VERSION_CREATED: 'Nouvelle version ouverte',
  LOGFRAME_RESULT_ADDED: 'Résultat ajouté',
  LOGFRAME_RESULT_UPDATED: 'Résultat modifié',
  LOGFRAME_RESULT_DELETED: 'Résultat supprimé',
  LOGFRAME_ASSUMPTION_ADDED: 'Hypothèse ajoutée',
  LOGFRAME_ASSUMPTION_UPDATED: 'Hypothèse modifiée',
  LOGFRAME_ASSUMPTION_DELETED: 'Hypothèse supprimée',
  LOGFRAME_RESULT_ACTIVITIES_LINKED: 'Activités rattachées',
  LOGFRAME_RESULT_ACTIVITY_UNLINKED: 'Activité détachée',
  LOGFRAME_RESULT_INDICATORS_LINKED: 'Indicateurs rattachés',
  LOGFRAME_RESULT_INDICATOR_UNLINKED: 'Indicateur détaché',
  LOGFRAME_RESULT_RISKS_LINKED: 'Risques rattachés',
  LOGFRAME_RESULT_RISK_UNLINKED: 'Risque détaché',
  LOGFRAME_RESULT_OBJECTIVES_LINKED: 'Objectifs rattachés',
  LOGFRAME_RESULT_OBJECTIVE_UNLINKED: 'Objectif détaché',
};

/** Point de la liste de contrôle avant soumission. */
export interface SubmissionCheck {
  readonly label: string;
  readonly ok: boolean;
}

/**
 * Reprend les règles de soumission du serveur, pour les montrer avant le clic : un impact,
 * des effets reliés à l'impact, chaque effet avec un produit, chaque produit avec un
 * indicateur et des sources de vérification, et au moins une hypothèse.
 */
export function submissionChecks(results: readonly LogframeResult[]): SubmissionCheck[] {
  const impacts = results.filter((item) => item.level === 'IMPACT');
  const effects = results.filter((item) => item.level === 'EFFET');
  const products = results.filter((item) => item.level === 'PRODUIT');
  const impactId = impacts[0]?.id;
  const name = (item: LogframeResult) => `« ${item.code || item.title} »`;

  const checks: SubmissionCheck[] = [
    { label: 'Un impact (et un seul)', ok: impacts.length === 1 },
    {
      label: 'Au moins un effet, relié à l’impact',
      ok: effects.length > 0 && effects.every((item) => item.parentResultId === impactId),
    },
    {
      label: 'Chaque effet a au moins un produit',
      ok:
        effects.length > 0 &&
        effects.every((effect) => products.some((item) => item.parentResultId === effect.id)),
    },
  ];

  for (const product of products) {
    checks.push({
      label: `Produit ${name(product)} : au moins un indicateur`,
      ok: product.indicatorIds.length > 0,
    });
    checks.push({
      label: `Produit ${name(product)} : sources de vérification`,
      ok: !!product.verificationSources?.trim(),
    });
  }

  checks.push({
    label: 'Au moins une hypothèse ou condition externe',
    ok: results.some((item) => item.assumptions.length > 0),
  });
  return checks;
}
