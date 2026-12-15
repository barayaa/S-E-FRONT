import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { paginate } from '../../../../shared/table/paginate';
import { SortOrderComponent } from '../../../../shared/table/sort-order/sort-order.component';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import type { ActivityExecution, ComponentExecution } from '../execution-api.model';

type Sort = 'code' | 'rate' | 'late';

/** Une composante et l'état de ses activités, compté à partir du résumé d'exécution. */
interface Row {
  readonly component: ComponentExecution;
  readonly done: number;
  readonly running: number;
  readonly late: number;
  readonly blocked: number;
  readonly rate: number | null;
}

/**
 * Onglet « Composantes » du suivi de l'exécution : une ligne par composante avec l'état de
 * ses activités (terminées, en cours, en retard, bloquées) et l'avancement validé.
 * Recherche, tri et pagination : la lecture reste la même à 4 ou 40 composantes.
 * Un clic ouvre la liste des activités filtrée sur la composante.
 */
@Component({
  selector: 'binov-component-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablePagerComponent, PageSizeComponent, SortOrderComponent],
  templateUrl: './component-progress.component.html',
  styleUrl: './component-progress.scss',
})
export class ComponentProgressComponent {
  readonly components = input.required<readonly ComponentExecution[]>();
  readonly activities = input.required<readonly ActivityExecution[]>();
  readonly select = output<string>();

  readonly query = signal('');
  readonly sort = signal<Sort>('code');
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly sorts: readonly { code: Sort; label: string }[] = [
    { code: 'code', label: 'Code' },
    { code: 'rate', label: 'Moins avancées' },
    { code: 'late', label: 'Plus de retards' },
  ];

  private readonly rows = computed((): Row[] => {
    const term = this.query().toLowerCase();
    const rows = this.components()
      .filter((c) => `${c.code ?? ''} ${c.name}`.toLowerCase().includes(term))
      .map((component) => {
        const items = this.activities().filter((a) => a.componentId === component.componentId);
        return {
          component,
          done: items.filter((a) => a.status === 'ACHEVEE').length,
          running: items.filter((a) => a.status === 'EN_COURS').length,
          late: items.filter((a) => a.overdue).length,
          blocked: items.filter((a) => a.blocked).length,
          rate: component.executionRate,
        };
      });
    const byCode = (a: Row, b: Row) =>
      (a.component.code ?? a.component.name).localeCompare(
        b.component.code ?? b.component.name,
        'fr',
        {
          numeric: true,
        },
      );
    switch (this.sort()) {
      case 'rate':
        return rows.sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0) || byCode(a, b));
      case 'late':
        return rows.sort((a, b) => b.late + b.blocked - (a.late + a.blocked) || byCode(a, b));
      default:
        return rows.sort(byCode);
    }
  });

  readonly pager = paginate(() => (this.reversed() ? [...this.rows()].reverse() : this.rows()));

  width(rate: number | null): number {
    return Math.max(0, Math.min(100, rate ?? 0));
  }
}
