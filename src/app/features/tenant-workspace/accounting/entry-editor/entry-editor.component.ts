import { localToday } from '../../../../shared/utils/local-date';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { forkJoin, of, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import type { Account, Entry, EntryInput, Journal } from '../accounting-api.model';
import { AccountingApiService } from '../accounting-api.service';
import { amount } from '../accounting-format';

type LineForm = FormGroup<{
  accountId: FormControl<string>;
  debit: FormControl<number | null>;
  credit: FormControl<number | null>;
  label: FormControl<string>;
  projectId: FormControl<string>;
}>;

/** Valeur du paramètre `ecriture` pour une saisie nouvelle. */
export const NEW_ENTRY = 'nouvelle';

/**
 * Saisie, modification et consultation d'une écriture, affichée dans une modale par la page
 * Finances. Un brouillon reste modifiable ; une écriture validée est en lecture seule et ne
 * s'annule que par extourne. Les boutons suivent `availableActions`, calculé par le serveur.
 *
 * L'écriture ouverte est portée par l'adresse (`?ecriture=<id>`) : passer d'une écriture à
 * son extourne, ou d'une saisie à son brouillon enregistré, ne fait que changer ce paramètre.
 */
@Component({
  selector: 'binov-entry-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
    StatusBadgeComponent,
  ],
  templateUrl: './entry-editor.component.html',
  styleUrls: ['../../workspace-common.scss', '../accounting.scss', './entry-editor.scss'],
})
export class EntryEditorComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(AccountingApiService);
  private readonly router = inject(Router);

  readonly amount = amount;

  /** Identifiant de l'écriture, ou NEW_ENTRY pour une saisie. */
  readonly entryId = input.required<string>();
  /** Fermeture demandée (brouillon supprimé). */
  readonly closed = output<void>();
  /** Une écriture a été créée, modifiée, validée ou extournée : la liste doit se recharger. */
  readonly changed = output<void>();

  readonly id = computed(() => (this.entryId() === NEW_ENTRY ? null : this.entryId()));

  readonly accounts = signal<readonly Account[]>([]);
  readonly journals = signal<readonly Journal[]>([]);
  readonly entry = signal<Entry | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly reverseDate = signal(localToday());

  /** Totaux recalculés à chaque frappe, pour voir l'équilibre avant d'enregistrer. */
  readonly totals = signal({ debit: 0, credit: 0 });

  readonly editable = computed(() => {
    const entry = this.entry();
    return !entry || entry.availableActions.includes('UPDATE');
  });
  readonly balanced = computed(() => {
    const { debit, credit } = this.totals();
    return debit > 0 && Math.abs(debit - credit) < 0.005;
  });
  readonly activeAccounts = computed(() => this.accounts().filter((account) => account.active));

  readonly form = new FormGroup({
    journalId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    entryDate: new FormControl(localToday(), {
      nonNullable: true,
      validators: [Validators.required],
    }),
    label: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    currency: new FormControl('XOF', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Z]{3}$/)],
    }),
    lines: new FormArray<LineForm>([]),
  });

  constructor() {
    this.form.controls.lines.valueChanges.subscribe(() => this.refreshTotals());
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
  }

  get lines(): FormArray<LineForm> {
    return this.form.controls.lines;
  }

  // Chargement ---------------------------------------------------------------------------

  /** Charge comptes et journaux une fois, puis l'écriture demandée. */
  private load(id: string | null): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    this.entry.set(null);

    const lists$ = this.journals().length
      ? of({ accounts: this.accounts(), journals: this.journals() })
      : forkJoin({ accounts: this.api.accounts(), journals: this.api.journals() });

    lists$.subscribe({
      next: ({ accounts, journals }) => {
        this.accounts.set(accounts);
        this.journals.set(journals);
        if (id) {
          this.loadEntry(id);
        } else {
          this.resetForm(null);
          this.loading.set(false);
        }
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private loadEntry(id: string): void {
    this.api.entry(id).subscribe({
      next: (entry) => {
        this.entry.set(entry);
        this.resetForm(entry);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  /** Nouvelle écriture : journal des opérations diverses et deux lignes vides. */
  private resetForm(entry: Entry | null): void {
    const misc = this.journals().find((journal) => journal.code === 'OD') ?? this.journals()[0];
    this.form.reset({
      journalId: entry?.journalId ?? misc?.id ?? '',
      entryDate: entry?.entryDate ?? localToday(),
      label: entry?.label ?? '',
      currency: entry?.currency ?? 'XOF',
    });

    this.lines.clear();
    const source = entry?.lines ?? [];
    if (source.length) {
      for (const line of source) {
        this.lines.push(
          this.newLine(
            line.accountId,
            line.debit || null,
            line.credit || null,
            line.label ?? '',
            line.projectId ?? '',
          ),
        );
      }
    } else {
      this.addLine();
      this.addLine();
    }

    if (!this.editable()) this.form.disable();
    else this.form.enable();
    this.refreshTotals();
  }

  // Lignes -------------------------------------------------------------------------------

  addLine(): void {
    this.lines.push(this.newLine('', null, null, '', ''));
  }

  removeLine(index: number): void {
    if (this.lines.length > 2) this.lines.removeAt(index);
  }

  /** Complète la dernière ligne avec l'écart restant, du côté qui manque. */
  balanceLastLine(): void {
    const last = this.lines.at(this.lines.length - 1);
    if (!last) return;

    const { debit, credit } = this.totals();
    const ownDebit = last.controls.debit.value ?? 0;
    const ownCredit = last.controls.credit.value ?? 0;
    const gap = debit - ownDebit - (credit - ownCredit);
    last.patchValue(
      gap > 0 ? { debit: null, credit: round(gap) } : { debit: round(-gap), credit: null },
    );
  }

  private newLine(
    accountId: string,
    debit: number | null,
    credit: number | null,
    label: string,
    projectId: string,
  ): LineForm {
    return new FormGroup({
      accountId: new FormControl(accountId, {
        nonNullable: true,
        validators: [Validators.required],
      }),
      debit: new FormControl<number | null>(debit, [Validators.min(0)]),
      credit: new FormControl<number | null>(credit, [Validators.min(0)]),
      label: new FormControl(label, { nonNullable: true, validators: [Validators.maxLength(255)] }),
      projectId: new FormControl(projectId, { nonNullable: true }),
    });
  }

  private refreshTotals(): void {
    const values = this.lines.getRawValue();
    this.totals.set({
      debit: round(values.reduce((sum, line) => sum + (line.debit ?? 0), 0)),
      credit: round(values.reduce((sum, line) => sum + (line.credit ?? 0), 0)),
    });
  }

  // Actions ------------------------------------------------------------------------------

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set('Complétez le journal, la date, le libellé et le compte de chaque ligne.');
      return;
    }

    const value = this.form.getRawValue();
    const oneSided = value.lines.every((line) => (line.debit ?? 0) > 0 !== (line.credit ?? 0) > 0);
    if (!oneSided) {
      this.error.set('Chaque ligne porte un montant au débit ou au crédit, pas les deux.');
      return;
    }

    const input: EntryInput = {
      ...value,
      lines: value.lines.map((line) => ({ ...line, projectId: line.projectId || null })),
    };
    const entry = this.entry();
    const request$ = entry ? this.api.updateEntry(entry.id, input) : this.api.createEntry(input);

    this.run(request$, 'Le brouillon est enregistré.', (saved) => {
      if (!entry) this.show(saved.id, true);
    });
  }

  post(): void {
    const entry = this.entry();
    if (!entry) return;
    this.run(this.api.postEntry(entry.id), 'L’écriture est validée et numérotée.');
  }

  remove(): void {
    const entry = this.entry();
    if (!entry || !globalThis.confirm('Supprimer ce brouillon ?')) return;

    this.busy.set(true);
    this.api.deleteEntry(entry.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.changed.emit();
        this.closed.emit();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  reverse(): void {
    const entry = this.entry();
    if (!entry) return;
    const confirmed = globalThis.confirm(
      `Extourner l’écriture ${entry.number} ? Une écriture inverse sera créée et validée ; les deux restent visibles.`,
    );
    if (!confirmed) return;

    this.run(
      this.api.reverseEntry(entry.id, this.reverseDate()),
      'L’extourne est validée.',
      (reversal) => this.show(reversal.id),
    );
  }

  /** Affiche une autre écriture dans la même modale (extourne, écriture d'origine). */
  show(id: string, replaceUrl = false): void {
    void this.router.navigate([], {
      queryParams: { ecriture: id },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }

  can(action: 'POST' | 'DELETE' | 'REVERSE'): boolean {
    return this.entry()?.availableActions.includes(action) ?? false;
  }

  accountLabel(accountId: string): string {
    const account = this.accounts().find((item) => item.id === accountId);
    return account ? `${account.number} · ${account.label}` : '';
  }

  private run(request$: Observable<Entry>, message: string, done?: (entry: Entry) => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    request$.subscribe({
      next: (entry) => {
        this.busy.set(false);
        this.entry.set(entry);
        this.resetForm(entry);
        this.success.set(message);
        this.changed.emit();
        done?.(entry);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
