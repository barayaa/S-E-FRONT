import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { catchError, of } from 'rxjs';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { DocumentApiService } from '../../documents/document-api.service';
import { PROGRESS_STATUSES, type Progress } from '../../execution/execution-api.model';
import { ExecutionApiService } from '../../execution/execution-api.service';
import { BeneficiaryListComponent } from '../beneficiary-list/beneficiary-list.component';
import type {
  DossierActivity,
  DossierMember,
  DossierMilestone,
} from '../component-synthesis/component-dossier.model';
import {
  activityStatus,
  count,
  money,
  pct,
  spentRate,
  width,
  type ActivityRow,
  type SynthesisDocument,
} from '../synthesis-data';

/**
 * Fiche d'une activité, ouverte en panneau par-dessus la page (Échap ou ✕ pour fermer).
 * Tout est sur une seule colonne, sans sous-onglets : chiffres, organisation, jalons,
 * réalisations déclarées, bénéficiaires servis, pièces jointes.
 */
@Component({
  selector: 'binov-activity-sheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, DisplayDatePipe, BeneficiaryListComponent],
  templateUrl: './activity-sheet.component.html',
  styleUrl: './activity-sheet.scss',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class ActivitySheetComponent {
  private readonly execution = inject(ExecutionApiService);
  private readonly documentApi = inject(DocumentApiService);
  readonly context = inject(TenantWorkspaceContext);

  readonly activity = input.required<ActivityRow>();
  readonly info = input<DossierActivity | null>(null);
  readonly milestones = input<readonly DossierMilestone[]>([]);
  readonly team = input<readonly DossierMember[]>([]);
  readonly documents = input<readonly SynthesisDocument[]>([]);
  readonly currency = input('XOF');
  readonly projectId = input.required<string>();
  readonly componentId = input.required<string>();
  readonly closed = output<void>();

  readonly progressStatuses = PROGRESS_STATUSES;
  readonly count = count;
  readonly money = money;
  readonly pct = pct;
  readonly width = width;
  readonly spentRate = spentRate;
  readonly activityStatus = activityStatus;

  /** Déclarations d'avancement, la plus récente d'abord ; 'error' si l'appel échoue. */
  readonly progress = signal<readonly Progress[] | 'error' | null>(null);

  readonly ownMilestones = computed(() =>
    this.milestones().filter((m) => m.activityCode === this.activity().code),
  );
  readonly members = computed(() =>
    this.team().filter((m) => m.activityCode === this.activity().code && m.role !== 'Responsable'),
  );
  readonly ownDocuments = computed(() =>
    this.documents().filter((doc) => doc.activityId === this.activity().id),
  );

  constructor() {
    effect(() => {
      const id = this.activity().id;
      this.progress.set(null);
      this.execution
        .getProgress(id)
        .pipe(catchError(() => of('error' as const)))
        .subscribe((items) =>
          this.progress.set(items === 'error' ? 'error' : [...items].reverse()),
        );
    });
  }

  progressList(): readonly Progress[] | null {
    const value = this.progress();
    return value && value !== 'error' ? value : null;
  }

  openDocument(document: SynthesisDocument): void {
    this.documentApi.link(document.id, 'preview').subscribe((url) => window.open(url, '_blank'));
  }
}
