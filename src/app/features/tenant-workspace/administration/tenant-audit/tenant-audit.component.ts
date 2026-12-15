import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { pageSize, serverPager } from '../../../../shared/table/paginate';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import {
  AUDIT_ENTITY_TYPES,
  AuditService,
  auditActionLabel,
  type AuditEvent,
} from './audit.service';
import { TenantAdministrationStore } from '../tenant-administration.store';

/** Journal d'audit : opérations enregistrées par le backend, filtrables et paginées. */
@Component({
  selector: 'binov-tenant-audit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DisplayDatePipe,
    ReactiveFormsModule,
    NzInputModule,
    TablePagerComponent,
    PageSizeComponent,
    PageHeaderComponent,
  ],
  templateUrl: './tenant-audit.component.html',
  styleUrls: ['../tenant-administration.scss', './tenant-audit.scss'],
})
export class TenantAuditComponent {
  readonly store = inject(TenantAdministrationStore);
  private readonly audit = inject(AuditService);

  readonly entityTypes = Object.entries(AUDIT_ENTITY_TYPES);

  readonly events = signal<readonly AuditEvent[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly pager = serverPager(this.page, this.total, () => this.load());
  readonly loading = signal(false);
  readonly error = signal('');

  readonly filters = new FormGroup({
    entityType: new FormControl('', { nonNullable: true }),
    outcome: new FormControl<'' | 'SUCCESS' | 'FAILURE'>('', { nonNullable: true }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    this.filters.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.goToPage(1));
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    this.audit
      .getPage({ ...this.filters.getRawValue(), page: this.page() - 1, size: pageSize() })
      .subscribe({
        next: (page) => {
          this.events.set(page.content);
          this.total.set(page.page.totalElements);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(ApiError.from(error).message);
        },
      });
  }

  label(event: AuditEvent): string {
    return auditActionLabel(event.action);
  }

  category(event: AuditEvent): string {
    return event.entityType ? (AUDIT_ENTITY_TYPES[event.entityType] ?? event.entityType) : '—';
  }

  actor(event: AuditEvent): string {
    if (!event.actorId) return event.actorType === 'SYSTEM' ? 'Système' : '—';
    return this.store.users().find((user) => user.id === event.actorId)?.name ?? 'Utilisateur';
  }

  /** Les instantanés avant / après sont du JSON : on les présente indentés. */
  pretty(value: string | null): string {
    if (!value) return '—';
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
}
