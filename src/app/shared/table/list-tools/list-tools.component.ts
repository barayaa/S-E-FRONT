import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import type { PagerState } from '../paginate';
import { PageSizeComponent } from '../page-size/page-size.component';
import { SortOrderComponent } from '../sort-order/sort-order.component';

/**
 * Outils d'un tableau à poser juste après sa barre de recherche, sur la même ligne :
 * bouton ⇅ (inverse l'ordre) et « Lignes par page ».
 * Usage : <binov-list-tools [pager]="pager" [(reversed)]="reversed" />
 * [sortable]="false" masque le ⇅ (liste triée par le serveur).
 */
@Component({
  selector: 'binov-list-tools',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SortOrderComponent, PageSizeComponent],
  template: `
    @if (sortable()) {
      <binov-sort-order [(reversed)]="reversed" />
    }
    <binov-page-size [pager]="pager()" [inline]="true" />
  `,
  styles: `
    // Calé en bas à droite : s'aligne sur le champ de recherche même s'il a un libellé au-dessus.
    :host {
      display: flex;
      align-items: center;
      align-self: end;
      gap: 8px;
      margin-left: auto;
    }
  `,
})
export class ListToolsComponent {
  readonly pager = input.required<PagerState>();
  readonly reversed = model(false);
  readonly sortable = input(true);
}
