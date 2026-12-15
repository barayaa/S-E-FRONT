import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { IndicatorPoint } from '../dashboard/project-dashboard.model';

type Band = 'reached' | 'good' | 'watch' | 'critical' | 'none';
const band = (rate: number | null): Band =>
  rate === null
    ? 'none'
    : rate >= 100
      ? 'reached'
      : rate >= 75
        ? 'good'
        : rate >= 50
          ? 'watch'
          : 'critical';

/** Atteinte des cibles : synthèse par niveau de performance et barres « bullet » par indicateur. */
@Component({
  selector: 'binov-indicator-achievement-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (bars().length) {
      <div class="bands">
        <span class="reached"
          ><strong>{{ counts().reached }}</strong
          >Cible atteinte</span
        >
        <span class="good"
          ><strong>{{ counts().good }}</strong
          >En bonne voie ≥ 75 %</span
        >
        <span class="watch"
          ><strong>{{ counts().watch }}</strong
          >À surveiller 50–75 %</span
        >
        <span class="critical"
          ><strong>{{ counts().critical }}</strong
          >Critique &lt; 50 %</span
        >
        <span class="none"
          ><strong>{{ counts().none }}</strong
          >Sans mesure</span
        >
      </div>
      <div class="chart" role="img" [attr.aria-label]="description()">
        <div class="scale">
          <span></span
          ><span class="ticks"
            ><i style="left:0">0</i><i style="left:50%">50 %</i><i style="left:75%">75 %</i
            ><i style="left:100%">100 %</i></span
          ><span></span>
        </div>
        @for (bar of bars(); track bar.id) {
          <div class="row">
            <span class="label"
              ><small>{{ bar.code }}</small
              ><strong [title]="bar.title">{{ bar.title }}</strong></span
            >
            <span class="track" aria-hidden="true"
              ><em></em><i [class]="bar.band" [style.width.%]="width(bar.rate)"></i
            ></span>
            <span class="value" [class]="'value ' + bar.band"
              >{{
                bar.rate === null
                  ? bar.hasData
                    ? 'n.c.'
                    : 'Aucune mesure'
                  : format(bar.rate) + ' %'
              }}
              @if (bar.rate !== null && bar.target !== null) {
                <small>{{ format(bar.realised ?? 0) }} / {{ format(bar.target) }}</small>
              }
            </span>
          </div>
        }
      </div>
    } @else {
      <p class="empty">Aucun indicateur à représenter pour ce projet.</p>
    }`,
  styles: [
    `
      :host {
        display: block;
      }
      .bands {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 10px;
        padding: 16px 22px 4px;
      }
      .bands span {
        display: flex;
        flex-direction: column;
        padding: 9px 12px;
        border-radius: 9px;
        background: #f8fafc;
        border-top: 3px solid;
        font-size: 11px;
        color: #64748b;
        line-height: 1.3;
      }
      .bands strong {
        font-size: 20px;
        color: #0f1f38;
        font-weight: 700;
        margin-bottom: 2px;
      }
      .bands .reached {
        border-color: #16a34a;
      }
      .bands .good {
        border-color: #1f5fd6;
      }
      .bands .watch {
        border-color: #d97706;
      }
      .bands .critical {
        border-color: #dc2626;
      }
      .bands .none {
        border-color: #cbd5e1;
      }
      .chart {
        display: flex;
        flex-direction: column;
        gap: 13px;
        padding: 14px 22px 20px;
      }
      .scale,
      .row {
        display: grid;
        grid-template-columns: minmax(150px, 1.2fr) minmax(140px, 2fr) 112px;
        gap: 16px;
        align-items: center;
      }
      .ticks {
        position: relative;
        height: 14px;
        font-size: 10px;
        color: #94a3b8;
      }
      .ticks i {
        position: absolute;
        font-style: normal;
        transform: translateX(-50%);
      }
      .ticks i:first-child {
        transform: none;
      }
      .ticks i:last-child {
        transform: translateX(-100%);
      }
      .label {
        min-width: 0;
      }
      .label small {
        display: block;
        font-size: 11px;
        color: #64748b;
        font-weight: 600;
      }
      .label strong {
        display: block;
        font-size: 13px;
        font-weight: 500;
        color: #1e293b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .track {
        position: relative;
        height: 14px;
        border-radius: 7px;
        background: #f1f5f9;
      }
      .track em {
        position: absolute;
        right: -1px;
        top: -4px;
        bottom: -4px;
        width: 2px;
        background: #0f1f38;
      }
      .track i {
        position: absolute;
        left: 0;
        top: 3px;
        bottom: 3px;
        border-radius: 4px;
        min-width: 3px;
        transition: width 0.6s ease;
      }
      .track i.reached {
        background: #16a34a;
      }
      .track i.good {
        background: #1f5fd6;
      }
      .track i.watch {
        background: #d97706;
      }
      .track i.critical {
        background: #dc2626;
      }
      .track i.none {
        background: #cbd5e1;
      }
      .value {
        text-align: right;
        font-size: 13.5px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: #0f1f38;
      }
      .value.reached {
        color: #15803d;
      }
      .value.critical {
        color: #b91c1c;
      }
      .value.watch {
        color: #b45309;
      }
      .value.none {
        font-size: 11.5px;
        font-weight: 500;
        color: #94a3b8;
      }
      .value small {
        display: block;
        font-size: 10.5px;
        font-weight: 500;
        color: #64748b;
      }
      .empty {
        margin: 0;
        padding: 26px 22px;
        color: #64748b;
        font-size: 13px;
      }
      @media (max-width: 760px) {
        .bands {
          grid-template-columns: repeat(2, 1fr);
        }
        .scale {
          display: none;
        }
        .row {
          grid-template-columns: 1fr auto;
          gap: 6px 12px;
        }
        .track {
          grid-column: 1/-1;
          grid-row: 2;
        }
      }
    `,
  ],
})
export class IndicatorAchievementChartComponent {
  readonly indicators = input.required<readonly IndicatorPoint[]>();
  readonly limit = input(8);
  readonly all = computed(() =>
    this.indicators().map((item) => ({
      ...item,
      band: item.hasData || item.rate !== null ? band(item.rate) : ('none' as Band),
    })),
  );
  readonly counts = computed(() => {
    const out: Record<Band, number> = { reached: 0, good: 0, watch: 0, critical: 0, none: 0 };
    for (const item of this.all()) out[item.band]++;
    return out;
  });
  readonly bars = computed(() =>
    [...this.all()].sort((a, b) => (a.rate ?? 999) - (b.rate ?? 999)).slice(0, this.limit()),
  );
  readonly description = computed(() =>
    this.bars()
      .map(
        (bar) =>
          `${bar.code} : ${bar.rate === null ? 'non calculable' : this.format(bar.rate) + ' %'}`,
      )
      .join(', '),
  );
  width(value: number | null): number {
    return value === null ? 0 : Math.min(100, Math.max(0, value));
  }
  format(value: number): string {
    return new Intl.NumberFormat('fr', { maximumFractionDigits: 0 }).format(value);
  }
}
