import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import type { DossierIndicator } from '../component-synthesis/component-dossier.model';
import { count, pct, width } from '../synthesis-data';

/**
 * Indicateurs du cadre logique rattachés aux activités de la composante :
 * valeur de référence, cible, réalisé validé et taux d'atteinte.
 */
@Component({
  selector: 'binov-dossier-indicators',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablePagerComponent, PageSizeComponent],
  templateUrl: './dossier-indicators.component.html',
  styleUrl: './dossier-indicators.scss',
})
export class DossierIndicatorsComponent {
  readonly indicators = input.required<readonly DossierIndicator[]>();

  readonly count = count;
  readonly pct = pct;
  readonly width = width;

  readonly pager = paginate(() => this.indicators());
}
