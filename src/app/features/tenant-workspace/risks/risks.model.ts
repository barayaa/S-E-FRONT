export const RISK_CATEGORIES = {
  operational: 'Opérationnel',
  financial: 'Financier',
  security: 'Sécurité',
  legal: 'Juridique',
  environmental: 'Environnemental et social',
  reputation: 'Réputation',
  other: 'Autre',
} as const;
export type RiskCategory = keyof typeof RISK_CATEGORIES;
export const RISK_STATUSES = {
  identified: 'Identifié',
  treating: 'En traitement',
  controlled: 'Maîtrisé',
  closed: 'Clos',
} as const;
export type RiskStatus = keyof typeof RISK_STATUSES;
export const INCIDENT_SEVERITIES = {
  low: 'Mineure',
  medium: 'Modérée',
  high: 'Grave',
  critical: 'Critique',
} as const;
export type IncidentSeverity = keyof typeof INCIDENT_SEVERITIES;
export const INCIDENT_STATUSES = {
  open: 'Ouvert',
  treating: 'En traitement',
  closed: 'Clos',
} as const;
export type IncidentStatus = keyof typeof INCIDENT_STATUSES;
export type CriticalityLevel = 'low' | 'moderate' | 'high' | 'critical';
export const CRITICALITY_LEVELS: Record<CriticalityLevel, string> = {
  low: 'Faible',
  moderate: 'Modérée',
  high: 'Élevée',
  critical: 'Critique',
};
export function criticality(probability: number, impact: number): number {
  return probability * impact;
}
export function criticalityLevel(score: number): CriticalityLevel {
  return score <= 4 ? 'low' : score <= 9 ? 'moderate' : score <= 14 ? 'high' : 'critical';
}
export interface RiskInput {
  readonly title: string;
  readonly category: RiskCategory;
  readonly probability: number;
  readonly impact: number;
  readonly responsibleId: string;
  readonly mitigation: string;
  readonly status: RiskStatus;
}
export interface RiskEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}
export interface Risk extends RiskInput {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly criticality: number;
  readonly revision: number;
  readonly history: readonly RiskEvent[];
}
export interface IncidentInput {
  readonly date: string;
  readonly severity: IncidentSeverity;
  readonly description: string;
  readonly correctiveActions: string;
  readonly escalated: boolean;
  readonly escalationNote: string;
  readonly status: IncidentStatus;
  readonly riskId: string;
}
export interface Incident extends IncidentInput {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly revision: number;
  readonly history: readonly RiskEvent[];
}
export interface RiskData {
  readonly risks: readonly Risk[];
  readonly incidents: readonly Incident[];
}
export function validRiskDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
