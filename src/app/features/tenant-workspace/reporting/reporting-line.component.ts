import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  aggregateIndicator,
  AGGREGATIONS,
  type Indicator,
  type Measurement,
} from '../indicators/indicator.model';
import { formatNumber } from './reporting.analysis';
@Component({
  selector: 'binov-reporting-line',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (points().length) {
      <figure>
        <figcaption>
          Valeurs validées sur la période · {{ methods[indicator().aggregation] }}
        </figcaption>
        <svg
          viewBox="0 0 720 240"
          role="img"
          [attr.aria-label]="'Évolution des mesures validées de ' + indicator().name"
        >
          <line x1="56" y1="200" x2="700" y2="200" stroke="#dde3ec" />
          @if (indicator().target !== null) {
            <line
              x1="56"
              [attr.y1]="y(indicator().target!)"
              x2="700"
              [attr.y2]="y(indicator().target!)"
              stroke="#5a6a80"
              stroke-dasharray="5 5"
            />
            <text x="58" [attr.y]="y(indicator().target!) - 6">
              Cible : {{ format(indicator().target) }}
            </text>
          }
          <polyline [attr.points]="path()" fill="none" stroke="#1f5fd6" stroke-width="2" />
          @for (point of points(); track point.id; let index = $index) {
            <circle [attr.cx]="x(index)" [attr.cy]="y(point.value)" r="4" fill="#1f5fd6">
              <title>{{ point.date }} : {{ format(point.value) }}</title>
            </circle>
          }
          <text x="56" y="222">{{ points()[0]!.date }}</text>
          <text x="700" y="222" text-anchor="end">{{ points().at(-1)!.date }}</text>
        </svg>
        <details>
          <summary>Afficher les valeurs en tableau</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Fin de période</th>
                <th scope="col">Valeur</th>
              </tr>
            </thead>
            <tbody>
              @for (point of points(); track point.id) {
                <tr>
                  <td>{{ point.date }}</td>
                  <td>{{ format(point.value) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </details>
      </figure>
    } @else {
      <p class="none">
        Aucune mesure validée numérique pour cet indicateur sur la période choisie.
      </p>
    }`,
  styles: [
    ':host{display:block}figure{margin:0}figcaption{font-size:12px;color:#5a6a80;margin-bottom:12px}svg{display:block;width:100%;min-height:180px}text{font-size:12px;fill:#5a6a80}summary{font-size:12px;color:#1f5fd6;cursor:pointer;margin-top:10px}table{font-size:12px;border-collapse:collapse;margin-top:10px;min-width:260px}th,td{text-align:left;padding:6px 14px 6px 0;border-bottom:1px solid #dde3ec}th{color:#5a6a80;font-weight:600}.none{padding:28px;text-align:center;background:#f6f8fb;border-radius:6px;color:#5a6a80;font-size:13px;margin:0}',
  ],
})
export class ReportingLineComponent {
  readonly indicator = input.required<Indicator>();
  readonly measurements = input.required<readonly Measurement[]>();
  readonly methods = AGGREGATIONS;
  readonly points = computed(() => {
    const official = this.measurements()
      .filter((item) => item.status === 'approved' && item.indicatorId === this.indicator().id)
      .sort((a, b) => a.endDate.localeCompare(b.endDate));
    return official.flatMap((item, index) => {
      const value = aggregateIndicator(this.indicator(), official.slice(0, index + 1));
      return value === null ? [] : [{ id: item.id, date: item.endDate, value }];
    });
  });
  private readonly range = computed(() => {
    const values = [
      ...this.points().map((point) => point.value),
      ...(this.indicator().target !== null ? [this.indicator().target!] : []),
      ...(this.indicator().baseline !== null ? [this.indicator().baseline!] : []),
    ];
    const min = Math.min(0, ...values);
    const max = Math.max(1, ...values);
    return { min, max: max === min ? max + 1 : max };
  });
  x(index: number): number {
    const points = this.points();
    const first = Date.parse(points[0]!.date);
    const last = Date.parse(points.at(-1)!.date);
    return points.length === 1 || last === first
      ? 378
      : 56 + ((Date.parse(points[index]!.date) - first) / (last - first)) * 644;
  }
  y(value: number): number {
    return 200 - ((value - this.range().min) / (this.range().max - this.range().min)) * 160;
  }
  readonly path = computed(() =>
    this.points()
      .map((point, index) => `${this.x(index)},${this.y(point.value)}`)
      .join(' '),
  );
  format(value: number | null): string {
    return formatNumber(value);
  }
}
