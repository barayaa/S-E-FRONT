import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import {
  ACCOUNT_CLASSES,
  type Account,
  type Journal,
  JOURNAL_TYPES,
} from '../accounting-api.model';
import { AccountingApiService } from '../accounting-api.service';

/**
 * Plan de comptes SYCEBNL de l'organisation et journaux. Les comptes du référentiel
 * s'installent en une fois ; l'organisation ajoute ses sous-comptes (ex. 6055 sous 605).
 */
@Component({
  selector: 'binov-chart-of-accounts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzButtonModule, NzInputModule],
  templateUrl: './chart-of-accounts.component.html',
  styleUrls: ['../../workspace-common.scss', '../accounting.scss'],
})
export class ChartOfAccountsComponent {
  private readonly api = inject(AccountingApiService);
  private readonly session = inject(AuthSessionService);

  readonly classes = ACCOUNT_CLASSES;
  readonly journalTypes = JOURNAL_TYPES;
  readonly canSettle = computed(() => this.session.has('finance:settings'));

  readonly accounts = signal<readonly Account[]>([]);
  readonly journals = signal<readonly Journal[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly showInactive = signal(false);

  readonly visible = computed(() =>
    this.accounts().filter((account) => this.showInactive() || account.active),
  );

  readonly groups = computed(() => {
    const byClass = new Map<number, Account[]>();
    for (const account of this.visible()) {
      byClass.set(account.accountClass, [...(byClass.get(account.accountClass) ?? []), account]);
    }
    return [...byClass.entries()].sort(([a], [b]) => a - b);
  });

  readonly form = new FormGroup({
    number: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[1-9]\d{1,19}$/)],
    }),
    label: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.accounts().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
    this.api.journals().subscribe({
      next: (journals) => this.journals.set(journals),
      error: () => this.journals.set([]),
    });
  }

  initialize(): void {
    this.run(this.api.initialize(), (result) => {
      const created = result as { accounts: number; journals: number };
      return `${created.accounts} compte(s) et ${created.journals} journal(aux) installés.`;
    });
  }

  create(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { number, label } = this.form.getRawValue();
    this.run(this.api.createAccount(number, label), () => {
      this.form.reset();
      return `Le compte ${number} est créé.`;
    });
  }

  toggle(account: Account): void {
    this.run(this.api.setAccountActive(account, !account.active), () =>
      account.active
        ? `Le compte ${account.number} est désactivé.`
        : `Le compte ${account.number} est réactivé.`,
    );
  }

  private run(request$: Observable<unknown>, message: (result: unknown) => string): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    request$.subscribe({
      next: (result) => {
        this.busy.set(false);
        this.success.set(message(result));
        this.load();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
