import { ChangeDetectionStrategy, Component, computed, model } from '@angular/core';
import { IMPACT_LABELS, PROBABILITY_LABELS, SEVERITIES, severityOf } from '../risk-api.model';

/** Notation d'un risque : probabilité et impact de 1 à 5, avec le score obtenu en direct. */
@Component({
  selector: 'binov-risk-score-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="scale" role="radiogroup" aria-label="Probabilité">
      <span class="scale-label">Probabilité <small>— est-ce que ça peut arriver ?</small></span>
      <div class="options">
        @for (label of probabilityLabels; track $index) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="probability() === $index + 1"
            [class.on]="probability() === $index + 1"
            (click)="probability.set($index + 1)"
          >
            <strong>{{ $index + 1 }}</strong>
            <small>{{ label }}</small>
          </button>
        }
      </div>
    </div>

    <div class="scale" role="radiogroup" aria-label="Impact">
      <span class="scale-label">Impact <small>— quelle gravité pour le projet ?</small></span>
      <div class="options">
        @for (label of impactLabels; track $index) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="impact() === $index + 1"
            [class.on]="impact() === $index + 1"
            (click)="impact.set($index + 1)"
          >
            <strong>{{ $index + 1 }}</strong>
            <small>{{ label }}</small>
          </button>
        }
      </div>
    </div>

    <p class="result" [attr.data-severity]="severity()">
      Score <strong>{{ score() }}</strong> / 25 · niveau
      <strong>{{ severities[severity()] }}</strong>
    </p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .scale-label {
      display: block;
      margin-bottom: 6px;
      font-size: 12px;
      font-weight: 650;
      color: #475569;

      small {
        font-weight: 400;
        color: #94a3b8;
      }
    }

    .options {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 6px;

      button {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: 7px 4px;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #fff;
        cursor: pointer;

        strong {
          font-size: 14px;
          color: #0f1f38;
        }

        small {
          font-size: 10.5px;
          line-height: 1.2;
          text-align: center;
          color: #64748b;
        }

        &:hover {
          border-color: #93b4ec;
        }

        &.on {
          border-color: #1f5fd6;
          background: #eff6ff;
          box-shadow: 0 0 0 2px rgb(31 95 214 / 15%);

          strong {
            color: #1f5fd6;
          }
        }
      }
    }

    .result {
      --tone: #16a34a;
      --tone-bg: #f0fdf4;
      margin: 0;
      padding: 9px 12px;
      border-left: 4px solid var(--tone);
      border-radius: 0 8px 8px 0;
      background: var(--tone-bg);
      font-size: 13px;
      color: #334155;

      strong {
        color: var(--tone);
      }

      &[data-severity='MEDIUM'] {
        --tone: #ca8a04;
        --tone-bg: #fefce8;
      }

      &[data-severity='HIGH'] {
        --tone: #ea580c;
        --tone-bg: #fff7ed;
      }

      &[data-severity='CRITICAL'] {
        --tone: #dc2626;
        --tone-bg: #fef2f2;
      }
    }
  `,
})
export class RiskScorePickerComponent {
  readonly probability = model(3);
  readonly impact = model(3);

  readonly probabilityLabels = PROBABILITY_LABELS;
  readonly impactLabels = IMPACT_LABELS;
  readonly severities = SEVERITIES;

  readonly score = computed(() => this.probability() * this.impact());
  readonly severity = computed(() => severityOf(this.score()));
}
