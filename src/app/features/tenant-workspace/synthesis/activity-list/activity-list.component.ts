import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { localToday } from '../../../../shared/utils/local-date';
import type {
  DossierActivity,
  DossierMilestone,
} from '../component-synthesis/component-dossier.model';
import {
  activityStatus,
  count,
  pct,
  width,
  type ActivityGroup,
  type ActivityRow,
} from '../synthesis-data';

/** Une ligne : l'activité (synthèse) complétée par le dossier (responsable, dates, jalons). */
interface Line {
  readonly item: ActivityRow;
  readonly info: DossierActivity | null;
  readonly title: string;
  readonly milestonesDone: number;
  readonly milestonesTotal: number;
  readonly late: boolean;
}

/**
 * Activités d'une composante, rangées par sous-composante. L'accent est mis sur le terrain :
 * avancement, quantités, bénéficiaires, jalons, échéance. Un clic ouvre la fiche de l'activité.
 */
@Component({
  selector: 'binov-activity-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DisplayDatePipe, TablePagerComponent, PageSizeComponent],
  templateUrl: './activity-list.component.html',
  styleUrl: './activity-list.scss',
})
export class ActivityListComponent {
  readonly groups = input.required<readonly ActivityGroup[]>();
  readonly details = input<readonly DossierActivity[]>([]);
  readonly milestones = input<readonly DossierMilestone[]>([]);
  readonly selected = input<string | null>(null);
  readonly open = output<string>();

  readonly count = count;
  readonly pct = pct;
  readonly width = width;
  readonly activityStatus = activityStatus;

  private readonly lines = computed((): Line[] => {
    const today = localToday();
    return this.groups().flatMap((group) =>
      group.items.map((item) => {
        const info = this.details().find((d) => d.id === item.id) ?? null;
        const milestones = this.milestones().filter((m) => m.activityCode === item.code);
        return {
          item,
          info,
          title: group.title,
          milestonesDone: milestones.filter((m) => m.completedAt).length,
          milestonesTotal: milestones.length,
          late: !!info?.endDate && info.endDate < today && item.status !== 'ACHEVEE',
        };
      }),
    );
  });

  readonly pager = paginate(() => this.lines());

  /** Titre de sous-composante en tête de page et à chaque changement. */
  showTitle(index: number): boolean {
    const rows = this.pager.items();
    return index === 0 || rows[index - 1]!.title !== rows[index]!.title;
  }
}
