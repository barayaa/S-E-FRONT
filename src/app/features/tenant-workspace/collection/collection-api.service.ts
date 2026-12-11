import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  Connector,
  ConnectorInput,
  ConnectorSyncResult,
  SourceField,
  Answers,
  ImportJob,
  PublishedForm,
  CollectionForm,
  FileAnswer,
  FormItem,
  FormVersion,
  Question,
  QuestionInput,
  QuestionType,
  Submission,
  SubmissionEvent,
  SubmissionItem,
  SubmissionMeta,
  SubmissionStatus,
} from './collection-api.model';

interface RawForm extends Omit<CollectionForm, 'questions'> {
  readonly draftSchemaJson: string | null;
}

interface RawVersion extends Omit<FormVersion, 'questions'> {
  readonly schemaJson: string | null;
}

interface RawPackage {
  readonly form: RawForm;
  readonly publishedVersion: RawVersion | null;
  readonly schemaJson: string | null;
}

interface RawSubmission extends Omit<Submission, 'answers'> {
  readonly latestPayloadJson: string | null;
}

/** Formulaires et collectes du module M04. */
@Injectable({ providedIn: 'root' })
export class CollectionApiService {
  private readonly api = inject(ApiClient);

  // Formulaires -----------------------------------------------------------------------------

  forms(projectId: string): Observable<FormItem[]> {
    return this.api.all<FormItem>('/forms', { projectId });
  }

  form(id: string): Observable<CollectionForm> {
    return this.api.get<RawForm>(`/forms/${id}`).pipe(map(toForm));
  }

  createForm(projectId: string, code: string, title: string, description: string) {
    const body = {
      projectId,
      code: code.trim(),
      title: title.trim(),
      description: description.trim() || null,
    };
    return this.api.post<RawForm>('/forms', body).pipe(map(toForm));
  }

  updateForm(id: string, title: string, description: string): Observable<CollectionForm> {
    const body = { title: title.trim(), description: description.trim() };
    return this.api.patch<RawForm>(`/forms/${id}`, body).pipe(map(toForm));
  }

  addQuestion(formId: string, input: QuestionInput): Observable<CollectionForm> {
    return this.api
      .post<RawForm>(`/forms/${formId}/questions`, toQuestionBody(input))
      .pipe(map(toForm));
  }

  updateQuestion(formId: string, questionId: string, input: QuestionInput) {
    const path = `/forms/${formId}/questions/${encodeURIComponent(questionId)}`;
    return this.api.patch<RawForm>(path, toQuestionBody(input)).pipe(map(toForm));
  }

  deleteQuestion(formId: string, questionId: string): Observable<CollectionForm> {
    const path = `/forms/${formId}/questions/${encodeURIComponent(questionId)}`;
    return this.api.delete<RawForm>(path).pipe(map(toForm));
  }

  /** Contrôle de structure : lève une erreur explicite si le formulaire est incomplet. */
  checkForm(id: string): Observable<CollectionForm> {
    return this.api.post<RawForm>(`/forms/${id}/validate`, {}).pipe(map(toForm));
  }

  /** Fige le brouillon dans une nouvelle version et ouvre la collecte. */
  publish(id: string): Observable<FormVersion> {
    return this.api.post<RawVersion>(`/forms/${id}/publish`, {}).pipe(map(toVersion));
  }

  versions(id: string): Observable<FormVersion[]> {
    return this.api
      .get<RawVersion[]>(`/forms/${id}/versions`)
      .pipe(map((items) => items.map(toVersion).sort((a, b) => b.versionNumber - a.versionNumber)));
  }

  archive(id: string, reason: string): Observable<CollectionForm> {
    return this.api
      .post<RawForm>(`/forms/${id}/archive`, { reason: reason.trim() || null })
      .pipe(map(toForm));
  }

  reactivate(id: string, reason: string): Observable<CollectionForm> {
    const body = { reason: reason.trim() || null };
    return this.api.post<RawForm>(`/forms/${id}/reactivate`, body).pipe(map(toForm));
  }

  /** Clôture la collecte à une date donnée (fin de journée). */
  expire(id: string, date: string, reason: string): Observable<CollectionForm> {
    const body = {
      expiresAt: new Date(`${date}T23:59:59`).toISOString(),
      reason: reason.trim() || null,
    };
    return this.api.post<RawForm>(`/forms/${id}/expire`, body).pipe(map(toForm));
  }

  // Collectes -------------------------------------------------------------------------------

  submissions(
    projectId: string,
    formId = '',
    status: SubmissionStatus | '' = '',
  ): Observable<SubmissionItem[]> {
    return this.api.all<SubmissionItem>('/submissions', { projectId, formId, status });
  }

  submission(id: string): Observable<Submission> {
    return this.api.get<RawSubmission>(`/submissions/${id}`).pipe(map(toSubmission));
  }

  /** Démarre une saisie : l'identifiant client permet de rejouer l'envoi sans doublon. */
  start(form: CollectionForm, meta: SubmissionMeta, answers: Answers): Observable<Submission> {
    const body = {
      formId: form.id,
      formVersionId: form.publishedVersionId,
      clientUuid: crypto.randomUUID(),
      clientCreatedAt: new Date().toISOString(),
      payloadJson: toPayload(answers),
      collectionDate: meta.collectionDate || null,
      respondentRef: meta.respondentRef.trim() || null,
      latitude: meta.latitude,
      longitude: meta.longitude,
    };
    return this.api.post<RawSubmission>('/submissions', body).pipe(map(toSubmission));
  }

  saveDraft(id: string, answers: Answers, meta: SubmissionMeta): Observable<Submission> {
    const body = {
      payloadJson: toPayload(answers),
      latitude: meta.latitude,
      longitude: meta.longitude,
    };
    return this.api.patch<RawSubmission>(`/submissions/${id}/draft`, body).pipe(map(toSubmission));
  }

  /** Après un rejet ou une demande de correction : nouvelle version, retour en brouillon. */
  correct(id: string, answers: Answers, meta: SubmissionMeta): Observable<Submission> {
    const body = {
      payloadJson: toPayload(answers),
      latitude: meta.latitude,
      longitude: meta.longitude,
    };
    return this.api
      .post<RawSubmission>(`/submissions/${id}/corrections`, body)
      .pipe(map(toSubmission));
  }

  submit(id: string): Observable<Submission> {
    return this.decide(id, 'submit');
  }

  verify(id: string): Observable<Submission> {
    return this.decide(id, 'validate-supervisor');
  }

  validate(id: string): Observable<Submission> {
    return this.decide(id, 'validate');
  }

  reject(id: string, reason: string): Observable<Submission> {
    return this.decide(id, 'reject', reason);
  }

  requestCorrection(id: string, reason: string): Observable<Submission> {
    return this.decide(id, 'request-correction', reason);
  }

  history(id: string): Observable<SubmissionEvent[]> {
    return this.api
      .get<SubmissionEvent[]>(`/submissions/${id}/history`)
      .pipe(map((items) => [...items].sort((a, b) => b.at.localeCompare(a.at))));
  }

  // Import --------------------------------------------------------------------------------

  /** Chaque ligne du fichier devient une collecte soumise ; un fichier déjà importé est reconnu. */
  importFile(file: File, formId: string, projectId: string): Observable<ImportJob> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.api.post<ImportJob>('/imports/collections', body, { formId, projectId });
  }

  /** Version publiée du formulaire (celle que remplissent les agents et que vise l'import). */
  publishedForm(formId: string): Observable<PublishedForm> {
    return this.api.get<RawPackage>(`/forms/${formId}/offline-package`).pipe(
      map((raw) => ({
        formId: raw.form.id,
        projectId: raw.form.projectId,
        code: raw.form.code,
        title: raw.form.title,
        versionId: raw.publishedVersion?.id ?? '',
        versionNumber: raw.publishedVersion?.versionNumber ?? 0,
        expiresAt: raw.form.expiresAt,
        questions: questionsOf(raw.schemaJson),
      })),
    );
  }

  // Connecteurs KoboToolbox / ODK Central ---------------------------------------------------

  connectors(projectId: string): Observable<Connector[]> {
    return this.api.get<Connector[]>(`/projects/${projectId}/connectors`);
  }

  createConnector(projectId: string, input: ConnectorInput): Observable<Connector> {
    return this.api.post<Connector>(`/projects/${projectId}/connectors`, input);
  }

  updateConnector(id: string, input: ConnectorInput): Observable<Connector> {
    return this.api.patch<Connector>(`/connectors/${id}`, input);
  }

  deleteConnector(id: string): Observable<unknown> {
    return this.api.delete(`/connectors/${id}`);
  }

  /** Teste la connexion et liste les champs du formulaire source. */
  sourceFields(id: string): Observable<SourceField[]> {
    return this.api.get<SourceField[]>(`/connectors/${id}/source-fields`);
  }

  syncConnector(id: string): Observable<ConnectorSyncResult> {
    return this.api.post<ConnectorSyncResult>(`/connectors/${id}/sync`, {});
  }

  // Pièces jointes des réponses -------------------------------------------------------------

  /** Photo ou fichier joint à une réponse ; rattaché à la collecte quand elle existe déjà. */
  uploadAttachment(file: File, submissionId: string | null): Observable<FileAnswer> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.api
      .post<{ id: string; filename: string }>('/attachments/upload', body, { submissionId })
      .pipe(map((attachment) => ({ attachmentId: attachment.id, filename: attachment.filename })));
  }

  downloadAttachment(attachmentId: string): Observable<Blob> {
    return this.api.blob(`/attachments/${attachmentId}/download`);
  }

  private decide(id: string, step: string, reason = ''): Observable<Submission> {
    return this.api
      .post<RawSubmission>(`/submissions/${id}/${step}`, { reason: reason.trim() || null })
      .pipe(map(toSubmission));
  }
}

// Conversions -------------------------------------------------------------------------------

function toForm(raw: RawForm): CollectionForm {
  const { draftSchemaJson, ...form } = raw;
  return { ...form, questions: questionsOf(draftSchemaJson) };
}

function toVersion(raw: RawVersion): FormVersion {
  const { schemaJson, ...version } = raw;
  return { ...version, questions: questionsOf(schemaJson) };
}

function toSubmission(raw: RawSubmission): Submission {
  const { latestPayloadJson, ...submission } = raw;
  return {
    ...submission,
    latitude: apiNumber(raw.latitude),
    longitude: apiNumber(raw.longitude),
    answers: answersOf(latestPayloadJson),
  };
}

/** Le schéma est un JSON en texte : `{ questions: [...] }`, options et règles elles-mêmes en texte. */
export function questionsOf(json: string | null): Question[] {
  const schema = parseJson(json) as { questions?: Record<string, unknown>[] } | null;
  const raw = Array.isArray(schema?.questions) ? schema.questions : [];

  return raw
    .map((item, index) => ({
      questionId: String(item['questionId'] ?? ''),
      type: normalizeType(String(item['type'] ?? 'TEXT')),
      label: String(item['label'] ?? ''),
      required: item['required'] === true,
      options: optionsOf(item['optionsJson']),
      order: Number(item['order'] ?? index + 1),
      section: textOrNull(item['section']),
      helpText: textOrNull(item['helpText']),
      showIf: conditionOf(item['rulesJson']),
    }))
    .sort((a, b) => a.order - b.order);
}

function toQuestionBody(input: QuestionInput): Record<string, unknown> {
  const choice = input.type === 'CHOICE' || input.type === 'MULTI_CHOICE';
  const condition = input.showIf;
  return {
    questionId: input.questionId,
    type: input.type,
    label: input.label.trim(),
    required: input.required,
    // Une chaîne vide efface la valeur côté serveur ; null la conserverait.
    optionsJson: choice ? JSON.stringify(input.options) : '',
    rulesJson: condition ? JSON.stringify({ showIf: condition }) : '',
    section: input.section.trim(),
    helpText: input.helpText.trim(),
    order: input.order,
  };
}

function toPayload(answers: Answers): string {
  const list = Object.entries(answers)
    .filter(([, value]) => value !== null && value !== '')
    .map(([questionId, value]) => ({ questionId, value }));
  return JSON.stringify({ answers: list });
}

function answersOf(json: string | null): Answers {
  const payload = parseJson(json) as { answers?: { questionId: string; value: unknown }[] } | null;
  if (!payload) return {};
  if (Array.isArray(payload.answers)) {
    return Object.fromEntries(
      payload.answers.map((item) => [item.questionId, item.value]),
    ) as Answers;
  }
  // Ancien format toléré par le serveur : { questionId: valeur }.
  return payload as unknown as Answers;
}

function optionsOf(value: unknown): string[] {
  let parsed = typeof value === 'string' ? parseJson(value) : value;
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    parsed = (parsed as { options?: unknown }).options;
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((option) =>
      typeof option === 'object' && option !== null
        ? String(
            (option as { value?: unknown; code?: unknown }).value ??
              (option as { code?: unknown }).code ??
              '',
          )
        : String(option),
    )
    .filter(Boolean);
}

function conditionOf(value: unknown) {
  const rules = (typeof value === 'string' ? parseJson(value) : value) as Record<
    string,
    unknown
  > | null;
  const condition = (rules?.['showIf'] ?? rules?.['visibleIf']) as
    | Record<string, unknown>
    | undefined;
  if (!condition?.['questionId'] || condition['equals'] === undefined) return null;
  return { questionId: String(condition['questionId']), equals: String(condition['equals']) };
}

/** Le serveur accepte des alias (« texte », « radio »…) : on les ramène aux types du front. */
function normalizeType(raw: string): QuestionType {
  const type = raw.trim().toUpperCase();
  const aliases: Record<string, QuestionType> = {
    TEXTE: 'TEXT',
    STRING: 'TEXT',
    NOMBRE: 'NUMBER',
    INTEGER: 'NUMBER',
    DECIMAL: 'NUMBER',
    BOOLEEN: 'BOOLEAN',
    SELECT: 'CHOICE',
    RADIO: 'CHOICE',
    SINGLE_CHOICE: 'CHOICE',
    CHECKBOX: 'MULTI_CHOICE',
    MULTIPLE_CHOICE: 'MULTI_CHOICE',
    IMAGE: 'PHOTO',
    FICHIER: 'FILE',
  };
  return aliases[type] ?? (type as QuestionType);
}

function parseJson(json: string | null | undefined): unknown {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}
