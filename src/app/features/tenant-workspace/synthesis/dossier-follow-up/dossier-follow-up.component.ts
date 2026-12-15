import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { localToday } from '../../../../shared/utils/local-date';
import { CORRECTIVE_STATUSES } from '../../execution/corrective-action.model';
import { RISK_STATUSES, SEVERITIES, severityOf } from '../../risks/risk-api.model';
import type {
  DossierAction,
  DossierMilestone,
  DossierRisk,
} from '../component-synthesis/component-dossier.model';

/**
 * Suivi de la composante, en deux cartes côte à côte :
 * les jalons (prévus, atteints, en retard) et les risques avec leurs actions correctives.
 * Risques et actions valent null sans le droit du module : la carte l'indique.
 */
@Component({
  selector: 'binov-dossier-follow-up',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DisplayDatePipe, TablePagerComponent, PageSizeComponent],
  templateUrl: './dossier-follow-up.component.html',
  styleUrl: './dossier-follow-up.scss',
})
export class DossierFollowUpComponent {
  readonly milestones = input.required<readonly DossierMilestone[]>();
  readonly risks = input.required<readonly DossierRisk[] | null>();
  readonly actions = input.required<readonly DossierAction[] | null>();

  readonly riskStatus: Record<string, string> = RISK_STATUSES;
  readonly actionStatus: Record<string, string> = CORRECTIVE_STATUSES;
  private readonly today = localToday();

  readonly milestonePager = paginate(() => this.milestones());
  readonly riskPager = paginate(() => this.risks() ?? []);
  readonly actionPager = paginate(() => this.actions() ?? []);

  /** Atteint, en retard (date passée) ou à venir. */
  milestoneState(m: DossierMilestone): 'done' | 'late' | 'todo' {
    if (m.completedAt) return 'done';
    return m.plannedDate && m.plannedDate < this.today ? 'late' : 'todo';
  }

  /** Niveau de criticité (probabilité × impact) en libellé : Faible … Critique. */
  severity(risk: DossierRisk): { label: string; level: string } {
    const level = severityOf(Number(risk.criticality ?? 0));
    return { label: SEVERITIES[level], level };
  }
}
