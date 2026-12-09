import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { formatNumber } from './reporting.analysis';
import type { IndicatorLine } from './reporting.model';
@Component({
  selector: 'binov-reporting-bars',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ul class="bars">
    @for (row of rows(); track row.id) {
      <li>
        <strong>{{ row.code }} · {{ row.name }}</strong>
        <div class="line">
          <span class="tag">Cible</span>
          <div class="track" aria-hidden="true">
            <i class="target" [style.width.%]="width(row.target, row)"></i>
          </div>
          <span class="value">{{ format(row.target) }}</span>
        </div>
        <div class="line">
          <span class="tag">Réalisé</span>
          <div class="track" aria-hidden="true">
            <i class="actual" [style.width.%]="width(row.actual, row)"></i>
          </div>
          <span class="value">{{ format(row.actual) }}</span>
        </div>
      </li>
    }
  </ul>`,
  styles: [
    ':host{display:block}.bars{list-style:none;margin:0;padding:0;display:grid;gap:18px}li strong{display:block;font-size:13px;font-weight:600;color:#12284a;margin-bottom:8px}.line{display:grid;grid-template-columns:56px 1fr 90px;gap:10px;align-items:center;margin-top:4px;font-size:12px;color:#5a6a80}.track{height:10px;background:#eef2f8;border-radius:3px;overflow:hidden}.track i{display:block;height:100%}.target{background:#9fb3cf}.actual{background:#1f5fd6}.value{text-align:right;color:#12284a;font-variant-numeric:tabular-nums}',
  ],
})
export class ReportingBarsComponent {
  readonly rows = input.required<readonly IndicatorLine[]>();
  width(value: number | null, row: IndicatorLine): number {
    const max = Math.max(row.target ?? 0, row.actual ?? 0);
    return value === null || max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  }
  format(value: number | null): string {
    return formatNumber(value);
  }
}
