import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import type { FiscalPeriod } from '../accounting-api.model';
import { AccountingApiService } from '../accounting-api.service';
import { periodLabel } from '../accounting-format';

/**
 * Mois comptables. Un mois s'ouvre à sa première écriture ; une fois clôturé, il n'accepte
 * plus aucune écriture. Les clôtures se font dans l'ordre et sans brouillon restant.
 */
@Component({
  selector: 'binov-periods',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    NzButtonModule,
    DisplayDatePipe,
    StatusBadgeComponent,
  ],
  templateUrl: './periods.component.html',
  styleUrls: ['../../workspace-common.scss', '../accounting.scss'],
})
export class PeriodsComponent {
  readonly periodPager = paginate(() => this.periods());
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(AccountingApiService);
  private readonly session = inject(AuthSessionService);

  readonly label = periodLabel;
  readonly canClose = computed(() => this.session.has('period:close'));

  readonly periods = signal<readonly FiscalPeriod[]>([]);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  /** Seul le plus ancien mois ouvert peut être clôturé. */
  readonly closable = computed(() => {
    const open = this.periods().filter((period) => period.status === 'OPEN');
    return open.at(-1)?.id ?? null;
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.api.periods().subscribe({
      next: (periods) => this.periods.set(periods),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  close(period: FiscalPeriod): void {
    const confirmed = globalThis.confirm(
      `Clôturer ${periodLabel(period.year, period.month)} ? Plus aucune écriture ne pourra y être passée.`,
    );
    if (!confirmed) return;

    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    this.api.closePeriod(period.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(`${periodLabel(period.year, period.month)} est clôturé.`);
        this.load();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
