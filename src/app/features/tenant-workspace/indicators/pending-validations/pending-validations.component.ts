import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';

import { PendingValidationsStore } from '../../../../core/services/pending-validations.store';
import { ApiError } from '../../../../core/models/api-response';
import { IndicatorApiService } from '../indicator-api.service';

/**
 * « À valider » en tête des indicateurs : les mesures soumises par d'autres, tous projets
 * confondus. Valider se fait ici ; rejeter demande un motif et ouvre l'indicateur.
 */
@Component({
  selector: 'binov-pending-validations',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NzButtonModule],
  template: `
    @if (store.count()) {
      <section class="pv-box" aria-labelledby="pv-title">
        <header>
          <span class="pv-dot">{{ store.count() }}</span>
          <div>
            <h2 id="pv-title">
              {{ store.count() === 1 ? 'Une mesure attend' : store.count() + ' mesures attendent' }}
              votre validation
            </h2>
            <p>Elles ne comptent dans les indicateurs qu’une fois validées.</p>
          </div>
        </header>
        <ul>
          @for (item of store.items(); track item.id) {
            <li>
              <div class="pv-what">
                <span class="pv-code">{{ item.indicatorCode }}</span>
                <strong>{{ item.indicatorTitle }}</strong>
                <small>
                  {{ item.projectCode ?? item.projectName }} · du {{ day(item.periodStart) }} au
                  {{ day(item.periodEnd) }} · saisie par {{ item.submittedByName ?? '—' }}
                </small>
              </div>
              <b class="pv-value">
                @if (item.value !== null) {
                  {{ number(item.value) }} <small>{{ item.unit }}</small>
                } @else {
                  Qualitative
                }
              </b>
              <div class="pv-actions">
                <a nz-button [routerLink]="['/tenant-workspace/modules/M03', item.indicatorId]">
                  Voir / rejeter
                </a>
                <button
                  nz-button
                  nzType="primary"
                  type="button"
                  [nzLoading]="busy() === item.id"
                  (click)="validate(item.id, item.indicatorCode)"
                >
                  Valider
                </button>
              </div>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    .pv-box {
      padding: 16px 18px;
      border: 1px solid #fde68a;
      border-left: 4px solid #f59e0b;
      border-radius: 14px;
      background: #fffbeb;
      box-shadow: 0 6px 20px -14px #92400e59;
    }
    header {
      display: flex;
      gap: 12px;
      align-items: center;
      margin-bottom: 12px;
    }
    h2 {
      margin: 0;
      font-size: 15px;
      color: #0f1f38;
    }
    header p {
      margin: 2px 0 0;
      font-size: 12.5px;
      color: #92400e;
    }
    .pv-dot {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: #f59e0b;
      font-weight: 800;
      color: #fff;
    }
    ul {
      display: grid;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto;
      gap: 16px;
      align-items: center;
      padding: 10px 14px;
      border: 1px solid #f3e8c8;
      border-radius: 10px;
      background: #fff;
    }
    .pv-what {
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    .pv-code {
      justify-self: start;
      padding: 1px 7px;
      border-radius: 6px;
      background: #e3ecfb;
      font-size: 11px;
      font-weight: 700;
      color: #1f5fd6;
    }
    strong {
      font-size: 13.5px;
      color: #0f1f38;
    }
    .pv-what small {
      font-size: 12px;
      color: #64748b;
    }
    .pv-value {
      font-size: 18px;
      color: #0f1f38;
      white-space: nowrap;
    }
    .pv-value small {
      font-size: 12px;
      font-weight: 500;
      color: #64748b;
    }
    .pv-actions {
      display: flex;
      gap: 8px;
    }
    @media (max-width: 800px) {
      li {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class PendingValidationsComponent {
  readonly store = inject(PendingValidationsStore);
  private readonly api = inject(IndicatorApiService);
  readonly busy = signal<string | null>(null);
  readonly message = signal('');

  constructor() {
    this.store.refresh();
  }

  validate(id: string, code: string): void {
    this.busy.set(id);
    this.api.validateRealisation(id).subscribe({
      next: () => {
        this.busy.set(null);
        this.store.remove(id);
        this.flash(
          `Mesure de ${code} validée : elle compte maintenant dans l’indicateur.`,
          'success',
        );
      },
      error: (error: unknown) => {
        this.busy.set(null);
        this.flash(ApiError.from(error).message, 'error');
        this.store.refresh();
      },
    });
  }

  day(value: string): string {
    const [y, m, d] = value.split('-');
    return `${d}/${m}/${y}`;
  }

  number(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  /** Rejoué en notification par ToastHostComponent. */
  private flash(text: string, kind: 'success' | 'error'): void {
    const node = document.createElement('p');
    node.className = `feedback ${kind}`;
    node.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    node.textContent = text;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 1000);
  }
}
