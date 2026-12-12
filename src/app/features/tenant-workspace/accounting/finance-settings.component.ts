import { paginate } from '../../../shared/table/paginate';
import { TablePagerComponent } from '../../../shared/table/table-pager.component';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { type Observable, startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../core/models/api-response';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { amount } from './accounting-format';
import type { FinanceSettings, Supplier } from './expenses-api.model';
import { ExpensesApiService } from './expenses-api.service';

/**
 * Paramètres financiers de l'organisation (financier, directeur) et fournisseurs
 * (comptable). Les valeurs par défaut viennent de la spécification M11 et restent à
 * confirmer par la direction.
 */
@Component({
  selector: 'binov-finance-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablePagerComponent, ReactiveFormsModule, NzButtonModule, NzInputModule],
  templateUrl: './finance-settings.component.html',
  styleUrls: [
    '../workspace-common.scss',
    './accounting.scss',
    './expenses.scss',
    './finance-settings.scss',
  ],
})
export class FinanceSettingsComponent {
  readonly supplierPager = paginate(() => this.filteredSuppliers());
  private readonly api = inject(ExpensesApiService);
  private readonly session = inject(AuthSessionService);

  readonly canSettle = computed(() => this.session.has('finance:settings'));
  readonly canManageSuppliers = computed(
    () => this.session.has('expense:impute') || this.session.has('finance:settings'),
  );

  readonly suppliers = signal<readonly Supplier[]>([]);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly settings = new FormGroup({
    pettyExpenseCeiling: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
    ]),
    quotesRequiredAbove: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
    ]),
    quotesRequiredCount: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
      Validators.max(10),
    ]),
    invoiceGapTolerancePercent: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(50),
    ]),
    pettyJustificationDays: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
      Validators.max(60),
    ]),
    advanceJustificationDays: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
      Validators.max(90),
    ]),
    cpEndorsementRequired: new FormControl(true, { nonNullable: true }),
  });

  readonly supplier = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    taxId: new FormControl('', { nonNullable: true }),
    phone: new FormControl('', { nonNullable: true }),
    address: new FormControl('', { nonNullable: true }),
  });

  readonly query = signal('');
  readonly showSupplierForm = signal(false);

  readonly filteredSuppliers = computed(() => {
    const query = this.query().trim().toLowerCase();
    const items = [...this.suppliers()].sort(
      (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name),
    );
    if (!query) return items;
    return items.filter((item) =>
      [item.name, item.taxId, item.phone, item.address]
        .filter((value): value is string => !!value)
        .some((value) => value.toLowerCase().includes(query)),
    );
  });

  readonly activeCount = computed(() => this.suppliers().filter((item) => item.active).length);

  /** Valeurs chargées : « Annuler » y revient. */
  private loaded: FinanceSettings | null = null;

  private readonly values = toSignal(
    this.settings.valueChanges.pipe(startWith(this.settings.getRawValue())),
    { initialValue: this.settings.getRawValue() },
  );

  /** Ce que les règles veulent dire, en phrases. */
  readonly summary = computed(() => {
    const value = this.values();
    const ceiling = value.pettyExpenseCeiling;
    const above = value.quotesRequiredAbove;
    const count = value.quotesRequiredCount;
    const gap = value.invoiceGapTolerancePercent;
    if (!ceiling || !above || !count) return null;

    const lines = [
      `Jusqu’à ${amount(ceiling)} FCFA : petite dépense, payée en espèces et justifiée sous ${
        value.pettyJustificationDays ?? '…'
      } jours.`,
      `De ${amount(ceiling + 1)} à ${amount(above)} FCFA : bon de commande obligatoire.`,
      `Au-delà de ${amount(above)} FCFA : ${count} devis à comparer avant de commander.`,
    ];
    if (gap !== null && gap !== undefined) {
      lines.push(
        `Une facture qui s’écarte de la commande de plus de ${gap} %, en plus ou en moins, est refusée${
          value.cpEndorsementRequired ? ', et chaque commande porte le visa du chef de projet' : ''
        }.`,
      );
    }
    return lines;
  });

  /** Deux règles qui se contredisent : on refuse d'enregistrer. */
  readonly incoherence = computed(() => {
    const value = this.values();
    if (
      value.pettyExpenseCeiling &&
      value.quotesRequiredAbove &&
      value.pettyExpenseCeiling >= value.quotesRequiredAbove
    ) {
      return 'Le plafond d’une petite dépense doit rester inférieur au seuil de mise en concurrence : sinon une dépense pourrait être payée en espèces sans les devis exigés.';
    }
    return '';
  });

  constructor() {
    this.api.settings().subscribe({
      next: (settings) => {
        this.loaded = settings;
        this.settings.reset(settings);
        if (!this.canSettle()) this.settings.disable();
      },
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
    this.loadSuppliers();
  }

  private loadSuppliers(): void {
    this.api.suppliers().subscribe({
      next: (suppliers) => this.suppliers.set(suppliers),
      error: () => this.suppliers.set([]),
    });
  }

  resetSettings(): void {
    if (this.loaded) this.settings.reset(this.loaded);
  }

  toggleSupplierForm(): void {
    this.showSupplierForm.update((value) => !value);
    if (!this.showSupplierForm()) this.supplier.reset();
  }

  saveSettings(): void {
    this.settings.markAllAsTouched();
    if (this.settings.invalid || this.incoherence()) return;
    const value = this.settings.getRawValue();
    this.run(
      this.api.updateSettings({
        pettyExpenseCeiling: value.pettyExpenseCeiling ?? undefined,
        quotesRequiredAbove: value.quotesRequiredAbove ?? undefined,
        quotesRequiredCount: value.quotesRequiredCount ?? undefined,
        invoiceGapTolerancePercent: value.invoiceGapTolerancePercent ?? undefined,
        pettyJustificationDays: value.pettyJustificationDays ?? undefined,
        advanceJustificationDays: value.advanceJustificationDays ?? undefined,
        cpEndorsementRequired: value.cpEndorsementRequired,
      }),
      'Les règles sont enregistrées.',
      () => {
        this.loaded = this.settings.getRawValue() as FinanceSettings;
        this.settings.markAsPristine();
      },
    );
  }

  addSupplier(): void {
    this.supplier.markAllAsTouched();
    if (this.supplier.invalid) return;
    this.run(
      this.api.createSupplier(this.supplier.getRawValue()),
      'Le fournisseur est ajouté.',
      () => {
        this.supplier.reset();
        this.showSupplierForm.set(false);
        this.loadSuppliers();
      },
    );
  }

  toggleSupplier(item: Supplier): void {
    this.run(
      this.api.updateSupplier(item.id, { active: !item.active }),
      item.active ? 'Fournisseur désactivé.' : 'Fournisseur réactivé.',
      () => this.loadSuppliers(),
    );
  }

  private run(request$: Observable<unknown>, message: string, done?: () => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
        done?.();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
