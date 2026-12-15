import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { BreakdownBar } from '../../dashboard/project-dashboard.model';

/** Barres horizontales : enveloppe prévue (fond) et consommation (premier plan) par composante. */
@Component({
  selector: 'binov-breakdown-bars',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` @if (rows().length) {
      <div class="rows">
        @for (row of rows(); track row.key) {
          <div class="row">
            <div class="head">
              <span [title]="row.label">{{ row.label }}</span
              ><strong>{{ compact(row.planned) }}</strong>
            </div>
            <div class="bar">
              <i class="planned" [style.width.%]="row.share"></i>
              @if (row.spent !== null) {
                <i class="spent" [class.over]="row.over" [style.width.%]="row.spentShare"></i>
              }
            </div>
            @if (row.rate !== null) {
              <small [class.over]="row.over"
                >{{ format(row.rate) }} % consommé · {{ compact(row.spent ?? 0) }}</small
              >
            }
          </div>
        }
      </div>
      @if (hasSpent()) {
        <div class="legend">
          <span><i class="planned"></i>Budget prévu</span
          ><span><i class="spent"></i>Dépenses validées</span
          ><span><i class="over"></i>Dépassement</span>
        </div>
      }
    } @else {
      <p class="empty">Aucune répartition budgétaire disponible.</p>
    }`,
  styles: [
    `
      :host {
        display: block;
        padding: 16px 22px 18px;
      }
      .rows {
        display: flex;
        flex-direction: column;
        gap: 15px;
      }
      .head {
        display: flex;
        align-items: baseline;
        gap: 12px;
        margin-bottom: 6px;
        font-size: 12.5px;
        color: #334155;
      }
      .head span {
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-weight: 500;
      }
      .head strong {
        color: #0f1f38;
        font-variant-numeric: tabular-nums;
      }
      .bar {
        position: relative;
        height: 12px;
        border-radius: 6px;
        background: #f1f5f9;
      }
      .bar i {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        border-radius: 6px;
      }
      .bar .planned {
        background: #dbe7fb;
      }
      .bar .spent {
        background: #1f5fd6;
      }
      .bar .spent.over {
        background: #dc2626;
      }
      small {
        display: block;
        margin-top: 5px;
        font-size: 11.5px;
        color: #64748b;
        font-variant-numeric: tabular-nums;
      }
      small.over {
        color: #b91c1c;
        font-weight: 600;
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid #eef2f7;
        font-size: 11.5px;
        color: #64748b;
      }
      .legend span {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .legend i {
        width: 14px;
        height: 8px;
        border-radius: 3px;
      }
      .legend .planned {
        background: #dbe7fb;
      }
      .legend .spent {
        background: #1f5fd6;
      }
      .legend .over {
        background: #dc2626;
      }
      .empty {
        margin: 0;
        padding: 12px 0;
        font-size: 13px;
        color: #64748b;
      }
    `,
  ],
})
export class BreakdownBarsComponent {
  readonly bars = input.required<readonly BreakdownBar[]>();
  readonly limit = input(7);
  readonly hasSpent = computed(() => this.bars().some((bar) => bar.spent !== null));
  readonly rows = computed(() => {
    const bars = this.bars().slice(0, this.limit());
    const max = Math.max(1, ...bars.map((bar) => Math.max(bar.planned, bar.spent ?? 0)));
    return bars.map((bar) => {
      const rate = bar.spent !== null && bar.planned > 0 ? (bar.spent / bar.planned) * 100 : null;
      return {
        ...bar,
        rate,
        over: (rate ?? 0) > 100,
        share: (bar.planned / max) * 100,
        spentShare: Math.min(100, ((bar.spent ?? 0) / max) * 100),
      };
    });
  });
  compact(value: number): string {
    return new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 }).format(
      value,
    );
  }
  format(value: number): string {
    return new Intl.NumberFormat('fr', { maximumFractionDigits: 0 }).format(value);
  }
}
