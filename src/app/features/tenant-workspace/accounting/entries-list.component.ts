import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { ApiError } from '../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../shared/pipes/display-date.pipe';
import type { Entry, EntryStatus, Journal } from './accounting-api.model';
import { AccountingApiService } from './accounting-api.service';
import { amount, defaultRange } from './accounting-format';

/** Liste des écritures, filtrée par journal, période et état ; 50 par page. */
@Component({
  selector: 'binov-entries-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzButtonModule, DisplayDatePipe, StatusBadgeComponent],
  templateUrl: './entries-list.component.html',
  styleUrls: ['../workspace-common.scss', './accounting.scss'],
})
export class EntriesListComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(AccountingApiService);
  private readonly router = inject(Router);

  readonly amount = amount;

  readonly journals = signal<readonly Journal[]>([]);
  readonly entries = signal<readonly Entry[]>([]);
  readonly totalPages = signal(0);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly journalId = signal('');
  readonly status = signal<EntryStatus | ''>('');
  readonly from = signal(defaultRange().from);
  readonly to = signal(defaultRange().to);
  readonly page = signal(0);

  /** Chiffres de la période, tous journaux confondus. */
  readonly total = signal(0);
  readonly drafts = signal(0);

  constructor() {
    this.api.journals().subscribe({
      next: (journals) => this.journals.set(journals),
      error: () => this.journals.set([]),
    });

    effect(() => {
      const filter = {
        journalId: this.journalId(),
        status: this.status(),
        from: this.from(),
        to: this.to(),
        page: this.page(),
      };
      untracked(() => this.load(filter));
    });

    effect(() => {
      const range = { from: this.from(), to: this.to() };
      untracked(() => this.loadCounts(range.from, range.to));
    });
  }

  private loadCounts(from: string, to: string): void {
    this.api.entries({ from, to, page: 0 }).subscribe({
      next: (page) => this.total.set(page.page.totalElements),
      error: () => this.total.set(0),
    });
    this.api.entries({ from, to, status: 'DRAFT', page: 0 }).subscribe({
      next: (page) => this.drafts.set(page.page.totalElements),
      error: () => this.drafts.set(0),
    });
  }

  showDrafts(): void {
    this.page.set(0);
    this.status.set('DRAFT');
  }

  private load(filter: Parameters<AccountingApiService['entries']>[0]): void {
    this.loading.set(true);
    this.error.set('');
    this.api.entries(filter).subscribe({
      next: (page) => {
        this.entries.set(page.content);
        this.totalPages.set(page.page.totalPages);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  /** Un changement de filtre ramène à la première page. */
  setFilter(target: 'journalId' | 'status' | 'from' | 'to', event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.page.set(0);
    if (target === 'status') this.status.set(value as EntryStatus | '');
    else this[target].set(value);
  }

  open(entry: Entry): void {
    void this.router.navigate(['/tenant-workspace/modules/M11/ecritures', entry.id]);
  }
}
