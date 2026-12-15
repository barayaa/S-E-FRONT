import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PAGE_SIZES, type PagerState } from '../paginate';

/**
 * Choix du nombre de lignes par page, placé au-dessus du tableau ou, avec [inline]="true",
 * dans la barre de recherche du tableau (le pied garde la position
 * et les pages). Masqué, comme le pied, tant que la liste tient sur la plus petite page.
 */
@Component({
  selector: 'binov-page-size',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.inline]': 'inline()' },
  template: `
    @if (pager().total() > minSize) {
      <label class="page-size" [class.inline]="inline()">
        Lignes par page
        <select [value]="pager().size()" (change)="changeSize($event)">
          @for (size of sizes; track size) {
            <option [value]="size" [selected]="size === pager().size()">{{ size }}</option>
          }
        </select>
      </label>
    }
  `,
  styles: `
    :host {
      display: flex;
      justify-content: flex-end;
      grid-column: 1 / -1;
    }

    // Dans une barre d'outils : ne prend que sa place.
    :host(.inline) {
      grid-column: auto;
    }

    .page-size {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 16px;
      font-size: 12.5px;
      color: var(--binov-text-secondary, #64748b);

      &.inline {
        padding: 0;
        white-space: nowrap;
      }

      select {
        height: 30px;
        padding: 0 6px;
        border: 1px solid var(--binov-border, #d9e0ea);
        border-radius: 6px;
        background: var(--binov-surface, #fff);
        font-size: 12.5px;
      }
    }
  `,
})
export class PageSizeComponent {
  readonly pager = input.required<PagerState>();
  /** Dans une barre d'outils (à côté de la recherche) : sans marge propre. */
  readonly inline = input(false);

  readonly sizes = PAGE_SIZES;
  readonly minSize = PAGE_SIZES[0] ?? 10;

  changeSize(event: Event): void {
    this.pager().setSize(Number((event.target as HTMLSelectElement).value));
  }
}
