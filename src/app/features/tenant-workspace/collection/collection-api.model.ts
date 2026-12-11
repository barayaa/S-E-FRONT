/** Formulaires de collecte, questions et soumissions (module M04). */

export type FormStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED' | 'EXPIRED';
export type QuestionType =
  | 'TEXT'
  | 'NUMBER'
  | 'DATE'
  | 'BOOLEAN'
  | 'CHOICE'
  | 'MULTI_CHOICE'
  | 'GPS'
  | 'PHOTO'
  | 'FILE';
export type SubmissionStatus =
  | 'DRAFT'
  | 'SOUMISE'
  | 'VALIDEE_SUPERVISEUR'
  | 'VALIDEE'
  | 'REJETEE'
  | 'A_CORRIGER';

export const FORM_STATUSES: Record<FormStatus, string> = {
  DRAFT: 'En conception',
  ACTIVE: 'En collecte',
  ARCHIVED: 'Archivé',
  EXPIRED: 'Expiré',
};

export const QUESTION_TYPES: Record<QuestionType, { label: string; hint: string; icon: string }> = {
  TEXT: { label: 'Texte', hint: 'Réponse libre', icon: 'Aa' },
  NUMBER: { label: 'Nombre', hint: 'Quantité, âge, montant…', icon: '123' },
  DATE: { label: 'Date', hint: 'Jour précis', icon: '📅' },
  BOOLEAN: { label: 'Oui / Non', hint: 'Deux réponses possibles', icon: '✓✗' },
  CHOICE: { label: 'Choix unique', hint: 'Une option parmi une liste', icon: '◉' },
  MULTI_CHOICE: { label: 'Choix multiple', hint: 'Plusieurs options possibles', icon: '☑' },
  GPS: { label: 'Position GPS', hint: 'Coordonnées du lieu', icon: '⌖' },
  PHOTO: { label: 'Photo', hint: 'Prise de vue jointe', icon: '📷' },
  FILE: { label: 'Fichier', hint: 'Document joint', icon: '📎' },
};

export const QUESTION_TYPE_CODES = Object.keys(QUESTION_TYPES) as QuestionType[];

export const SUBMISSION_STATUSES: Record<SubmissionStatus, string> = {
  DRAFT: 'Brouillon',
  SOUMISE: 'À vérifier',
  VALIDEE_SUPERVISEUR: 'Vérifiée',
  VALIDEE: 'Validée',
  REJETEE: 'Rejetée',
  A_CORRIGER: 'À corriger',
};

/** Circuit de validation affiché sur chaque collecte. */
export const SUBMISSION_STEPS: readonly { status: SubmissionStatus; label: string }[] = [
  { status: 'DRAFT', label: 'Saisie' },
  { status: 'SOUMISE', label: 'Soumise' },
  { status: 'VALIDEE_SUPERVISEUR', label: 'Vérifiée' },
  { status: 'VALIDEE', label: 'Validée' },
];

/** Décisions du circuit de validation, telles que les renvoie l'historique. */
export const DECISION_LABELS: Record<string, string> = {
  SUBMIT: 'Soumise',
  VALIDATE_SUPERVISOR: 'Vérifiée par le superviseur',
  VALIDATE_FINAL: 'Validée',
  REJECT: 'Rejetée',
  REQUEST_CORRECTION: 'Renvoyée pour correction',
};

export interface FormItem {
  readonly id: string;
  readonly projectId: string;
  readonly code: string;
  readonly title: string;
  readonly status: FormStatus;
  readonly publishedVersionNumber: number | null;
}

export interface CollectionForm extends FormItem {
  readonly description: string | null;
  readonly publishedVersionId: string | null;
  readonly expiresAt: string | null;
  readonly lifecycleReason: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Questions du brouillon, lues dans `draftSchemaJson`. */
  readonly questions: readonly Question[];
}

export interface FormVersion {
  readonly id: string;
  readonly formId: string;
  readonly versionNumber: number;
  readonly publishedAt: string;
  readonly questions: readonly Question[];
}

export interface Condition {
  readonly questionId: string;
  readonly equals: string;
}

export interface Question {
  readonly questionId: string;
  readonly type: QuestionType;
  readonly label: string;
  readonly required: boolean;
  readonly options: readonly string[];
  readonly order: number;
  readonly section: string | null;
  readonly helpText: string | null;
  /** Question affichée seulement si une réponse précédente vaut une valeur donnée. */
  readonly showIf: Condition | null;
}

export interface QuestionInput {
  readonly questionId: string;
  readonly type: QuestionType;
  readonly label: string;
  readonly required: boolean;
  readonly options: readonly string[];
  readonly section: string;
  readonly helpText: string;
  readonly showIf: Condition | null;
  readonly order?: number;
}

export interface FileAnswer {
  readonly attachmentId: string;
  readonly filename: string;
}

export interface GpsAnswer {
  readonly latitude: number;
  readonly longitude: number;
}

export type AnswerValue = string | number | boolean | readonly string[] | FileAnswer | GpsAnswer;
export type Answers = Readonly<Record<string, AnswerValue | null>>;

export interface SubmissionItem {
  readonly id: string;
  readonly projectId: string;
  readonly formId: string;
  readonly formVersionId: string;
  readonly assignedTo: string | null;
  readonly status: SubmissionStatus;
  readonly createdAt: string;
  readonly submittedAt: string | null;
}

export interface Submission extends SubmissionItem {
  readonly clientUuid: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly submittedBy: string | null;
  readonly createdBy: string | null;
  readonly zoneId: string | null;
  readonly collectionDate: string | null;
  readonly respondentType: string | null;
  readonly respondentRef: string | null;
  readonly beneficiaryId: string | null;
  readonly answers: Answers;
  readonly latestVersionNumber: number;
  readonly updatedAt: string;
}

export interface SubmissionEvent {
  readonly type: string;
  readonly action: string;
  readonly reason: string | null;
  readonly actorId: string | null;
  readonly at: string;
  readonly versionNumber: number | null;
}

export interface SubmissionMeta {
  readonly collectionDate: string;
  readonly respondentRef: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
}

// Import ------------------------------------------------------------------------------------

export interface ImportJob {
  readonly id: string;
  readonly filename: string;
  readonly status: 'COMPLETED' | 'FAILED' | string;
  readonly totalRows: number;
  readonly importedRows: number;
  readonly duplicateRows: number;
  readonly errorRows: number;
  readonly errors: readonly { row: number; message: string }[];
  /** Le même fichier a déjà été importé : le serveur renvoie le rapport d'origine. */
  readonly duplicateFile: boolean;
}

/** Version publiée d'un formulaire, figée : c'est sur elle que portent saisies et imports. */
export interface PublishedForm {
  readonly formId: string;
  readonly projectId: string;
  readonly code: string;
  readonly title: string;
  readonly versionId: string;
  readonly versionNumber: number;
  readonly expiresAt: string | null;
  readonly questions: readonly Question[];
}

// Aides ------------------------------------------------------------------------------------

/** Identifiant technique d'une question, tiré de son libellé (« Âge du chef » → age_du_chef). */
export function slugOf(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

/** Une question est visible si elle n'a pas de condition, ou si la condition est remplie. */
export function isVisible(question: Question, answers: Answers): boolean {
  if (!question.showIf) return true;
  const actual = answers[question.showIf.questionId];
  if (actual === null || actual === undefined) return false;
  return String(actual) === question.showIf.equals;
}

export function isEmptyAnswer(value: AnswerValue | null | undefined): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return !value.trim();
  if (Array.isArray(value)) return !value.length;
  return false;
}

/** Questions obligatoires visibles et sans réponse : bloquent la soumission. */
export function missingAnswers(questions: readonly Question[], answers: Answers): Question[] {
  return questions.filter(
    (question) =>
      question.required &&
      isVisible(question, answers) &&
      isEmptyAnswer(answers[question.questionId]),
  );
}

export function isFileAnswer(value: unknown): value is FileAnswer {
  return typeof value === 'object' && value !== null && 'attachmentId' in value;
}

export function isGpsAnswer(value: unknown): value is GpsAnswer {
  return typeof value === 'object' && value !== null && 'latitude' in value;
}

/** Lecture d'une réponse pour l'affichage. */
export function formatAnswer(question: Question, value: AnswerValue | null | undefined): string {
  if (isEmptyAnswer(value)) return '—';
  if (question.type === 'BOOLEAN') return value ? 'Oui' : 'Non';
  if (Array.isArray(value)) return value.join(', ');
  if (isFileAnswer(value)) return value.filename;
  if (isGpsAnswer(value)) return `${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)}`;
  if (question.type === 'DATE' && typeof value === 'string') {
    return value.split('-').reverse().join('/');
  }
  return String(value);
}

/** Questions groupées par section, dans l'ordre. */
export function sectionsOf(questions: readonly Question[]) {
  const groups: { name: string; questions: Question[] }[] = [];
  for (const question of questions) {
    const name = question.section ?? '';
    const last = groups[groups.length - 1];
    if (last && last.name === name) last.questions.push(question);
    else groups.push({ name, questions: [question] });
  }
  return groups;
}

// Connecteurs KoboToolbox / ODK Central (B43) ------------------------------------------------

export type ConnectorProvider = 'KOBO' | 'ODK_CENTRAL';

export const CONNECTOR_PROVIDERS: Readonly<Record<ConnectorProvider, string>> = {
  KOBO: 'KoboToolbox',
  ODK_CENTRAL: 'ODK Central',
};

export type ConnectorSyncStatus = 'SUCCESS' | 'PARTIAL' | 'FAILED';

/** Connecteur tel que renvoyé par le serveur : le secret n'est jamais relu (`hasSecret`). */
export interface Connector {
  readonly id: string;
  readonly projectId: string;
  readonly formId: string;
  readonly name: string;
  readonly provider: ConnectorProvider;
  readonly serverUrl: string;
  readonly sourceRef: string;
  readonly username: string | null;
  readonly hasSecret: boolean;
  /** questionId -> chemin source, plus meta:date, meta:respondent, meta:latitude, meta:longitude. */
  readonly fieldMapping: Readonly<Record<string, string>>;
  readonly active: boolean;
  readonly autoSync: boolean;
  readonly lastSyncAt: string | null;
  readonly lastStatus: ConnectorSyncStatus | null;
  readonly lastMessage: string | null;
  readonly lastImported: number;
  readonly lastDuplicates: number;
  readonly lastErrors: number;
  readonly version: number;
}

export interface ConnectorInput {
  readonly formId?: string;
  readonly name?: string;
  readonly provider?: ConnectorProvider;
  readonly serverUrl?: string;
  readonly sourceRef?: string;
  readonly username?: string;
  /** Absent ou vide en modification : secret conservé. */
  readonly secret?: string;
  readonly fieldMapping?: Readonly<Record<string, string>>;
  readonly active?: boolean;
  readonly autoSync?: boolean;
  readonly resetCursor?: boolean;
}

export interface SourceField {
  readonly path: string;
  readonly label: string;
  readonly type: string;
}

export interface ConnectorSyncResult {
  readonly status: ConnectorSyncStatus;
  readonly fetched: number;
  readonly imported: number;
  readonly duplicates: number;
  readonly errorCount: number;
  readonly errors: readonly string[];
  readonly more: boolean;
}
