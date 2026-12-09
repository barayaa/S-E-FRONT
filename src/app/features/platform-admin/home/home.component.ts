import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FoundationCardComponent } from '../../../shared/components/foundation-card/foundation-card.component';

@Component({
  selector: 'binov-platform-admin-home',
  standalone: true,
  imports: [FoundationCardComponent],
  template:
    '<binov-foundation-card title="Administration BINOV" description="Fondations de la console d’administration centrale." />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {}
