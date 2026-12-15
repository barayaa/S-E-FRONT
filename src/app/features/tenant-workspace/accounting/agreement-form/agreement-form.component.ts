import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  OnInit,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { map } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { localToday } from '../../../../shared/utils/local-date';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { amount } from '../accounting-format';
import type { AgreementDefaults, NamedItem } from '../finance-ops-api.model';
import { FinanceOpsApiService } from '../finance-ops-api.service';

function trancheGroup(label = '', value: number | null = null, date = localToday()) {
  return new FormGroup({
    label: new FormControl(label, { nonNullable: true, validators: [Validators.required] }),
    expectedAmount: new FormControl<number | null>(value, [Validators.required, Validators.min(1)]),
    expectedDate: new FormControl(date, { nonNullable: true }),
  });
}

/**
 * Saisie d'une convention en fenêtre. Le serveur fournit le plafond (budget du projet moins
 * les conventions déjà signées) et des valeurs proposées : bailleur, référence, période,
 * règles de la convention précédente. Le montant ne dépasse pas le reste à couvrir : pour
 * un financement supplémentaire, on augmente d'abord le budget du projet.
 */
@Component({
  selector: 'binov-agreement-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzModalModule,
    DisplayDatePipe,
    EvidenceFieldComponent,
    RouterLink,
  ],
  templateUrl: './agreement-form.component.html',
  styleUrl: './agreement-form.scss',
})
export class AgreementFormComponent implements OnInit {
  readonly projectId = input.required<string>();
  /** Émis à la fermeture : la référence créée, ou null si annulé. */
  readonly closed = output<string | null>();

  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(FinanceOpsApiService);
  readonly amount = amount;

  readonly defaults = signal<AgreementDefaults | null>(null);
  readonly donors = signal<readonly NamedItem[]>([]);
  readonly documents = signal<string[]>([]);
  readonly busy = signal(false);
  readonly error = signal('');

  readonly form = new FormGroup({
    donorId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    reference: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    amount: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    startDate: new FormControl(localToday(), { nonNullable: true }),
    endDate: new FormControl(localToday(), { nonNullable: true }),
    eligibilityRules: new FormControl('', { nonNullable: true }),
    tranches: new FormArray([trancheGroup('Tranche 1')]),
  });

  private readonly values = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  readonly isAdditional = computed(() => (this.defaults()?.existingAgreements ?? 0) > 0);
  /** Reste à couvrir par des conventions ; null si le projet n'a pas de budget. */
  readonly remaining = computed(() => this.defaults()?.remaining ?? null);
  readonly fullyCovered = computed(() => this.remaining() !== null && this.remaining()! <= 0);
  readonly coveredRate = computed(() => {
    const value = this.defaults();
    if (!value?.budget) return 0;
    return Math.min(100, Math.round((value.agreed / value.budget) * 100));
  });

  /** Part du budget couverte une fois cette convention signée. */
  readonly coveredAfter = computed(() => {
    const value = this.defaults();
    if (!value?.budget) return 0;
    const total = value.agreed + (this.values().amount ?? 0);
    return Math.min(100, Math.round((total / value.budget) * 100));
  });

  readonly trancheTotal = computed(() =>
    this.values().tranches.reduce((total, tranche) => total + (tranche.expectedAmount ?? 0), 0),
  );

  /** Problèmes bloquants, en clair, sous le champ concerné. */
  readonly amountError = computed(() => {
    const value = this.values().amount ?? 0;
    const remaining = this.remaining();
    if (remaining !== null && value > remaining) {
      return `Au-delà du reste à couvrir (${amount(remaining)}). Pour un financement supplémentaire, augmentez d’abord le budget du projet.`;
    }
    return '';
  });

  readonly periodError = computed(() => {
    const value = this.values();
    const limits = this.defaults();
    if (value.endDate < value.startDate) return 'La fin doit suivre le début.';
    if (limits?.projectEnd && value.startDate > limits.projectEnd)
      return 'La convention commence après la fin du projet.';
    if (limits?.projectStart && value.endDate < limits.projectStart)
      return 'La convention se termine avant le début du projet.';
    return '';
  });

  readonly trancheError = computed(() => {
    const value = this.values();
    const total = this.trancheTotal();
    if (total > (value.amount ?? 0))
      return 'Le total des tranches dépasse le montant de la convention.';
    const outside = value.tranches.find(
      (tranche) => tranche.expectedDate < value.startDate || tranche.expectedDate > value.endDate,
    );
    if (outside) return `« ${outside.label || 'Une tranche'} » est attendue hors de la période.`;
    return '';
  });

  readonly canSave = computed(
    () =>
      !this.busy() &&
      !this.fullyCovered() &&
      !this.amountError() &&
      !this.periodError() &&
      !this.trancheError(),
  );

  ngOnInit(): void {
    this.api.donors().subscribe({
      next: (donors) => this.donors.set(donors),
      error: () => this.donors.set([]),
    });
    this.api.agreementDefaults(this.projectId()).subscribe({
      next: (value) => this.apply(value),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  /** Pré-remplit avec les valeurs proposées : reste à couvrir en une tranche. */
  private apply(value: AgreementDefaults): void {
    this.defaults.set(value);
    const start = value.startDate ?? localToday();
    const remaining = value.remaining && value.remaining > 0 ? value.remaining : null;
    this.form.patchValue({
      donorId: value.donorId ?? '',
      reference: value.reference,
      amount: remaining,
      startDate: start,
      endDate: value.endDate ?? start,
      eligibilityRules: value.eligibilityRules ?? '',
    });
    this.form.controls.tranches.clear();
    this.form.controls.tranches.push(trancheGroup('Tranche 1', remaining, start));
  }

  addTranche(): void {
    const count = this.form.controls.tranches.length;
    const left = Math.max(0, (this.form.controls.amount.value ?? 0) - this.trancheTotal());
    this.form.controls.tranches.push(
      trancheGroup(`Tranche ${count + 1}`, left || null, this.form.controls.endDate.value),
    );
  }

  removeTranche(index: number): void {
    if (this.form.controls.tranches.length > 1) this.form.controls.tranches.removeAt(index);
  }

  /** Répartit le montant à parts égales, échéances étalées sur la période. */
  splitEvenly(): void {
    const tranches = this.form.controls.tranches;
    const count = tranches.length;
    const total = this.form.controls.amount.value ?? 0;
    if (!count || total <= 0) return;
    const share = Math.floor(total / count);
    const start = new Date(this.form.controls.startDate.value).getTime();
    const end = new Date(this.form.controls.endDate.value).getTime();
    tranches.controls.forEach((tranche, index) => {
      const at = count === 1 ? start : start + ((end - start) * index) / count;
      tranche.patchValue({
        label: tranche.controls.label.value || `Tranche ${index + 1}`,
        expectedAmount: index === count - 1 ? total - share * (count - 1) : share,
        expectedDate: new Date(at).toISOString().slice(0, 10),
      });
    });
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.canSave()) {
      this.error.set(
        this.amountError() ||
          this.periodError() ||
          this.trancheError() ||
          'Bailleur, référence, montant et tranches sont requis.',
      );
      return;
    }
    const value = this.form.getRawValue();
    this.busy.set(true);
    this.error.set('');
    this.api
      .createAgreement({
        projectId: this.projectId(),
        donorId: value.donorId,
        reference: value.reference.trim(),
        amount: value.amount ?? 0,
        currency: this.defaults()?.currency ?? 'XOF',
        startDate: value.startDate,
        endDate: value.endDate,
        eligibilityRules: value.eligibilityRules.trim(),
        tranches: value.tranches.map((tranche) => ({
          label: tranche.label.trim(),
          expectedAmount: tranche.expectedAmount ?? 0,
          expectedDate: tranche.expectedDate,
        })),
        documentIds: this.documents(),
      })
      .subscribe({
        next: (agreement) => {
          this.busy.set(false);
          this.closed.emit(agreement.reference);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.error.set(ApiError.from(error).message);
        },
      });
  }
}
