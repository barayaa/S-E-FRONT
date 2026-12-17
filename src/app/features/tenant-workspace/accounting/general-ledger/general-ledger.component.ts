import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import type { LedgerAccount, LedgerMovement } from '../accounting-api.model';
import { AccountingApiService } from '../accounting-api.service';
import { amount, defaultRange } from '../accounting-format';

/**
 * Grand livre : mouvements d'un compte ou d'un groupe de comptes (« 6 » pour toutes les
 * charges, « 521 » pour la banque), avec le solde cumulé ligne après ligne.
 */
@Component({
  selector: 'binov-general-ledger',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzButtonModule, NzInputModule, DisplayDatePipe],
  templateUrl: './general-ledger.component.html',
  styleUrls: ['../../workspace-common.scss', '../accounting.scss'],
})
export class GeneralLedgerComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(AccountingApiService);
  private readonly router = inject(Router);

  readonly amount = amount;

  readonly account = signal('');
  readonly from = signal(defaultRange().from);
  readonly to = signal(defaultRange().to);
  readonly projectId = signal('');
  readonly ledger = signal<readonly LedgerAccount[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  set(target: 'account' | 'from' | 'to' | 'projectId', event: Event): void {
    this[target].set((event.target as HTMLInputElement | HTMLSelectElement).value);
  }

  search(): void {
    const account = this.account().trim();
    if (!/^[1-9]\d{0,19}$/.test(account)) {
      this.error.set('Indiquez un numéro ou un début de numéro de compte (ex. 6, 521, 6055).');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.api.generalLedger(account, this.from(), this.to(), this.projectId()).subscribe({
      next: (ledger) => {
        this.ledger.set(ledger);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  open(movement: LedgerMovement): void {
    void this.router.navigate([], {
      queryParams: { ecriture: movement.entryId },
      queryParamsHandling: 'merge',
    });
  }

  /** Solde lisible : « 1 200 D » (débiteur) ou « 300 C » (créditeur). */
  side(value: number): string {
    if (Math.abs(value) < 0.005) return '0';
    return `${amount(Math.abs(value))} ${value > 0 ? 'D' : 'C'}`;
  }
}
