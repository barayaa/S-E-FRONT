import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  structureDescendantIds,
  structureOrdered,
  type StructureNode,
} from '../projects/project-structure';
import type { ExecutionActivity } from './execution.model';
interface BudgetRow {
  readonly key: string;
  readonly label: string;
  readonly depth: number;
  readonly currency: string;
  readonly allocated: number | null;
  readonly planned: number;
  readonly spent: number;
  readonly rate: number | null;
  readonly count: number;
}
/** Budget alloué, budget des activités rattachées et dépenses déclarées par élément de structure ; une devise n'est jamais additionnée à une autre. */
@Component({
  selector: 'binov-structure-budget',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe],
  styleUrl: './structure-budget.scss',
  template: `@if (structure().length) {
    <section class="structure-budget" aria-labelledby="structure-budget-title">
      <h2 id="structure-budget-title">Budget par axe et composante</h2>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Élément</th>
              <th class="num">Budget alloué</th>
              <th class="num">Activités rattachées</th>
              <th class="num">Dépenses déclarées</th>
              <th>Consommation</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.key) {
              <tr>
                <td>
                  <span class="name" [style.padding-left.px]="row.depth * 18">{{ row.label }}</span>
                </td>
                <td class="num">
                  @if (row.allocated !== null) {
                    {{ row.allocated | currency: row.currency : 'code' : '1.0-0' : 'fr' }}
                  } @else {
                    Non applicable
                  }
                </td>
                <td class="num">
                  {{ row.planned | currency: row.currency : 'code' : '1.0-0' : 'fr'
                  }}<small>{{ row.count }} activité(s)</small>
                </td>
                <td class="num">
                  {{ row.spent | currency: row.currency : 'code' : '1.0-0' : 'fr' }}
                </td>
                <td>
                  @if (row.rate !== null) {
                    <div
                      class="meter"
                      [class.over]="row.rate > 100"
                      role="img"
                      [attr.aria-label]="'Consommation ' + round(row.rate) + ' %'"
                    >
                      <span [style.width.%]="min(row.rate)"></span>
                    </div>
                    <small [class.over]="row.rate > 100"
                      >{{ round(row.rate) }} % du budget alloué</small
                    >
                  } @else {
                    <small>Aucun budget alloué</small>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p class="note">
        Les dépenses déclarées sont comparées au budget alloué, sous-éléments inclus. Les montants
        de devises différentes ne sont pas additionnés.
      </p>
    </section>
  }`,
})
export class StructureBudgetComponent {
  readonly structure = input.required<readonly StructureNode[]>();
  readonly activities = input.required<readonly ExecutionActivity[]>();
  readonly currency = input.required<string>();
  readonly rows = computed<readonly BudgetRow[]>(() => {
    const structure = this.structure();
    const currency = this.currency();
    const activities = this.activities();
    const known = new Set(structure.map((node) => node.id));
    const make = (
      key: string,
      label: string,
      depth: number,
      cur: string,
      allocated: number | null,
      items: readonly ExecutionActivity[],
    ): BudgetRow => {
      const planned = items.reduce((sum, item) => sum + item.budget, 0);
      const spent = items.reduce((sum, item) => sum + item.spent, 0);
      return {
        key,
        label,
        depth,
        currency: cur,
        allocated,
        planned,
        spent,
        rate: allocated && allocated > 0 ? (spent / allocated) * 100 : null,
        count: items.length,
      };
    };
    const rows: BudgetRow[] = structureOrdered(structure).map(({ node, depth }) => {
      const ids = new Set(structureDescendantIds(structure, node.id));
      return make(
        node.id,
        `${node.code} · ${node.title}`,
        depth,
        currency,
        node.budget,
        activities.filter(
          (item) => item.currency === currency && !!item.structureId && ids.has(item.structureId),
        ),
      );
    });
    const loose = activities.filter((item) => !item.structureId || !known.has(item.structureId));
    const other = activities.filter(
      (item) => item.structureId && known.has(item.structureId) && item.currency !== currency,
    );
    for (const cur of [...new Set(loose.map((item) => item.currency))].sort())
      rows.push(
        make(
          `loose-${cur}`,
          'Non rattachées',
          0,
          cur,
          null,
          loose.filter((item) => item.currency === cur),
        ),
      );
    for (const cur of [...new Set(other.map((item) => item.currency))].sort())
      rows.push(
        make(
          `other-${cur}`,
          `Rattachées, en ${cur}`,
          0,
          cur,
          null,
          other.filter((item) => item.currency === cur),
        ),
      );
    return rows;
  });
  min(value: number): number {
    return Math.min(100, Math.max(0, value));
  }
  round(value: number): number {
    return Math.round(value);
  }
}
