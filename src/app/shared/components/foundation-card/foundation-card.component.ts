import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NzCardModule } from 'ng-zorro-antd/card';

/** Présentation commune sans connaissance de la session ou du métier. */
@Component({
  selector: 'binov-foundation-card',
  standalone: true,
  imports: [NzCardModule],
  templateUrl: './foundation-card.component.html',
  styleUrl: './foundation-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FoundationCardComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
