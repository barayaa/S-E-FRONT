import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
export interface DonutSegment {
  readonly label: string;
  readonly value: number;
  readonly color: string;
}
@Component({
  selector: 'binov-donut',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 42 42" role="img" [attr.aria-label]="description()">
    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#e6ebf2" stroke-width="5" />
    @for (arc of arcs(); track arc.label) {
      <circle
        cx="21"
        cy="21"
        r="15.915"
        fill="none"
        [attr.stroke]="arc.color"
        stroke-width="5"
        [attr.stroke-dasharray]="arc.dash"
        [attr.stroke-dashoffset]="arc.offset"
        transform="rotate(-90 21 21)"
      />
    }
    <text x="21" y="22" text-anchor="middle" font-size="8" font-weight="600" fill="#14253d">
      {{ total() }}
    </text>
    <text x="21" y="27.5" text-anchor="middle" font-size="3" fill="#5a6a80">{{ caption() }}</text>
  </svg>`,
  styles: [':host{display:block;width:150px;height:150px}svg{width:100%;height:100%}'],
})
export class DonutChartComponent {
  readonly segments = input.required<readonly DonutSegment[]>();
  readonly caption = input('');
  readonly total = computed(() => this.segments().reduce((sum, item) => sum + item.value, 0));
  readonly description = computed(
    () =>
      this.segments()
        .map((item) => `${item.label} : ${item.value}`)
        .join(', ') || 'Aucune donnée',
  );
  readonly arcs = computed(() => {
    let cumulative = 0;
    const total = this.total();
    return total
      ? this.segments()
          .filter((item) => item.value > 0)
          .map((item) => {
            const share = (item.value / total) * 100;
            const arc = {
              label: item.label,
              color: item.color,
              dash: `${share} ${100 - share}`,
              offset: -cumulative,
            };
            cumulative += share;
            return arc;
          })
      : [];
  });
}
