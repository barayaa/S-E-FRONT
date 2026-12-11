import { localToday } from '../../../shared/utils/local-date';
/** Formatage des montants et des périodes de la comptabilité. */

import { MONTHS } from './accounting-api.model';

const AMOUNT = new Intl.NumberFormat('fr', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Montant sans devise ; vide pour zéro (lisibilité des colonnes débit / crédit). */
export function amount(value: number | null | undefined, blankZero = false): string {
  if (value === null || value === undefined) return '';
  if (blankZero && value === 0) return '';
  return AMOUNT.format(value);
}

export function periodLabel(year: number, month: number): string {
  return `${MONTHS[month - 1] ?? month} ${year}`;
}

/** Premier jour de l'année en cours et aujourd'hui, au format ISO. */
export function defaultRange(): { from: string; to: string } {
  const today = localToday();
  return { from: `${today.slice(0, 4)}-01-01`, to: today };
}
