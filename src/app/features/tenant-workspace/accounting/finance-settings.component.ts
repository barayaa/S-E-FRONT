import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../core/models/api-response';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import type { Supplier } from './expenses-api.model';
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
  imports: [ReactiveFormsModule, NzButtonModule, NzInputModule],
  templateUrl: './finance-settings.component.html',
  styleUrls: ['../workspace-common.scss', './accounting.scss', './expenses.scss'],
})
export class FinanceSettingsComponent {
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
    ]),
    advanceJustificationDays: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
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

  constructor() {
    this.api.settings().subscribe({
      next: (settings) => {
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

  saveSettings(): void {
    this.settings.markAllAsTouched();
    if (this.settings.invalid) return;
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
      'Les paramètres sont enregistrés.',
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
