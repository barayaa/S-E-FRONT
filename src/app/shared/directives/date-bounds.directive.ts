import { Directive, computed, inject, input } from '@angular/core';
import { TenantWorkspaceContext } from '../../core/services/tenant-workspace-context';
import { localToday } from '../utils/local-date';

/**
 * Quel genre de date le champ porte :
 * - `project` : une période ou une échéance, tenue dans la période du projet ;
 * - `observed` : un fait constaté (mesure, avancement, paiement…), dans le projet et jamais
 *   après aujourd'hui ;
 * - `past` : un fait constaté hors projet (trésorerie, réception de fonds), jamais futur.
 */
export type DateKind = 'project' | 'observed' | 'past';

interface Period {
  readonly startDate?: string | null;
  readonly endDate?: string | null;
}

/**
 * Borne le calendrier d'un champ date (attributs `min` et `max`) selon les règles de cohérence
 * du serveur : on ne propose pas une date qu'il refuserait.
 *
 * Usage : `<input type="date" binovDate="observed" />`, ou `[binovDatePeriod]="project"` pour
 * une autre période que celle du projet actif.
 */
@Directive({
  selector: 'input[binovDate]',
  standalone: true,
  host: {
    '[attr.min]': 'min()',
    '[attr.max]': 'max()',
  },
})
export class DateBoundsDirective {
  private readonly context = inject(TenantWorkspaceContext, { optional: true });

  readonly binovDate = input<DateKind | ''>('project');
  readonly binovDatePeriod = input<Period | null>(null);

  private readonly kind = computed<DateKind>(() => this.binovDate() || 'project');

  private readonly period = computed<Period | null>(
    () => this.binovDatePeriod() ?? this.context?.activeProject() ?? null,
  );

  readonly min = computed(() => {
    if (this.kind() === 'past') return null;
    return this.period()?.startDate || null;
  });

  readonly max = computed(() => {
    const today = localToday();
    if (this.kind() === 'past') return today;

    const end = this.period()?.endDate || null;
    if (this.kind() === 'project') return end;
    return end && end < today ? end : today;
  });
}
