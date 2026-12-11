import { Pipe, inject, type PipeTransform } from '@angular/core';
import { TenantWorkspaceContext } from '../../core/services/tenant-workspace-context';

/** Date civile sans heure (ex. 2026-12-11) : elle ne dépend d'aucun fuseau. */
const CIVIL_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Présentation française avec fuseaux IANA.
 * - Une date civile (« 2026-12-11 ») s'affiche telle quelle, en UTC.
 * - Un horodatage s'affiche dans le fuseau demandé, sinon celui de l'organisation, sinon
 *   celui du navigateur : une action faite à 00 h 30 à Niamey reste datée du bon jour.
 */
@Pipe({ name: 'displayDate', standalone: true, pure: true })
export class DisplayDatePipe implements PipeTransform {
  private readonly context = inject(TenantWorkspaceContext, { optional: true });

  transform(value: string | null | undefined, format = 'dd/MM/yyyy', zone?: string): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    const timeZone = CIVIL_DATE.test(value)
      ? 'UTC'
      : (zone ?? this.context?.timezone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
    try {
      const withTime = format.includes('HH:mm');
      const parts = new Intl.DateTimeFormat('fr-FR', {
        timeZone,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        ...(withTime
          ? { hour: '2-digit' as const, minute: '2-digit' as const, hourCycle: 'h23' as const }
          : {}),
      }).formatToParts(date);
      const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? '';
      const day = format.startsWith('yyyy')
        ? `${part('year')}-${part('month')}-${part('day')}`
        : `${part('day')}/${part('month')}/${part('year')}`;
      return day + (withTime ? ` à ${part('hour')}:${part('minute')}` : '');
    } catch {
      return '—';
    }
  }
}
