import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { localToday } from '../../../../shared/utils/local-date';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { amount } from '../accounting-format';
import type { Asset, FiscalYear, Statements } from '../finance-ops-api.model';
import { FinanceOpsApiService } from '../finance-ops-api.service';

const CURRENT_YEAR = new Date().getFullYear();

type ClosingTab = 'balance' | 'result' | 'assets' | 'years';

/**
 * Clôture (M11, lot 5) : immobilisations et dotations, états de synthèse simplifiés,
 * clôture de l'exercice et export des écritures. Les états sont à faire valider par
 * l'expert-comptable avant toute remise.
 */
@Component({
  selector: 'binov-closing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
  ],
  templateUrl: './closing.component.html',
  styleUrls: [
    '../../workspace-common.scss',
    '../accounting.scss',
    '../expenses.scss',
    './closing.component.scss',
  ],
})
export class ClosingComponent {
  readonly yearPager = paginate(() => this.fiscalYears());
  readonly assetPager = paginate(() => this.assets());
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(FinanceOpsApiService);
  private readonly session = inject(AuthSessionService);

  readonly amount = amount;
  readonly years = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2];

  readonly canManageAssets = computed(() => this.session.has('asset:manage'));
  readonly canClose = computed(() => this.session.has('period:close'));

  readonly year = signal(CURRENT_YEAR);
  readonly currency = signal('XOF');
  readonly assets = signal<readonly Asset[]>([]);
  readonly statements = signal<Statements | null>(null);
  readonly fiscalYears = signal<readonly FiscalYear[]>([]);

  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly showAssetForm = signal(false);
  readonly tab = signal<ClosingTab>('balance');

  readonly tabs = computed(() => {
    const tabs: { key: ClosingTab; label: string; count: number | null }[] = [
      { key: 'balance', label: 'Bilan', count: null },
      { key: 'result', label: 'Compte de résultat', count: null },
      { key: 'assets', label: 'Immobilisations', count: this.assets().length },
      { key: 'years', label: 'Exercices clôturés', count: this.fiscalYears().length },
    ];

    return tabs;
  });

  readonly yearClosed = computed(() =>
    this.fiscalYears().some((item) => item.year === this.year()),
  );

  readonly assetForm = new FormGroup({
    label: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    accountNumber: new FormControl('245', { nonNullable: true, validators: [Validators.required] }),
    projectId: new FormControl('', { nonNullable: true }),
    acquisitionDate: new FormControl(localToday(), { nonNullable: true }),
    acquisitionValue: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
    ]),
    usefulLifeMonths: new FormControl<number | null>(36, [Validators.required, Validators.min(1)]),
  });

  constructor() {
    this.loadAll();
  }

  loadAll(): void {
    this.api.assets().subscribe({
      next: (assets) => this.assets.set(assets),
      error: (error: unknown) => this.fail(error),
    });
    this.api.fiscalYears().subscribe({
      next: (years) => this.fiscalYears.set(years),
      error: (error: unknown) => this.fail(error),
    });
    this.loadStatements();
  }

  chooseYear(event: Event): void {
    this.year.set(Number((event.target as HTMLSelectElement).value));
    this.loadStatements();
  }

  chooseCurrency(event: Event): void {
    this.currency.set((event.target as HTMLInputElement).value.trim().toUpperCase() || 'XOF');
    this.loadStatements();
  }

  loadStatements(): void {
    this.api.statements(this.year(), this.currency()).subscribe({
      next: (statements) => this.statements.set(statements),
      error: (error: unknown) => this.fail(error),
    });
  }

  // Immobilisations -------------------------------------------------------------------------

  createAsset(): void {
    if (this.assetForm.invalid) {
      this.error.set('Libellé, compte, valeur et durée sont requis.');
      return;
    }
    const value = this.assetForm.getRawValue();
    const input = {
      label: value.label.trim(),
      accountNumber: value.accountNumber.trim(),
      projectId: value.projectId || null,
      acquisitionDate: value.acquisitionDate,
      acquisitionValue: value.acquisitionValue ?? 0,
      currency: 'XOF',
      usefulLifeMonths: value.usefulLifeMonths ?? 0,
    };
    this.start();
    this.api.createAsset(input).subscribe({
      next: (asset) => {
        this.done(`« ${asset.label} » est enregistrée.`);
        this.showAssetForm.set(false);
        this.assetForm.reset({ accountNumber: '245', usefulLifeMonths: 36 });
        this.loadAll();
      },
      error: (error: unknown) => this.stop(error),
    });
  }

  depreciate(): void {
    const year = this.year();
    const confirmed = globalThis.confirm(
      `Passer les dotations aux amortissements ${year} (écritures au 31/12/${year}) ?`,
    );
    if (!confirmed) return;
    this.start();
    this.api.depreciate(year).subscribe({
      next: (result) => {
        const message = result.assets
          ? `${result.assets} dotation(s) passée(s) pour ${amount(result.total)}.`
          : `Aucune nouvelle dotation pour ${year} : elles sont déjà passées.`;
        this.done(message);
        this.loadAll();
      },
      error: (error: unknown) => this.stop(error),
    });
  }

  // Exercice --------------------------------------------------------------------------------

  closeYear(): void {
    const year = this.year();
    const confirmed = globalThis.confirm(
      `Clôturer l'exercice ${year} ? Le résultat est porté au compte 130, décembre est clôturé ` +
        `et plus aucune écriture ne pourra être passée sur ${year}. Cette action est définitive.`,
    );
    if (!confirmed) return;
    this.start();
    this.api.closeYear(year).subscribe({
      next: () => {
        this.done(`L'exercice ${year} est clôturé.`);
        this.loadAll();
      },
      error: (error: unknown) => this.stop(error),
    });
  }

  exportCsv(): void {
    const year = this.year();
    this.api.exportEntries(`${year}-01-01`, `${year}-12-31`).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `ecritures-${year}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  print(): void {
    globalThis.print();
  }

  // Outils ----------------------------------------------------------------------------------

  private start(): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
  }

  private done(message: string): void {
    this.busy.set(false);
    this.success.set(message);
  }

  private stop(error: unknown): void {
    this.busy.set(false);
    this.fail(error);
  }

  private fail(error: unknown): void {
    this.error.set(ApiError.from(error).message);
  }
}
