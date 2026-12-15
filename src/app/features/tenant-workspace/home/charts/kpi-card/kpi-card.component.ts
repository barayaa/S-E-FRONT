import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent, type IconName } from '../../../../../shared/components/icon/icon.component';

export type KpiTone = 'primary' | 'success' | 'warning' | 'danger' | 'violet' | 'teal';
const PALETTE: Record<KpiTone, { main: string; soft: string; ink: string }> = {
  primary: { main: '#1f5fd6', soft: '#e8f0fe', ink: '#1846a3' },
  success: { main: '#16a34a', soft: '#e7f7ed', ink: '#166534' },
  warning: { main: '#e08a0b', soft: '#fdf3e1', ink: '#92400e' },
  danger: { main: '#dc2626', soft: '#fdeaea', ink: '#991b1b' },
  violet: { main: '#7c3aed', soft: '#f1eafe', ink: '#5b21b6' },
  teal: { main: '#0d9488', soft: '#e3f6f4', ink: '#115e59' },
};

/** Carte indicateur : icône teintée, valeur forte, mini-jauge facultative et repère de temps. */
@Component({
  selector: 'binov-kpi-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  host: {
    '[style.--main]': 'colors().main',
    '[style.--soft]': 'colors().soft',
    '[style.--ink]': 'colors().ink',
  },
  template: ` <a class="card" [routerLink]="link()" [class.static]="!link()">
    <div class="top">
      <span class="icon"><binov-icon [name]="icon()" /></span
      ><span class="label">{{ label() }}</span>
    </div>
    <div class="body">
      <div class="figure">
        <strong>{{ value() }}</strong>
        @if (unit()) {
          <em>{{ unit() }}</em>
        }
      </div>
      @if (ring() !== null) {
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="18" class="track" />
          <circle
            cx="22"
            cy="22"
            r="18"
            class="arc"
            [attr.stroke-dasharray]="dash()"
            transform="rotate(-90 22 22)"
          />
          @if (marker() !== null) {
            <line
              x1="22"
              y1="1"
              x2="22"
              y2="8"
              class="marker"
              [attr.transform]="'rotate(' + marker()! * 3.6 + ' 22 22)'"
            />
          }
        </svg>
      }
    </div>
    <small>{{ caption() }}</small>
  </a>`,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }
      .card {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 8px;
        height: 100%;
        padding: 14px 16px 13px;
        border-radius: 12px;
        background: #fff;
        border: 1px solid #e3e8f0;
        color: inherit;
        overflow: hidden;
        box-shadow:
          0 1px 2px #0f1f380a,
          0 6px 20px -8px #0f1f381f;
        transition:
          transform 0.15s ease,
          box-shadow 0.15s ease,
          border-color 0.15s ease;
      }
      .card::before {
        content: '';
        position: absolute;
        inset: 0 0 auto;
        height: 3px;
        background: var(--main);
      }
      .card:not(.static):hover {
        transform: translateY(-2px);
        border-color: var(--main);
        box-shadow: 0 12px 24px -14px var(--main);
        color: inherit;
      }
      .top {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
      }
      .icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border-radius: 8px;
        background: var(--soft);
        color: var(--main);
        font-size: 16px;
        flex-shrink: 0;
      }
      .label {
        font-size: 12.5px;
        font-weight: 600;
        color: #475569;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .body {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .figure {
        display: flex;
        align-items: baseline;
        gap: 4px;
        min-width: 0;
      }
      .figure strong {
        font-size: 26px;
        font-weight: 750;
        letter-spacing: -0.02em;
        line-height: 1.05;
        color: var(--ink);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .figure em {
        font-style: normal;
        font-size: 13px;
        font-weight: 650;
        color: var(--ink);
        opacity: 0.75;
      }
      svg {
        width: 46px;
        height: 46px;
        flex-shrink: 0;
      }
      .track {
        fill: none;
        stroke: var(--soft);
        stroke-width: 6;
      }
      .arc {
        fill: none;
        stroke: var(--main);
        stroke-width: 6;
        stroke-linecap: round;
        transition: stroke-dasharray 0.6s ease;
      }
      .marker {
        stroke: #0f1f38;
        stroke-width: 2;
        stroke-linecap: round;
      }
      small {
        font-size: 11.5px;
        line-height: 1.4;
        color: #64748b;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
      }
    `,
  ],
})
export class KpiCardComponent {
  readonly icon = input.required<IconName>();
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly unit = input('');
  readonly caption = input('');
  readonly tone = input<KpiTone>('primary');
  /** Pourcentage 0–100 affiché en mini-jauge ; `null` pour une carte sans jauge. */
  readonly ring = input<number | null>(null);
  readonly marker = input<number | null>(null);
  readonly link = input<string | null>(null);
  readonly colors = computed(() => PALETTE[this.tone()]);
  readonly dash = computed(() => {
    const length = 2 * Math.PI * 18;
    return `${(length * Math.min(100, Math.max(0, this.ring() ?? 0))) / 100} ${length}`;
  });
}
