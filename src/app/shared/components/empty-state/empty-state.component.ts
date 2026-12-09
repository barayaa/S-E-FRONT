import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
@Component({
  selector: 'binov-empty-state',
  standalone: true,
  imports: [IconComponent],
  template:
    '<span class="symbol"><binov-icon name="layers" /></span><h2>{{ title() }}</h2><p>{{ description() }}</p><ng-content />',
  styles: [
    ':host{display:flex;flex-direction:column;align-items:center;text-align:center;padding:64px 24px;background:white;border:1px solid var(--binov-border);border-radius:8px}.symbol{display:grid;place-items:center;width:56px;height:56px;background:#f1f5fc;border:1px solid #e3ebf7;border-radius:12px;color:#5079b8;font-size:24px;margin-bottom:20px}h2{font-size:20px;font-weight:600;letter-spacing:-.5px}p{max-width:420px;color:var(--binov-text-secondary);margin:10px 0 22px;line-height:1.8}',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
