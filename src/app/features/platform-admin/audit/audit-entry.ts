export type AuditCategory =
  | 'organizations'
  | 'lifecycle'
  | 'licenses'
  | 'catalog'
  | 'provisioning'
  | 'invitations'
  | 'users'
  | 'settings';
export const AUDIT_CATEGORIES: Record<AuditCategory, string> = {
  organizations: 'Organisations',
  lifecycle: 'Cycle de vie',
  licenses: 'Licences',
  catalog: 'Catalogue',
  provisioning: 'Provisionnement',
  invitations: 'Invitations',
  users: 'Utilisateurs BINOV',
  settings: 'Paramètres',
};
/** Projection en lecture seule d'un événement d'historique existant ; aucune donnée métier cliente. */
export interface AuditEntry {
  readonly id: string;
  readonly date: string;
  readonly category: AuditCategory;
  readonly actor: string;
  readonly title: string;
  readonly detail: string;
  readonly object: string;
  readonly link: readonly string[] | null;
  readonly before?: Readonly<Record<string, string>>;
  readonly after?: Readonly<Record<string, string>>;
}
export const UNRECORDED_ACTOR = 'Non enregistré';

function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value; // neutralise l'injection de formules tableur
  return /[";\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
export function auditCsv(entries: readonly AuditEntry[]): string {
  const header = ['Date (UTC)', 'Catégorie', 'Acteur', 'Objet', 'Événement', 'Détail'];
  const rows = entries.map((e) => [
    e.date,
    AUDIT_CATEGORIES[e.category],
    e.actor,
    e.object,
    e.title,
    e.detail,
  ]);
  return `﻿${[header, ...rows].map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`;
}
export function downloadAuditCsv(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
