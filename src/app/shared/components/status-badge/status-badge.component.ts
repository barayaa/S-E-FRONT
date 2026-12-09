import { ChangeDetectionStrategy, Component, input } from '@angular/core';
export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';
@Component({
  selector: 'binov-status-badge',
  standalone: true,
  template: '<span [class]="tone()"><i aria-hidden="true"></i>{{ label() }}</span>',
  styles: [
    ':host{display:inline-flex} span{display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:4px;font-size:12px;font-weight:500;white-space:nowrap} i{width:5px;height:5px;border-radius:50%;background:currentColor}.success{color:#0f6b4d;background:#e6f4ee}.warning{color:#8a5a0a;background:#fbf1de}.danger{color:#a4201f;background:#fceaea}.neutral{color:#4a5a70;background:#eaeff5}.info{color:#1c53bd;background:#e8f0fd}',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<StatusTone>('neutral');
}
