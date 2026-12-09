import { Pipe, type PipeTransform } from '@angular/core';

/** Présentation française avec fuseaux IANA ; les dates civiles de licence utilisent UTC. */
@Pipe({ name: 'displayDate', standalone: true, pure: true })
export class DisplayDatePipe implements PipeTransform {
  transform(value: string | null | undefined, format = 'dd/MM/yyyy', timeZone = 'UTC'): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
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
