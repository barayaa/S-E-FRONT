import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { formatNumber } from './reporting.analysis';
import type { ReportScope } from './reporting.model';
/** Budget alloué, engagé par les activités et dépensé d'un périmètre, avec le détail par élément enfant. */
@Component({
  selector: 'binov-reporting-scope',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe],
  styleUrl: './reporting-scope.scss',
  template: ` <p class="scope">
      Périmètre : <strong>{{ scope().label }}</strong>
      @if (scope().path) {
        <span>({{ scope().path }})</span>
      }
    </p>
    <dl class="facts">
      <div>
        <dt>Budget alloué</dt>
        <dd>{{ money(scope().allocated) }}</dd>
      </div>
      <div>
        <dt>Budget des activités rattachées</dt>
        <dd>{{ money(scope().committed) }}</dd>
      </div>
      <div>
        <dt>Dépenses déclarées</dt>
        <dd>{{ money(scope().spent) }}</dd>
      </div>
      <div>
        <dt>Écart alloué moins engagé</dt>
        <dd>{{ gap() }}</dd>
      </div>
    </dl>
    @if (!scope().currency) {
      <p class="hint">
        La devise du projet n’est pas renseignée : seules les enveloppes allouées sont comparables.
      </p>
    }
    @for (row of scope().others; track row.currency) {
      <p class="hint">
        Activités en {{ row.currency }}, non comparées à l’enveloppe en {{ scope().currency }} :
        budget {{ row.budget | currency: row.currency : 'code' : '1.0-2' : 'fr' }}, dépenses
        déclarées {{ row.spent | currency: row.currency : 'code' : '1.0-2' : 'fr' }}.
      </p>
    }
    @if (scope().children.length) {
      <table>
        <caption>
          {{
            scope().whole ? 'Éléments de premier niveau' : 'Éléments enfants'
          }}
          : budget et consommation
        </caption>
        <thead>
          <tr>
            <th scope="col">Élément</th>
            <th scope="col">Budget alloué</th>
            <th scope="col">Budget des activités</th>
            <th scope="col">Dépenses déclarées</th>
            <th scope="col">Consommation</th>
            <th scope="col">Activités</th>
          </tr>
        </thead>
        <tbody>
          @for (row of scope().children; track row.id) {
            <tr>
              <td>
                <strong>{{ row.label }}</strong>
                @if (row.level) {
                  <span class="level">{{ row.level }}</span>
                }
              </td>
              <td>{{ money(row.allocated) }}</td>
              <td>{{ money(row.committed) }}</td>
              <td>{{ money(row.spent) }}</td>
              <td>{{ rate(row.allocated, row.spent) }}</td>
              <td>{{ row.activities }}</td>
            </tr>
          }
        </tbody>
      </table>
    }
    <p class="hint">
      Montants dans la devise du projet, sans conversion. L’enveloppe d’un élément inclut ses
      sous-éléments.
    </p>`,
})
export class ReportingScopeComponent {
  readonly scope = input.required<ReportScope>();
  money(value: number | null): string {
    const code = this.scope().currency;
    return value === null
      ? '—'
      : code
        ? `${formatNumber(value, 2)} ${code}`
        : formatNumber(value, 2);
  }
  gap(): string {
    const { allocated, committed } = this.scope();
    return allocated === null || committed === null ? '—' : this.money(allocated - committed);
  }
  rate(allocated: number | null, spent: number | null): string {
    return allocated && spent !== null ? `${formatNumber((spent / allocated) * 100, 1)} %` : '—';
  }
}
