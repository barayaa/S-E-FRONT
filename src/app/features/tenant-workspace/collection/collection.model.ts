export const FIELD_TYPES = {
  text: 'Texte',
  number: 'Nombre',
  choice: 'Choix',
  date: 'Date',
} as const;
export type FieldType = keyof typeof FIELD_TYPES;
export const FORM_STATUSES = { draft: 'Brouillon', published: 'Publié' } as const;
export type FormStatus = keyof typeof FORM_STATUSES;
export const SUBMISSION_STATES = {
  pending: 'À valider',
  validated: 'Validée',
  rejected: 'Rejetée',
} as const;
export type SubmissionState = keyof typeof SUBMISSION_STATES;
export interface FormField {
  readonly id: string;
  readonly label: string;
  readonly type: FieldType;
  readonly required: boolean;
  readonly options: readonly string[];
}
export interface FormSection {
  readonly id: string;
  readonly title: string;
  readonly fields: readonly FormField[];
}
export interface FormInput {
  readonly name: string;
  readonly description: string;
  readonly sections: readonly FormSection[];
}
export interface CollectionEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly action: string;
  readonly reason: string;
}
export interface CollectionForm extends FormInput {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly lineageId: string;
  readonly version: number;
  readonly status: FormStatus;
  readonly revision: number;
  readonly history: readonly CollectionEvent[];
}
export interface CampaignInput {
  readonly name: string;
  readonly formId: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly target: number;
  readonly agentIds: readonly string[];
}
export interface Campaign extends CampaignInput {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly revision: number;
}
export interface Submission {
  readonly id: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly campaignId: string;
  readonly formId: string;
  readonly agentId: string;
  readonly date: string;
  readonly answers: Readonly<Record<string, string>>;
  readonly synced: boolean;
  readonly state: SubmissionState;
  readonly decidedBy: string;
  readonly decidedOn: string;
  readonly comment: string;
  readonly revision: number;
}
export interface CollectionData {
  readonly forms: readonly CollectionForm[];
  readonly campaigns: readonly Campaign[];
  readonly submissions: readonly Submission[];
}
export function validCollectionDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
