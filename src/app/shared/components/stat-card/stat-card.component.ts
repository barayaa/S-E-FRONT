import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import type { IconName } from '../icon/icon.component';
@Component({
  selector: 'binov-stat-card',
  standalone: true,
  imports: [IconComponent],
  template:
    '<div class="top"><span>{{ label() }}</span><binov-icon [name]="icon()" /></div><div class="value">{{ value() }}<span>{{ suffix() }}</span></div><p><ng-content /></p>',
  styles: [
    ':host{display:block;background:#fff;border:1px solid var(--binov-border);border-radius:8px;padding:20px 22px;box-shadow:var(--binov-shadow)}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;color:#54657b;font-size:12px;font-weight:500}.top binov-icon{color:#7d8ea5;font-size:17px}.value{font-size:32px;font-weight:650;letter-spacing:-1px;line-height:1.1;margin:16px 0 13px;font-variant-numeric:tabular-nums}.value span{font-size:14px;color:#748298;font-weight:450;letter-spacing:0;margin-left:8px}p{font-size:11px;color:var(--binov-text-secondary)}@media(max-width:600px){:host{padding:16px 14px}.top{align-items:flex-start;gap:7px}.value{font-size:28px;margin:14px 0 10px}.value span{font-size:12px}}',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly suffix = input('');
  readonly icon = input<IconName>('grid');
}
