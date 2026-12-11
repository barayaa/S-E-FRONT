import { localToday } from '../../../shared/utils/local-date';
/** Fonctions de formatage partagées par la vue d'ensemble (locale française). */

const DAY_MS = 86_400_000;

export function today(): string {
  return localToday();
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

export function formatNumber(value: number | null, digits = 0): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('fr', { maximumFractionDigits: digits }).format(value);
}

export function compactNumber(value: number): string {
  return new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 }).format(
    value,
  );
}

export function compactMoney(value: number, currency: string): string {
  return `${compactNumber(value)} ${currency}`;
}

/** Montant complet ; repli sans symbole si la devise n'est pas un code ISO reconnu. */
export function money(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('fr', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${formatNumber(value)} ${currency}`;
  }
}
