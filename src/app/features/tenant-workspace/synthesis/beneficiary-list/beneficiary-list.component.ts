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
import { catchError, of } from 'rxjs';
import type { ApiPage } from '../../../../core/models/api-response';
import { ApiClient } from '../../../../core/services/api-client';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { pageSize, serverPager } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { GENDERS, VULNERABILITIES } from '../../beneficiaries/beneficiary-api.model';
import type { BeneficiaryLine } from '../component-synthesis/component-dossier.model';

/**
 * Liste des bénéficiaires servis par une composante, ou par une seule activité si activityId
 * est donné. Paginée par le serveur ; recherche par nom quand l'utilisateur voit les noms.
 */
@Component({
  selector: 'binov-beneficiary-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DisplayDatePipe, TablePagerComponent, PageSizeComponent],
  templateUrl: './beneficiary-list.component.html',
  styleUrl: './beneficiary-list.scss',
})
export class BeneficiaryListComponent {
  private readonly api = inject(ApiClient);

  readonly projectId = input.required<string>();
  readonly componentId = input.required<string>();
  /** Limite la liste à une activité ; la colonne « Activités » disparaît alors. */
  readonly activityId = input<string | null>(null);

  readonly rows = signal<readonly BeneficiaryLine[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly query = signal('');

  readonly pager = serverPager(this.page, this.total, () => this.load());
  readonly genders: Record<string, string> = GENDERS;
  readonly vulnerabilities: Record<string, string> = VULNERABILITIES;

  /** Sans droit nominatif, le serveur renvoie « *** » : la recherche par nom n'a pas de sens. */
  readonly masked = computed(() => this.rows().some((row) => row.name === '***'));

  constructor() {
    // Recharge depuis la première page quand la composante ou l'activité change.
    effect(() => {
      this.projectId();
      this.componentId();
      this.activityId();
      untracked(() => {
        this.page.set(1);
        this.load();
      });
    });
  }

  search(value: string): void {
    this.query.set(value.trim());
    this.page.set(1);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.failed.set(false);
    const query: Record<string, string | number> = { page: this.page() - 1, size: pageSize() };
    if (this.activityId()) query['activityId'] = this.activityId()!;
    if (this.query()) query['q'] = this.query();

    this.api
      .get<ApiPage<BeneficiaryLine>>(
        `/projects/${this.projectId()}/components/${this.componentId()}/beneficiaries`,
        query,
      )
      .pipe(catchError(() => of(null)))
      .subscribe((result) => {
        this.loading.set(false);
        if (!result) {
          this.failed.set(true);
          this.rows.set([]);
          this.total.set(0);
          return;
        }
        this.rows.set(result.content);
        this.total.set(result.page.totalElements);
      });
  }
}
