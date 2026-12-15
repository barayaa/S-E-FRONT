import { paginate } from '../../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../../shared/table/page-size/page-size.component';
import { catchError, of } from 'rxjs';
import { ExpensesApiService } from '../../../accounting/expenses-api.service';
import type { BudgetLineExecution } from '../../../accounting/expenses-api.model';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../../core/models/api-response';
import type { PortfolioRecord } from '../../project.model';
import { ProjectStore } from '../../project.store';
import type { BudgetLine, BudgetLineInput } from '../project-details.model';
import { ProjectDetailsService } from '../project-details.service';

interface CurrencyTotal {
  readonly currency: string;
  readonly planned: number;
  readonly committed: number;
  readonly actual: number;
  readonly available: number;
}

/** Exécution d'une ligne, calculée par le serveur à partir des dépenses (M11). */
interface LineFigures {
  readonly committed: number;
  readonly paid: number;
  readonly available: number;
}

/**
 * Onglet « Budget » : lignes budgétaires du projet (prévu, engagé, réalisé).
 * Réservé aux rôles disposant des droits budget (rôle Finance par défaut).
 */
@Component({
  selector: 'binov-project-budget-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    PageSizeComponent,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
  ],
  templateUrl: './project-budget-tab.component.html',
  styleUrls: ['../project-tab.scss', './project-budget-tab.scss'],
})
export class ProjectBudgetTabComponent {
  readonly linePager = paginate(() => this.lines());
  readonly project = input.required<PortfolioRecord>();

  readonly store = inject(ProjectStore);
  private readonly details = inject(ProjectDetailsService);
  private readonly expenses = inject(ExpensesApiService);

  /** Engagé, payé et disponible par ligne, relus depuis les dépenses. */
  readonly execution = signal<ReadonlyMap<string, BudgetLineExecution>>(new Map());

  readonly lines = signal<readonly BudgetLine[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  /** Ligne en cours de modification ; `null` pour une création. */
  readonly editing = signal<BudgetLine | null>(null);
  readonly formOpen = signal(false);

  readonly canManage = computed(() => this.store.admin.can('budget.manage'));

  readonly totals = computed<readonly CurrencyTotal[]>(() => {
    const byCurrency = new Map<string, CurrencyTotal>();
    for (const line of this.lines()) {
      const total = byCurrency.get(line.currency) ?? {
        currency: line.currency,
        planned: 0,
        committed: 0,
        actual: 0,
        available: 0,
      };
      const figures = this.executed(line);
      byCurrency.set(line.currency, {
        ...total,
        planned: total.planned + line.plannedAmount,
        committed: total.committed + figures.committed,
        actual: total.actual + figures.paid,
        available: total.available + figures.available,
      });
    }
    return [...byCurrency.values()];
  });

  readonly form = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(50)] }),
    label: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    plannedAmount: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    currency: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Za-z]{3}$/)],
    }),
    periodLabel: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(50)] }),
  });

  constructor() {
    effect(() => {
      const projectId = this.project().id;
      untracked(() => this.load(projectId));
    });
  }

  load(projectId = this.project().id): void {
    this.loading.set(true);
    this.error.set('');

    this.expenses
      .budgetExecution(projectId)
      .pipe(catchError(() => of([] as BudgetLineExecution[])))
      .subscribe((rows) => this.execution.set(new Map(rows.map((row) => [row.budgetLineId, row]))));

    this.details.getBudgetLines(projectId).subscribe({
      next: (lines) => {
        this.lines.set(lines);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({ currency: this.project().currency || 'XOF' });
    this.formOpen.set(true);
  }

  openEdit(line: BudgetLine): void {
    this.editing.set(line);
    this.form.reset({
      code: line.code ?? '',
      label: line.label,
      plannedAmount: line.plannedAmount,
      currency: line.currency,
      periodLabel: line.periodLabel ?? '',
    });
    this.formOpen.set(true);
  }

  cancel(): void {
    this.formOpen.set(false);
    this.editing.set(null);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    const value = this.form.getRawValue();
    // Engagé et payé ne se saisissent plus : ils viennent des dépenses.
    const input: BudgetLineInput = {
      ...value,
      plannedAmount: value.plannedAmount ?? 0,
      committedAmount: null,
      actualAmount: null,
    };
    const projectId = this.project().id;
    const line = this.editing();
    const request$ = line
      ? this.details.updateBudgetLine(projectId, line.id, input)
      : this.details.createBudgetLine(projectId, input);

    this.saving.set(true);
    this.error.set('');
    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.cancel();
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  money(value: number | null, currency: string): string {
    if (value === null) return '—';
    try {
      return new Intl.NumberFormat('fr', {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
      }).format(value);
    } catch {
      return `${new Intl.NumberFormat('fr').format(value)} ${currency}`;
    }
  }

  executed(line: BudgetLine): LineFigures {
    const row = this.execution().get(line.id);
    return {
      committed: row?.committed ?? 0,
      paid: row?.paid ?? 0,
      available: row?.available ?? line.plannedAmount,
    };
  }

  /** Part payée du prévu, en pourcentage. */
  rate(line: { planned: number; actual: number }): number {
    return line.planned > 0 ? Math.round((line.actual / line.planned) * 100) : 0;
  }
}
