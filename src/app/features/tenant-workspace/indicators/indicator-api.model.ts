/**
 * Indicateurs tels que les gère le backend (`com.ong.se.indicator`).
 *
 * - Une mesure (« réalisation ») est enregistrée soumise, puis validée ou rejetée ;
 *   seules les mesures validées entrent dans le calcul de performance.
 * - Les cibles sont posées par période et ne doivent pas se chevaucher.
 * - Le taux d'atteinte est calculé par le serveur selon la méthode de l'indicateur.
 */

// ---------------------------------------------------------------------------
// Listes de valeurs
// ---------------------------------------------------------------------------

// Codes canoniques imposés par le serveur depuis B22 (V74 a converti les anciennes valeurs).

export type IndicatorType = 'QUANTITATIVE' | 'PERCENTAGE' | 'RATIO' | 'QUALITATIVE';

export const INDICATOR_TYPES: Readonly<Record<IndicatorType, string>> = {
  QUANTITATIVE: 'Quantitatif',
  PERCENTAGE: 'Pourcentage',
  RATIO: 'Ratio',
  QUALITATIVE: 'Qualitatif',
};

export const INDICATOR_LEVELS: Readonly<Record<string, string>> = {
  IMPACT: 'Impact',
  OUTCOME: 'Effet',
  OUTPUT: 'Produit',
  ACTIVITY: 'Activité',
};

export const FREQUENCIES: Readonly<Record<string, string>> = {
  WEEKLY: 'Hebdomadaire',
  MONTHLY: 'Mensuelle',
  QUARTERLY: 'Trimestrielle',
  SEMIANNUAL: 'Semestrielle',
  ANNUAL: 'Annuelle',
  AD_HOC: 'Ponctuelle',
};

/** Nature de la mesure attendue ; un type inconnu est traité comme quantitatif, comme au serveur. */
export function indicatorType(type: string | null): IndicatorType {
  return type && type in INDICATOR_TYPES ? (type as IndicatorType) : 'QUANTITATIVE';
}

/** Méthodes de calcul acceptées par le serveur (IndicatorService.CALCULATION_METHODS). */
export const CALCULATION_METHODS: Readonly<Record<string, string>> = {
  SUM_VALIDATED: 'Somme des mesures validées',
  AVERAGE_VALIDATED: 'Moyenne des mesures validées',
  LAST_VALIDATED: 'Dernière mesure validée',
  COUNT_VALIDATED: 'Nombre de mesures validées',
  MIN_VALIDATED: 'Plus petite mesure validée',
  MAX_VALIDATED: 'Plus grande mesure validée',
};

export const PERIOD_TYPES: Readonly<Record<string, string>> = {
  PROJECT: 'Fin de projet',
  ANNUAL: 'Année',
  SEMESTER: 'Semestre',
  QUARTER: 'Trimestre',
  MONTH: 'Mois',
};

export type IndicatorStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export const INDICATOR_STATUSES: Record<IndicatorStatus, string> = {
  ACTIVE: 'Actif',
  INACTIVE: 'Suspendu',
  ARCHIVED: 'Archivé',
};

export type RealisationStatus = 'DRAFT' | 'SUBMITTED' | 'VALIDATED' | 'REJECTED';
export const REALISATION_STATUSES: Record<RealisationStatus, string> = {
  DRAFT: 'Brouillon',
  SUBMITTED: 'À valider',
  VALIDATED: 'Validée',
  REJECTED: 'Rejetée',
};

// ---------------------------------------------------------------------------
// Contrat
// ---------------------------------------------------------------------------

export interface IndicatorSummary {
  readonly id: string;
  readonly projectId: string;
  readonly code: string;
  readonly title: string;
  readonly type: string | null;
  readonly level: string | null;
  readonly unit: string | null;
  readonly frequency: string | null;
  readonly status: IndicatorStatus;
  readonly managerId: string | null;
  readonly active: boolean;
}

export interface IndicatorDetail extends IndicatorSummary {
  readonly definition: string | null;
  readonly baseline: number | null;
  readonly baselineDate: string | null;
  readonly direction: 'INCREASE' | 'DECREASE';
  readonly calculationMethod: string;
  readonly source: string | null;
  readonly meansOfVerification: string | null;
  readonly managerName: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly version: number;
  /** D'où vient la valeur : saisie, registre des bénéficiaires ou avancement d'une activité. */
  readonly dataSource: DataSource;
  readonly sourceActivityId: string | null;
  readonly sourceActivityName: string | null;
  readonly sourceInterventionType: string | null;
  /** Calculé par le système : aucune mesure à saisir. */
  readonly automatic: boolean;
}

export type DataSource = 'MANUAL' | 'BENEFICIARIES' | 'ACTIVITY_PROGRESS';

export const DATA_SOURCES: Readonly<Record<DataSource, string>> = {
  MANUAL: 'Saisie de mesures (enquête, observation)',
  BENEFICIARIES: 'Calcul automatique : bénéficiaires servis (registre)',
  ACTIVITY_PROGRESS: 'Calcul automatique : avancement validé d’une activité',
};

export interface IndicatorInput {
  readonly code: string;
  readonly title: string;
  readonly definition: string;
  readonly type: string;
  readonly level: string;
  readonly unit: string;
  readonly baseline: number | null;
  readonly baselineDate: string;
  readonly frequency: string;
  readonly direction: 'INCREASE' | 'DECREASE';
  readonly calculationMethod: string;
  readonly source: string;
  readonly meansOfVerification: string;
  readonly managerId: string;
  readonly status: IndicatorStatus;
  readonly dataSource: DataSource;
  readonly sourceActivityId: string;
  readonly sourceInterventionType: string;
}

export interface Target {
  readonly id: string;
  readonly indicatorId: string;
  readonly periodType: string;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly targetValue: number;
  readonly disaggregationId: string | null;
  readonly disaggregationValue: string | null;
  readonly active: boolean;
}

export interface TargetInput {
  readonly periodType: string;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly targetValue: number;
}

export interface Realisation {
  readonly id: string;
  readonly indicatorId: string;
  /** Absente pour une mesure qualitative ; calculée par le serveur pour un ratio saisi en fraction. */
  readonly value: number | null;
  readonly numerator: number | null;
  readonly denominator: number | null;
  readonly textValue: string | null;
  readonly periodStart: string | null;
  readonly periodEnd: string | null;
  readonly status: RealisationStatus;
  readonly source: string | null;
  readonly justification: string | null;
  readonly zoneLabel: string | null;
  readonly disaggregationId: string | null;
  readonly disaggregationValue: string | null;
  readonly submittedBy: string | null;
  readonly validatedBy: string | null;
  readonly rejectionReason: string | null;
  readonly submittedAt: string | null;
  readonly validatedAt: string | null;
  readonly createdAt: string;
}

/**
 * Selon le type : `value` (quantitatif), `textValue` (qualitatif), ou pour un ratio et un
 * pourcentage soit `value`, soit `numerator` et `denominator` (le serveur calcule la valeur).
 */
export interface RealisationInput {
  readonly value: number | null;
  readonly numerator: number | null;
  readonly denominator: number | null;
  readonly textValue: string;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly source: string;
  readonly justification: string;
  readonly zoneLabel: string;
  readonly disaggregationId: string;
  readonly disaggregationValue: string;
}

export interface Disaggregation {
  readonly id: string;
  readonly indicatorId: string;
  readonly dimension: string;
  /** Valeurs possibles, transmises en JSON (`["Femmes","Hommes"]`). */
  readonly valuesJson: string | null;
}

export interface Performance {
  readonly indicatorId: string;
  readonly validatedRealisation: number | null;
  readonly target: number | null;
  readonly achievementRate: number | null;
  readonly gap: number | null;
  readonly status: string;
  readonly baseline: number | null;
  readonly direction: string;
  readonly unit: string | null;
  readonly targetPeriodStart: string | null;
  readonly targetPeriodEnd: string | null;
  readonly validatedCount: number;
  readonly favourable: boolean | null;
}

export interface IndicatorEvent {
  readonly id: string;
  readonly action: string;
  readonly actorName: string | null;
  readonly details: string | null;
  readonly occurredAt: string;
}

export const HISTORY_LABELS: Readonly<Record<string, string>> = {
  INDICATOR_CREATED: 'Indicateur créé',
  INDICATOR_UPDATED: 'Fiche modifiée',
  INDICATOR_TARGET_CREATED: 'Cible ajoutée',
  INDICATOR_TARGET_UPDATED: 'Cible modifiée',
  INDICATOR_TARGET_DEACTIVATED: 'Cible désactivée',
  INDICATOR_DISAGGREGATION_ADDED: 'Désagrégation ajoutée',
  INDICATOR_DISAGGREGATION_UPDATED: 'Désagrégation modifiée',
  INDICATOR_DISAGGREGATION_DELETED: 'Désagrégation supprimée',
  INDICATOR_REALISATION_SUBMITTED: 'Mesure saisie',
  INDICATOR_REALISATION_CORRECTED: 'Mesure corrigée',
  INDICATOR_REALISATION_VALIDATED: 'Mesure validée',
  INDICATOR_REALISATION_REJECTED: 'Mesure rejetée',
  INDICATOR_RECALCULATED: 'Performance recalculée',
};

/** Lecture des valeurs d'une désagrégation (JSON ou liste séparée par des virgules). */
export function disaggregationValues(item: Disaggregation): string[] {
  if (!item.valuesJson) return [];
  try {
    const parsed: unknown = JSON.parse(item.valuesJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return item.valuesJson
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
  }
}

export function label(dictionary: Readonly<Record<string, string>>, code: string | null): string {
  if (!code) return '—';
  return dictionary[code] ?? code;
}
