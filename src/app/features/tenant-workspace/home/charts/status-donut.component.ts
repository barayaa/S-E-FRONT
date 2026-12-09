import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface StatusSlice {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly color: string;
}

/** Donut de répartition avec légende chiffrée et pourcentages. */
@Component({
  selector: 'binov-status-donut',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <svg viewBox="0 0 160 160" role="img" [attr.aria-label]="description()">
      <circle cx="80" cy="80" r="62" class="track" />
      @for (arc of arcs(); track arc.key) {
        <circle
          cx="80"
          cy="80"
          r="62"
          class="arc"
          [attr.stroke]="arc.color"
          [attr.stroke-dasharray]="arc.dash"
          [attr.stroke-dashoffset]="arc.offset"
          transform="rotate(-90 80 80)"
        >
          <title>{{ arc.label }} : {{ arc.value }}</title>
        </circle>
      }
      <text x="80" y="76" class="total">{{ total() }}</text>
      <text x="80" y="98" class="caption">{{ caption() }}</text>
    </svg>
    <ul>
      @for (slice of slices(); track slice.key) {
        <li>
          <i [style.background]="slice.color"></i><span>{{ slice.label }}</span
          ><strong>{{ slice.value }}</strong
          ><small>{{ share(slice.value) }}</small>
        </li>
      }
    </ul>`,
  styles: [
    `
      :host {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 20px;
        padding: 16px 18px;
      }
      svg {
        width: 140px;
        height: 140px;
        flex-shrink: 0;
      }
      .track {
        fill: none;
        stroke: #eef2f8;
        stroke-width: 20;
      }
      .arc {
        fill: none;
        stroke-width: 20;
        transition: stroke-dasharray 0.5s ease;
      }
      .total {
        font-size: 34px;
        font-weight: 700;
        fill: #0f1f38;
        text-anchor: middle;
        font-variant-numeric: tabular-nums;
      }
      .caption {
        font-size: 11px;
        fill: #64748b;
        text-anchor: middle;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 11px;
        flex: 1;
        min-width: 0;
      }
      li {
        display: grid;
        grid-template-columns: 12px 1fr auto 46px;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        color: #334155;
      }
      li i {
        width: 12px;
        height: 12px;
        border-radius: 4px;
      }
      li strong {
        font-weight: 700;
        color: #0f1f38;
        font-variant-numeric: tabular-nums;
      }
      li small {
        text-align: right;
        color: #64748b;
        font-variant-numeric: tabular-nums;
      }
      @media (max-width: 560px) {
        :host {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class StatusDonutComponent {
  readonly slices = input.required<readonly StatusSlice[]>();
  readonly caption = input('total');
  readonly total = computed(() => this.slices().reduce((sum, item) => sum + item.value, 0));
  readonly arcs = computed(() => {
    const length = 2 * Math.PI * 62;
    const total = this.total();
    let cursor = 0;
    return total
      ? this.slices()
          .filter((item) => item.value > 0)
          .map((item) => {
            const part = (item.value / total) * length;
            const arc = { ...item, dash: `${Math.max(0, part - 2)} ${length}`, offset: -cursor };
            cursor += part;
            return arc;
          })
      : [];
  });
  readonly description = computed(() =>
    this.slices()
      .map((item) => `${item.label} ${item.value}`)
      .join(', '),
  );
  share(value: number): string {
    const total = this.total();
    return total ? `${Math.round((value / total) * 100)} %` : '—';
  }
}
