// Dossier d'une composante, tel que renvoyé par
// GET /projects/{projectId}/components/{componentId}/dossier.
// Un bloc vaut null quand l'utilisateur n'a pas le droit du module concerné.

export interface DossierActivity {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly subcomponentCode: string;
  readonly status: string;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly actualStartDate: string | null;
  readonly actualEndDate: string | null;
  readonly responsible: string | null;
  readonly blockedReason: string | null;
  readonly interventions: number;
  readonly beneficiaries: number;
}

export interface DossierBeneficiaries {
  readonly unique: number;
  readonly women: number;
  readonly men: number;
  readonly direct: number;
  readonly indirect: number;
  readonly interventions: number;
  readonly vulnerability: readonly { readonly key: string; readonly value: number }[];
}

export interface DossierExpense {
  readonly id: string;
  readonly reference: string;
  readonly object: string;
  readonly activityCode: string;
  readonly supplier: string | null;
  readonly amount: number;
  readonly status: string;
  readonly paidAt: string | null;
}

export interface DossierIndicator {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly unit: string | null;
  readonly level: string | null;
  readonly baseline: number | null;
  readonly target: number | null;
  readonly realised: number | null;
  readonly rate: number | null;
}

export interface DossierRisk {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly criticality: string | null;
  readonly status: string;
  readonly activityCode: string;
}

export interface DossierMilestone {
  readonly id: string;
  readonly title: string;
  readonly plannedDate: string | null;
  readonly completedAt: string | null;
  readonly activityCode: string;
}

export interface DossierAction {
  readonly id: string;
  readonly action: string;
  readonly status: string;
  readonly dueDate: string | null;
  readonly progress: number | null;
  readonly activityCode: string;
}

export interface DossierMember {
  readonly name: string;
  readonly role: string;
  readonly activityCode: string;
}

export interface ComponentDossier {
  readonly component: {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly description: string | null;
    readonly axisCode: string | null;
    readonly axisName: string | null;
  };
  readonly activities: readonly DossierActivity[];
  readonly beneficiaries: DossierBeneficiaries | null;
  readonly expenses: readonly DossierExpense[] | null;
  readonly indicators: readonly DossierIndicator[] | null;
  readonly risks: readonly DossierRisk[] | null;
  readonly milestones: readonly DossierMilestone[];
  readonly correctiveActions: readonly DossierAction[] | null;
  readonly team: readonly DossierMember[];
}

/** Ligne de GET /projects/{p}/components/{c}/beneficiaries ; nom « *** » sans droit nominatif. */
export interface BeneficiaryLine {
  readonly id: string;
  readonly name: string;
  readonly gender: string | null;
  readonly age: number | null;
  readonly village: string | null;
  readonly vulnerability: string | null;
  readonly activityCodes: readonly string[];
  readonly interventions: number;
  readonly lastServedAt: string | null;
}
