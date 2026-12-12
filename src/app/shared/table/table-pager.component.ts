import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { PAGE_SIZES, type PagerState } from './paginate';

/**
 * Pied de tableau : position (« 21–40 sur 134 »), nombre de lignes par page et pages.
 * Masqué tant que la liste tient sur la plus petite page.
 */
@Component({
  selector: 'binov-table-pager',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzPaginationModule],
  template: `
    @if (pager().total() > minSize) {
      <nav class="table-pager" aria-label="Pagination du tableau">
        <span class="position">
          <strong>{{ from() }}–{{ to() }}</strong> sur {{ pager().total() }}
        </span>
        <label class="size">
          Lignes par page
          <select [value]="pager().size()" (change)="changeSize($event)">
            @for (size of sizes; track size) {
              <option [value]="size" [selected]="size === pager().size()">{{ size }}</option>
            }
          </select>
        </label>
        <nz-pagination
          nzSize="small"
          [nzPageIndex]="pager().page()"
          [nzPageSize]="pager().size()"
          [nzTotal]="pager().total()"
          (nzPageIndexChange)="pager().setPage($event)"
        />
      </nav>
    }
  `,
  styles: `
    :host {
      display: block;
      grid-column: 1 / -1;
    }

    .table-pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 18px;
      padding: 8px 16px;
      border-top: 1px solid var(--binov-border, #e2e8f0);
      font-size: 12.5px;
      color: var(--binov-text-secondary, #64748b);
    }

    .position strong {
      color: var(--binov-text, #0f1f38);
      font-variant-numeric: tabular-nums;
    }

    .size {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-left: auto;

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
export class TablePagerComponent {
  readonly pager = input.required<PagerState>();

  readonly sizes = PAGE_SIZES;
  readonly minSize = PAGE_SIZES[0] ?? 10;

  readonly from = computed(() => {
    const pager = this.pager();
    return pager.total() === 0 ? 0 : (pager.page() - 1) * pager.size() + 1;
  });

  readonly to = computed(() => {
    const pager = this.pager();
    return Math.min(pager.page() * pager.size(), pager.total());
  });

  changeSize(event: Event): void {
    this.pager().setSize(Number((event.target as HTMLSelectElement).value));
  }
}
