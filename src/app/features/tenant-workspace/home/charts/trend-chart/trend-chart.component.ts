import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { SeriesTone, TrendView } from '../../dashboard/project-dashboard.model';

const W = 720;
const H = 260;
const PAD = { top: 16, right: 18, bottom: 30, left: 64 };
const COLORS: Record<SeriesTone, string> = {
  primary: '#1f5fd6',
  success: '#16a34a',
  warning: '#d97706',
  muted: '#94a3b8',
};
const MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];
const monthLabel = (period: string): string => {
  const [year, month] = period.split('-');
  return month ? `${MONTHS[Number(month) - 1] ?? month} ${year?.slice(2)}` : period;
};

/** Courbe temporelle multi-séries (cumul prévu / réalisé), repère du mois courant et info-bulle. */
@Component({
  selector: 'binov-trend-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` @if (geometry(); as g) {
      <div class="legend">
        @for (line of g.lines; track line.key) {
          <span
            ><i [class.dashed]="line.dashed" [style.border-color]="line.color"></i>{{ line.label }}
            @if (line.last !== null) {
              <strong>{{ compact(line.last) }}</strong>
            }
          </span>
        }
      </div>
      <div class="frame" (pointerleave)="hover.set(null)">
        <svg
          [attr.viewBox]="'0 0 ' + width + ' ' + height"
          role="img"
          [attr.aria-label]="view().title"
          (pointermove)="track($event, g.periods.length)"
        >
          <defs>
            @for (line of g.lines; track line.key) {
              <linearGradient [attr.id]="'fill-' + line.key" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" [attr.stop-color]="line.color" stop-opacity=".22" />
                <stop offset="1" [attr.stop-color]="line.color" stop-opacity="0" />
              </linearGradient>
            }
          </defs>
          @for (tick of g.ticks; track tick.y) {
            <line
              class="grid"
              [attr.x1]="pad.left"
              [attr.x2]="width - pad.right"
              [attr.y1]="tick.y"
              [attr.y2]="tick.y"
            />
            <text class="tick" [attr.x]="pad.left - 10" [attr.y]="tick.y + 4">
              {{ tick.label }}
            </text>
          }
          @for (label of g.xLabels; track label.x) {
            <text class="xlabel" [attr.x]="label.x" [attr.y]="height - 8">{{ label.text }}</text>
          }
          @if (g.todayX !== null) {
            <line
              class="today"
              [attr.x1]="g.todayX"
              [attr.x2]="g.todayX"
              [attr.y1]="pad.top"
              [attr.y2]="height - pad.bottom"
            />
            <text class="today-label" [attr.x]="g.todayX + 5" [attr.y]="pad.top + 10">
              Aujourd’hui
            </text>
          }
          @for (line of g.lines; track line.key) {
            @if (!line.dashed) {
              <path [attr.d]="line.area" [attr.fill]="'url(#fill-' + line.key + ')'" />
            }
            <path
              [attr.d]="line.path"
              class="line"
              [class.dashed]="line.dashed"
              [attr.stroke]="line.color"
            />
          }
          @if (hover() !== null) {
            <line
              class="cursor"
              [attr.x1]="g.x(hover()!)"
              [attr.x2]="g.x(hover()!)"
              [attr.y1]="pad.top"
              [attr.y2]="height - pad.bottom"
            />
            @for (line of g.lines; track line.key) {
              @if (line.values[hover()!] !== undefined) {
                <circle
                  class="dot"
                  [attr.cx]="g.x(hover()!)"
                  [attr.cy]="g.y(line.values[hover()!]!)"
                  r="4.5"
                  [attr.fill]="line.color"
                />
              }
            }
          }
        </svg>
        @if (hover() !== null) {
          <div
            class="tip"
            [style.left.%]="(g.x(hover()!) / width) * 100"
            [class.flip]="g.x(hover()!) > width * 0.7"
          >
            <strong>{{ label(g.periods[hover()!]!) }}</strong>
            @for (line of g.lines; track line.key) {
              @if (line.values[hover()!] !== undefined) {
                <span
                  ><i [style.background]="line.color"></i>{{ line.label
                  }}<b>{{ full(line.values[hover()!]!) }}</b></span
                >
              }
            }
          </div>
        }
      </div>
    } @else {
      <p class="empty">Pas encore assez de données pour tracer une tendance.</p>
    }`,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        min-height: 0;
        padding: 12px 18px 14px;
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 22px;
        margin-bottom: 8px;
        font-size: 12px;
        color: #475569;
      }
      .legend span {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .legend i {
        width: 20px;
        border-top: 3px solid;
        border-radius: 2px;
      }
      .legend i.dashed {
        border-top-style: dashed;
      }
      .legend strong {
        color: #0f1f38;
        font-variant-numeric: tabular-nums;
      }
      .frame {
        position: relative;
        flex: 1;
        min-height: 0;
      }
      svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
        touch-action: none;
      }
      .grid {
        stroke: #eef2f7;
      }
      .tick,
      .xlabel {
        font-size: 11px;
        fill: #8392a7;
        font-variant-numeric: tabular-nums;
      }
      .tick {
        text-anchor: end;
      }
      .xlabel {
        text-anchor: middle;
      }
      .line {
        fill: none;
        stroke-width: 2.75;
        stroke-linejoin: round;
        stroke-linecap: round;
      }
      .line.dashed {
        stroke-dasharray: 6 6;
        stroke-width: 2.25;
      }
      .today {
        stroke: #dc2626;
        stroke-width: 1.5;
        stroke-dasharray: 3 4;
      }
      .today-label {
        font-size: 10.5px;
        fill: #dc2626;
        font-weight: 600;
      }
      .cursor {
        stroke: #94a3b8;
        stroke-width: 1;
      }
      .dot {
        stroke: #fff;
        stroke-width: 2;
      }
      .tip {
        position: absolute;
        top: 6px;
        transform: translateX(12px);
        min-width: 190px;
        padding: 10px 12px;
        border-radius: 9px;
        background: #0f1f38;
        color: #e2e8f0;
        font-size: 12px;
        box-shadow: 0 10px 24px #0f1f3833;
        pointer-events: none;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .tip.flip {
        transform: translateX(calc(-100% - 12px));
      }
      .tip strong {
        color: #fff;
        font-size: 12.5px;
        text-transform: capitalize;
      }
      .tip span {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .tip i {
        width: 8px;
        height: 8px;
        border-radius: 50%;
      }
      .tip b {
        margin-left: auto;
        color: #fff;
        font-variant-numeric: tabular-nums;
        padding-left: 12px;
      }
      .empty {
        margin: 0;
        padding: 28px 0;
        color: #64748b;
        font-size: 13px;
      }
    `,
  ],
})
export class TrendChartComponent {
  readonly view = input.required<TrendView>();
  readonly width = W;
  readonly height = H;
  readonly pad = PAD;
  readonly hover = signal<number | null>(null);
  readonly geometry = computed(() => {
    const view = this.view();
    const periods = [
      ...new Set(view.lines.flatMap((line) => line.points.map((point) => point.period))),
    ].sort();
    if (periods.length < 2) return null;
    const max = Math.max(
      1,
      ...view.lines.flatMap((line) => line.points.map((point) => point.value)),
    );
    const top = this.niceMax(max);
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    const x = (index: number): number => PAD.left + (index / (periods.length - 1)) * innerW;
    const y = (value: number): number => PAD.top + innerH - (value / top) * innerH;
    const lines = view.lines.map((line) => {
      const byPeriod = new Map(line.points.map((point) => [point.period, point.value]));
      const values = periods.map((period) => byPeriod.get(period));
      const coords = values
        .map((value, index) => (value === undefined ? null : ([x(index), y(value)] as const)))
        .filter((item): item is readonly [number, number] => item !== null);
      const path = coords
        .map(([px, py], index) => `${index ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`)
        .join(' ');
      const area = coords.length
        ? `${path} L${coords.at(-1)![0].toFixed(1)},${y(0)} L${coords[0]![0].toFixed(1)},${y(0)} Z`
        : '';
      const defined = values.filter((value): value is number => value !== undefined);
      return {
        key: line.key,
        label: line.label,
        dashed: !!line.dashed,
        color: COLORS[line.tone],
        path,
        area,
        values,
        last: defined.at(-1) ?? null,
      };
    });
    const step = Math.max(1, Math.ceil(periods.length / 8));
    const xLabels = periods
      .map((period, index) => ({ x: x(index), text: monthLabel(period), index }))
      .filter((item) => item.index % step === 0 || item.index === periods.length - 1);
    const todayIndex = periods.indexOf(view.todayPeriod);
    return {
      periods,
      lines,
      x,
      y,
      xLabels,
      todayX: todayIndex >= 0 ? x(todayIndex) : null,
      ticks: [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
        y: y(top * ratio),
        label: this.compact(top * ratio),
      })),
    };
  });
  track(event: PointerEvent, count: number): void {
    const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
    if (!rect.width) return;
    const ratio =
      (((event.clientX - rect.left) / rect.width) * W - PAD.left) / (W - PAD.left - PAD.right);
    this.hover.set(Math.min(count - 1, Math.max(0, Math.round(ratio * (count - 1)))));
  }
  label(period: string): string {
    return monthLabel(period);
  }
  compact(value: number): string {
    return new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 }).format(
      value,
    );
  }
  full(value: number): string {
    const view = this.view();
    if (view.unit === 'currency' && view.currency) {
      try {
        return new Intl.NumberFormat('fr', {
          style: 'currency',
          currency: view.currency,
          maximumFractionDigits: 0,
        }).format(value);
      } catch {
        /* devise non ISO */
      }
    }
    return new Intl.NumberFormat('fr', { maximumFractionDigits: 0 }).format(value);
  }
  private niceMax(value: number): number {
    const power = 10 ** Math.floor(Math.log10(value));
    const scaled = value / power;
    return (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 2.5 ? 2.5 : scaled <= 5 ? 5 : 10) * power;
  }
}
