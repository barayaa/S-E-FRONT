import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { EXPENSE_STATUSES } from '../../accounting/expenses-api.model';
import type { DossierExpense } from '../component-synthesis/component-dossier.model';
import { money } from '../synthesis-data';

/** Statuts où l'argent est sorti : la pastille passe au vert. */
const PAID = new Set([
  'PAID',
  'DISBURSED',
  'JUSTIFIED',
  'CHECKED_JUSTIFICATION',
  'CLOSED',
  'SETTLED',
]);

/**
 * Dépenses imputées aux activités de la composante (hors brouillons et annulées),
 * de la plus récente à la plus ancienne. Un clic ouvre la fiche de la dépense.
 */
@Component({
  selector: 'binov-dossier-expenses',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DisplayDatePipe, TablePagerComponent, PageSizeComponent],
  templateUrl: './dossier-expenses.component.html',
  styleUrl: './dossier-expenses.scss',
})
export class DossierExpensesComponent {
  readonly expenses = input.required<readonly DossierExpense[]>();
  readonly currency = input.required<string>();

  readonly statusLabel: Record<string, string> = EXPENSE_STATUSES;
  readonly money = money;
  readonly isPaid = (status: string) => PAID.has(status);

  readonly total = computed(() => this.expenses().reduce((sum, e) => sum + e.amount, 0));
  readonly pager = paginate(() => this.expenses());
}
