import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { FoundationCardComponent } from '../foundation-card/foundation-card.component';

@Component({
  selector: 'binov-welcome',
  standalone: true,
  imports: [FoundationCardComponent, RouterLink, NzButtonModule],
  templateUrl: './welcome.component.html',
  styleUrl: './welcome.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomeComponent {}
