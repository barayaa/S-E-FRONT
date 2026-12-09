import type { MeasurementInput } from './indicator.model';
export function parseMeasurementCsv(text: string): readonly MeasurementInput[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (quoted || !field.trim()) quoted = !quoted;
      else throw new Error('Guillemet inattendu dans le CSV.');
    } else if (!quoted && (char === ';' || char === '\n')) {
      row.push(field.trim());
      field = '';
      if (char === '\n') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else if (char !== '\r' || quoted) field += char;
  }
  if (quoted) throw new Error('Le CSV contient un champ entre guillemets non terminé.');
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  const headers = (rows.shift() ?? []).map((item) =>
    item
      .replace(/^\ufeff/, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim(),
  );
  if (
    !['debut', 'fin', 'source'].every((name) => headers.includes(name)) ||
    new Set(headers).size !== headers.length
  )
    throw new Error('Colonnes requises : debut;fin;source. Utilisez un séparateur point-virgule.');
  if (!rows.length || rows.length > 100)
    throw new Error('Le fichier doit contenir de 1 à 100 mesures.');
  return rows.map((cells, index) => {
    if (cells.length !== headers.length)
      throw new Error(`Ligne ${index + 2} : nombre de colonnes incorrect.`);
    const value = (name: string) => cells[headers.indexOf(name)] ?? '';
    const number = (name: string): number | null =>
      value(name) ? Number(value(name).replace(',', '.')) : null;
    return {
      startDate: value('debut'),
      endDate: value('fin'),
      value: number('valeur'),
      text: value('texte'),
      numerator: number('numerateur'),
      denominator: number('denominateur'),
      source: value('source'),
      notes: value('notes'),
      attachments: [],
      breakdown: [],
    };
  });
}
export function downloadCsv(name: string, rows: readonly (readonly string[])[]): void {
  const escape = (value: string) =>
    '"' +
    (/^\s*[=+@-]/.test(value) && !/^[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value)
      ? "'" + value
      : value
    ).replaceAll('"', '""') +
    '"';
  downloadBlob(
    name,
    new Blob(['\ufeff' + rows.map((row) => row.map(escape).join(';')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  );
}
export function downloadBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
