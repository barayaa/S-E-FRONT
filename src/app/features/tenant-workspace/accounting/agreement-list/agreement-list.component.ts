import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { ListToolsComponent } from '../../../../shared/table/list-tools/list-tools.component';
import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { amount } from '../accounting-format';
import type { Agreement } from '../finance-ops-api.model';

/**
 * Liste des conventions bailleurs d'un projet : une ligne par convention avec le montant,
 * le reçu, le reste à recevoir et l'état des tranches. Un clic ouvre le détail.
 */
@Component({
  selector: 'binov-agreement-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DisplayDatePipe, ListToolsComponent, TablePagerComponent],
  templateUrl: './agreement-list.component.html',
  styleUrl: './agreement-list.scss',
})
export class AgreementListComponent {
  readonly agreements = input.required<readonly Agreement[]>();
  /** Message quand la liste est vide (pas de projet, aucune convention…). */
  readonly emptyText = input('Aucune convention.');
  readonly open = output<Agreement>();

  readonly context = inject(TenantWorkspaceContext);
  readonly amount = amount;

  readonly query = signal('');
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);

  /** Recherche sur la référence et le bailleur, tri par date de début. */
  private readonly rows = computed(() => {
    const term = this.query().trim().toLowerCase();
    const list = this.agreements()
      .filter((item) => `${item.reference} ${item.donorName}`.toLowerCase().includes(term))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    return this.reversed() ? list.reverse() : list;
  });

  readonly pager = paginate(() => this.rows());

  /** Part de la convention déjà reçue, en pourcentage entier. */
  rate(agreement: Agreement): number {
    return agreement.amount > 0
      ? Math.min(100, Math.round((agreement.received / agreement.amount) * 100))
      : 0;
  }

  received(agreement: Agreement): number {
    return agreement.tranches.filter((tranche) => tranche.receivedAt).length;
  }

  /** Prochaine tranche non reçue : ce qui attend l'équipe sur cette convention. */
  next(agreement: Agreement): { label: string; tone: string } | null {
    const tranche = agreement.tranches.find((item) => !item.receivedAt);
    if (!tranche) return null;
    if (tranche.requestStatus === 'SENT')
      return { label: `${tranche.label} demandée`, tone: 'info' };
    if (tranche.requestStatus === 'PREPARED') {
      return { label: `${tranche.label} : dossier prêt`, tone: 'warn' };
    }
    return tranche.late
      ? { label: `${tranche.label} en retard`, tone: 'bad' }
      : { label: `${tranche.label} à demander`, tone: 'muted' };
  }
}
