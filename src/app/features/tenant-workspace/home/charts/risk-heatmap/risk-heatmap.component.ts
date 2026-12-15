import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RiskView } from '../../dashboard/project-dashboard.model';

/** Matrice probabilité × impact (1–5) ; seuils de couleur alignés sur le backend M9 (≥16, 10–15, 5–9, ≤4). */
@Component({
  selector: 'binov-risk-heatmap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="wrap">
    <div class="matrix" role="table" aria-label="Matrice des risques">
      <span class="axis-y">Probabilité</span>
      @for (row of grid(); track row.probability) {
        <span class="lbl">{{ row.probability }}</span>
        @for (cell of row.cells; track cell.impact) {
          <span
            class="cell"
            [class]="'cell ' + cell.level"
            [class.empty]="!cell.count"
            [title]="
              'Probabilité ' + row.probability + ' × impact ' + cell.impact + ' : ' + cell.count
            "
            >{{ cell.count || '' }}</span
          >
        }
      }
      <span></span>
      @for (impact of scale; track impact) {
        <span class="lbl">{{ impact }}</span>
      }
      <span class="axis-x">Impact</span>
    </div>
    <ul class="summary">
      <li class="critical">
        <strong>{{ risks().critical }}</strong
        ><span>Critiques</span>
      </li>
      <li class="high">
        <strong>{{ risks().high }}</strong
        ><span>Élevés</span>
      </li>
      <li class="medium">
        <strong>{{ risks().medium }}</strong
        ><span>Moyens</span>
      </li>
      <li class="low">
        <strong>{{ risks().low }}</strong
        ><span>Faibles</span>
      </li>
    </ul>
  </div>`,
  styles: [
    `
      :host {
        display: block;
        padding: 16px 22px 20px;
      }
      .wrap {
        display: flex;
        gap: 22px;
        align-items: center;
        flex-wrap: wrap;
      }
      .matrix {
        display: grid;
        grid-template-columns: 22px repeat(5, 34px);
        grid-auto-rows: 34px;
        gap: 4px;
        position: relative;
        padding-left: 16px;
      }
      .axis-y {
        position: absolute;
        left: -14px;
        top: 50%;
        transform: rotate(-90deg) translateX(50%);
        transform-origin: left top;
        font-size: 10.5px;
        color: #64748b;
        font-weight: 600;
        white-space: nowrap;
      }
      .axis-x {
        grid-column: 2/-1;
        text-align: center;
        font-size: 10.5px;
        color: #64748b;
        font-weight: 600;
        line-height: 1;
      }
      .lbl {
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        color: #94a3b8;
      }
      .cell {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 7px;
        font-size: 13px;
        font-weight: 700;
        color: #fff;
      }
      .cell.low {
        background: #22c55e;
      }
      .cell.medium {
        background: #eab308;
      }
      .cell.high {
        background: #f97316;
      }
      .cell.critical {
        background: #dc2626;
      }
      .cell.empty {
        opacity: 0.18;
      }
      .summary {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(2, minmax(82px, 1fr));
        gap: 10px;
        flex: 1;
      }
      .summary li {
        padding: 10px 12px;
        border-radius: 9px;
        background: #f8fafc;
        border-left: 4px solid;
      }
      .summary strong {
        display: block;
        font-size: 22px;
        font-weight: 700;
        color: #0f1f38;
        line-height: 1.1;
      }
      .summary span {
        font-size: 11.5px;
        color: #64748b;
      }
      .summary .critical {
        border-color: #dc2626;
      }
      .summary .high {
        border-color: #f97316;
      }
      .summary .medium {
        border-color: #eab308;
      }
      .summary .low {
        border-color: #22c55e;
      }
    `,
  ],
})
export class RiskHeatmapComponent {
  readonly risks = input.required<RiskView>();
  readonly scale = [1, 2, 3, 4, 5];
  readonly grid = computed(() =>
    [5, 4, 3, 2, 1].map((probability) => ({
      probability,
      cells: this.scale.map((impact) => {
        const score = probability * impact;
        return {
          impact,
          count: this.risks()
            .heatmap.filter((cell) => cell.probability === probability && cell.impact === impact)
            .reduce((sum, cell) => sum + cell.count, 0),
          level: score >= 16 ? 'critical' : score >= 10 ? 'high' : score >= 5 ? 'medium' : 'low',
        };
      }),
    })),
  );
}
