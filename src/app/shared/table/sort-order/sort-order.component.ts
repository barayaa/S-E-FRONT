import { ChangeDetectionStrategy, Component, model } from '@angular/core';

/**
 * Bouton ⇅ qui inverse l'ordre du tri en cours (les derniers passent en premier).
 * Usage : <binov-sort-order [(reversed)]="reversed" />, puis inverser la liste triée.
 */
@Component({
  selector: 'binov-sort-order',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [class.on]="reversed()"
      [attr.aria-pressed]="reversed()"
      [title]="reversed() ? 'Ordre inversé : revenir à l’ordre normal' : 'Inverser l’ordre'"
      (click)="reversed.set(!reversed())"
    >
      <span [class.up]="!reversed()">↑</span><span [class.up]="reversed()">↓</span>
    </button>
  `,
  styles: `
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border: 1px solid var(--binov-border, #d9e0ea);
      border-radius: 8px;
      background: var(--binov-surface, #fff);
      font-size: 14px;
      font-weight: 700;
      color: #94a3b8;
      cursor: pointer;

      &:hover {
        border-color: #1f5fd6;
      }

      &.on {
        border-color: #1f5fd6;
        background: #eef4ff;
      }
    }

    // La flèche du sens actif est mise en valeur.
    .up {
      color: #1f5fd6;
    }
  `,
})
export class SortOrderComponent {
  readonly reversed = model(false);
}
