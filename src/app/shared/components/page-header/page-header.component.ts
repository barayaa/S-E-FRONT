import { ChangeDetectionStrategy, Component, input } from '@angular/core';
@Component({
  selector: 'binov-page-header',
  standalone: true,
  template:
    '<div>@if (eyebrow()) {<p class="eyebrow">{{ eyebrow() }}</p>}<h1>{{ title() }}</h1><p class="description">{{ description() }}</p></div><div class="actions"><ng-content /></div>',
  styles: [
    ':host{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:28px}:host>div:first-child{min-width:0}.eyebrow{text-transform:uppercase;letter-spacing:.08em;font-size:11px;font-weight:600;color:#5a6a80;margin-bottom:8px}h1{font-size:26px;font-weight:600;letter-spacing:-.02em;line-height:1.25;overflow-wrap:anywhere}.description{color:var(--binov-text-secondary);font-size:14px;margin-top:8px}.actions{display:flex;align-items:center;gap:10px;flex-shrink:0;flex-wrap:wrap;max-width:100%}@media(max-width:700px){:host{align-items:flex-start;flex-direction:column;gap:16px;margin-bottom:22px}h1{font-size:24px}}',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input('');
  readonly eyebrow = input('');
}
