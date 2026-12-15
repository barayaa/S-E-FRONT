/**
 * Intégration de données venues d'ailleurs : export KoboToolbox, ODK, SurveyCTO, ou
 * simple tableur. Le serveur attend un fichier précis (clientUuid + payloadJson) ; on lit
 * donc le fichier source ici, on fait correspondre ses colonnes aux questions du formulaire,
 * puis on produit ce fichier.
 */
import type { AnswerValue, Question } from '../collection-api.model';

/** Colonnes générales d'une collecte, hors questions. */
export type MetaField = 'id' | 'date' | 'respondent' | 'latitude' | 'longitude';

export const META_LABELS: Record<MetaField, string> = {
  id: 'Identifiant unique de la ligne',
  date: 'Date de collecte',
  respondent: 'Répondant',
  latitude: 'Latitude',
  longitude: 'Longitude',
};

export const META_FIELDS = Object.keys(META_LABELS) as MetaField[];

/** Noms de colonnes reconnus automatiquement (KoboToolbox, ODK, SurveyCTO, modèle BINOV). */
const META_ALIASES: Record<MetaField, readonly string[]> = {
  id: ['_uuid', 'uuid', 'instanceid', 'meta/instanceid', 'key', 'clientuuid', 'identifiant'],
  date: [
    'date_collecte',
    'today',
    'date',
    'start',
    '_submission_time',
    'submissiondate',
    'collectiondate',
  ],
  respondent: ['repondant', 'respondent', 'respondentref', 'menage', 'household_id', 'code_menage'],
  latitude: ['latitude', 'lat', '_gps_latitude', '_geolocation_latitude'],
  longitude: ['longitude', 'lon', 'lng', '_gps_longitude', '_geolocation_longitude'],
};

/** Ces types ne passent pas par un tableur : ils se complètent dans l'application. */
const UNSUPPORTED = new Set(['PHOTO', 'FILE']);

export interface SourceFile {
  readonly name: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export type Mapping = Readonly<Record<string, string>>;

export interface Conversion {
  readonly file: File;
  readonly rows: number;
  /** Valeurs qui ne correspondent à aucune option : le serveur refusera ces lignes. */
  readonly warnings: readonly string[];
  readonly preview: readonly Record<string, string>[];
}

export function importableQuestions(questions: readonly Question[]): Question[] {
  return questions.filter((question) => !UNSUPPORTED.has(question.type));
}

/** Modèle vierge : une colonne par question, séparateur « ; » pour Excel en français. */
export function templateFor(questions: readonly Question[]): Blob {
  const header = ['date_collecte', 'repondant', 'latitude', 'longitude'];
  header.push(...importableQuestions(questions).map((question) => question.questionId));
  return new Blob(['﻿', `${header.join(';')}\r\n`], { type: 'text/csv;charset=utf-8' });
}

export function expectedFormat(question: Question): string {
  switch (question.type) {
    case 'NUMBER':
      return 'nombre';
    case 'DATE':
      return 'date';
    case 'BOOLEAN':
      return 'oui / non';
    case 'GPS':
      return 'latitude et longitude dans une même cellule';
    case 'CHOICE':
      return `une option : ${question.options.join(', ')}`;
    case 'MULTI_CHOICE':
      return `options séparées par espace, | ou ; : ${question.options.join(', ')}`;
    default:
      return 'texte';
  }
}

/** Fichier déjà au format du serveur (clientUuid + payloadJson), ou classeur Excel : tel quel. */
export async function isServerFormat(file: File): Promise<boolean> {
  if (!file.name.toLowerCase().endsWith('.csv')) return true;
  const firstLine = (await file.text()).split(/\r?\n/, 1)[0] ?? '';
  const normalized = firstLine.toLowerCase().replace(/[_\- ]/g, '');
  return normalized.includes('clientuuid') && normalized.includes('payload');
}

export async function readSource(file: File): Promise<SourceFile> {
  const [header, ...rows] = parseCsv(await file.text());
  if (!header?.length) throw new Error('Le fichier est vide.');
  const filled = rows.filter((row) => row.some((cell) => cell.trim()));
  return { name: file.name, columns: header.map((cell) => cell.trim()), rows: filled };
}

// Correspondance des colonnes -------------------------------------------------------------

/**
 * Propose une colonne pour chaque question : même identifiant, même libellé, ou même nom
 * sans le préfixe de groupe que Kobo et ODK ajoutent (« menage/taille » → « taille »).
 */
export function autoMap(questions: readonly Question[], columns: readonly string[]): Mapping {
  const mapping: Record<string, string> = {};
  const used = new Set<string>();

  for (const question of importableQuestions(questions)) {
    const wanted = [key(question.questionId), key(question.label)];
    const column = columns.find((name) => !used.has(name) && matches(name, wanted));
    if (column) {
      mapping[question.questionId] = column;
      used.add(column);
    }
  }

  for (const field of META_FIELDS) {
    const column = columns.find(
      (name) => !used.has(name) && META_ALIASES[field].some((alias) => key(name) === key(alias)),
    );
    if (column) mapping[`meta:${field}`] = column;
  }

  // Kobo : une question GPS « gps » s'exporte aussi en _gps_latitude / _gps_longitude.
  for (const field of ['latitude', 'longitude'] as const) {
    if (mapping[`meta:${field}`]) continue;
    const column = columns.find((name) => key(name).endsWith(`_${field}`));
    if (column) mapping[`meta:${field}`] = column;
  }
  return mapping;
}

/** Construit le fichier attendu par le serveur à partir du fichier source et des choix. */
export async function convert(
  source: SourceFile,
  questions: readonly Question[],
  mapping: Mapping,
): Promise<Conversion> {
  const index = (target: string) => source.columns.indexOf(mapping[target] ?? '');
  const warnings = new Set<string>();
  const preview: Record<string, string>[] = [];
  const lines = [
    ['clientUuid', 'collectionDate', 'respondentRef', 'latitude', 'longitude', 'payloadJson'],
  ];

  for (const row of source.rows) {
    const cell = (target: string) => {
      const position = index(target);
      return position < 0 ? '' : (row[position] ?? '').trim();
    };

    const answers: { questionId: string; value: AnswerValue }[] = [];
    for (const question of importableQuestions(questions)) {
      const raw = cell(question.questionId);
      if (!raw || raw.toLowerCase() === 'n/a') continue;
      const value = toAnswer(question, raw, warnings);
      if (value !== null) answers.push({ questionId: question.questionId, value });
    }

    const id = cell('meta:id');
    const date = toIsoDate(cell('meta:date'));
    lines.push([
      await rowId(id, row),
      date,
      cell('meta:respondent'),
      cell('meta:latitude').replace(',', '.'),
      cell('meta:longitude').replace(',', '.'),
      JSON.stringify({ answers }),
    ]);

    if (preview.length < 3) {
      preview.push(
        Object.fromEntries(answers.map((item) => [item.questionId, display(item.value)])),
      );
    }
  }

  const csv = lines.map((line) => line.map(quote).join(',')).join('\r\n');
  const name = source.name.replace(/\.csv$/i, '') + '-binov.csv';
  return {
    file: new File([csv], name, { type: 'text/csv' }),
    rows: lines.length - 1,
    warnings: [...warnings].slice(0, 20),
    preview,
  };
}

// Conversion des valeurs ------------------------------------------------------------------

function toAnswer(question: Question, raw: string, warnings: Set<string>): AnswerValue | null {
  switch (question.type) {
    case 'NUMBER': {
      const number = Number(raw.replace(/\s/g, '').replace(',', '.'));
      return Number.isFinite(number) ? number : raw;
    }
    case 'BOOLEAN':
      return /^(oui|o|yes|y|true|vrai|1)$/i.test(raw);
    case 'DATE':
      return toIsoDate(raw);
    case 'GPS': {
      // ODK / Kobo : « latitude longitude altitude précision ».
      const [latitude = NaN, longitude = NaN] = raw.split(/[\s,;]+/).map(Number);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
      return { latitude, longitude };
    }
    case 'CHOICE':
      return option(question, raw, warnings);
    case 'MULTI_CHOICE':
      // Kobo et ODK séparent les choix multiples par des espaces.
      return splitChoices(question, raw).map((item) => option(question, item, warnings));
    default:
      return raw;
  }
}

/**
 * Sépare les choix multiples : « | » ou « ; » en priorité, sinon l'espace (Kobo, ODK),
 * sauf si des options du formulaire contiennent elles-mêmes des espaces.
 */
function splitChoices(question: Question, raw: string): string[] {
  const spacedOptions = question.options.some((item) => item.includes(' '));
  let separator: RegExp | null = null;
  if (/[|;]/.test(raw)) {
    separator = /[|;]/;
  } else if (!spacedOptions) {
    separator = /\s+/;
  }
  const parts = separator ? raw.split(separator) : [raw];
  return parts.map((item) => item.trim()).filter(Boolean);
}

/** Retrouve l'option du formulaire : à l'identique, sans accents ni casse, ou par son code. */
function option(question: Question, raw: string, warnings: Set<string>): string {
  const exact = question.options.find((item) => item === raw);
  if (exact) return exact;
  const close = question.options.find((item) => key(item) === key(raw));
  if (close) return close;
  warnings.add(`« ${raw} » n’est pas une option de « ${question.label} »`);
  return raw;
}

/** Date ISO, date et heure ISO (Kobo), ou JJ/MM/AAAA (Excel). */
function toIsoDate(raw: string): string {
  if (!raw) return '';
  const iso = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
  if (iso?.[1]) return iso[1];
  const french = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(raw);
  if (!french) return raw;
  const [, day = '', month = '', year = ''] = french;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

/**
 * Identifiant de la ligne pour le serveur, qui exige un UUID. ODK écrit « uuid:… » ;
 * un autre identifiant (ex. `_id` numérique de Kobo) ou son absence donne un UUID stable,
 * tiré du contenu : réimporter le même fichier ne crée pas de doublon.
 */
async function rowId(raw: string, row: readonly string[]): Promise<string> {
  const value = raw.replace(/^uuid:/i, '');
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuid.test(value)) return value.toLowerCase();
  return uuidFrom(value || row.join('\u0001'));
}

function display(value: AnswerValue): string {
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function matches(column: string, wanted: readonly string[]): boolean {
  const full = key(column);
  const last = key(column.split('/').pop() ?? column);
  return wanted.includes(full) || wanted.includes(last);
}

/** Clé de comparaison : sans accents, sans casse, sans ponctuation. */
function key(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

// CSV -------------------------------------------------------------------------------------

/** Lecture CSV tolérante : séparateur « ; » ou « , », guillemets et retours à la ligne. */
export function parseCsv(text: string): string[][] {
  const content = text.replace(/^﻿/, '');
  const firstLine = content.split(/\r?\n/, 1)[0] ?? '';
  const semicolons = firstLine.match(/;/g)?.length ?? 0;
  const commas = firstLine.match(/,/g)?.length ?? 0;
  const separator = semicolons >= commas ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let index = 0; index < content.length; index++) {
    const char = content[index];
    if (quoted) {
      if (char === '"' && content[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === separator) {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      row.push(cell.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function quote(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** UUID tiré du contenu (SHA-256) : réimporter la même ligne ne crée pas de doublon. */
async function uuidFrom(content: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content));
  const hex = Array.from(new Uint8Array(digest).slice(0, 16), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  const variant = ((parseInt(hex.charAt(16), 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
