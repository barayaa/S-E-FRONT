import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
@Component({
  selector: 'binov-loading-state',
  standalone: true,
  imports: [NzSkeletonModule],
  template:
    '<div role="status" aria-live="polite"><span class="sr-only">Chargement…</span><nz-skeleton [nzActive]="true" [nzParagraph]="{ rows: 3 }" /></div>',
  styles: [
    ':host{display:block;padding:24px;background:white;border:1px solid var(--binov-border);border-radius:8px}',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingStateComponent {}
