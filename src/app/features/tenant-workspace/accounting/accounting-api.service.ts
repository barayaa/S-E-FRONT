import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiNumber, type ApiPage } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  Account,
  Entry,
  EntryFilter,
  EntryInput,
  FiscalPeriod,
  Journal,
  LedgerAccount,
  TrialBalance,
} from './accounting-api.model';

/** Comptabilité M11, lot 1 : `/api/v1/finance`. */
@Injectable({ providedIn: 'root' })
export class AccountingApiService {
  private readonly api = inject(ApiClient);

  // Plan de comptes et journaux -------------------------------------------------------------

  accounts(): Observable<Account[]> {
    return this.api.get<Account[]>('/finance/accounts');
  }

  createAccount(number: string, label: string): Observable<Account> {
    return this.api.post<Account>('/finance/accounts', {
      number: number.trim(),
      label: label.trim(),
    });
  }

  setAccountActive(account: Account, active: boolean): Observable<Account> {
    return this.api.patch<Account>(`/finance/accounts/${account.id}`, { active });
  }

  /** Plan de comptes SYCEBNL et journaux par défaut ; sans effet sur l'existant. */
  initialize(): Observable<{ accounts: number; journals: number }> {
    return this.api.post<{ accounts: number; journals: number }>(
      '/finance/accounts/initialize',
      {},
    );
  }

  journals(): Observable<Journal[]> {
    return this.api.get<Journal[]>('/finance/journals');
  }

  // Périodes --------------------------------------------------------------------------------

  periods(): Observable<FiscalPeriod[]> {
    return this.api.get<FiscalPeriod[]>('/finance/periods');
  }

  closePeriod(id: string): Observable<FiscalPeriod> {
    return this.api.post<FiscalPeriod>(`/finance/periods/${id}/close`, {});
  }

  // Écritures -------------------------------------------------------------------------------

  entries(filter: EntryFilter): Observable<ApiPage<Entry>> {
    return this.api
      .page<Entry>('/finance/entries', {
        journalId: filter.journalId || undefined,
        from: filter.from || undefined,
        to: filter.to || undefined,
        status: filter.status || undefined,
        projectId: filter.projectId || undefined,
        page: filter.page ?? 0,
        size: filter.size ?? 50,
      })
      .pipe(map((page) => ({ ...page, content: page.content.map(toEntry) })));
  }

  entry(id: string): Observable<Entry> {
    return this.api.get<Entry>(`/finance/entries/${id}`).pipe(map(toEntry));
  }

  createEntry(input: EntryInput): Observable<Entry> {
    return this.api.post<Entry>('/finance/entries', toBody(input)).pipe(map(toEntry));
  }

  updateEntry(id: string, input: EntryInput): Observable<Entry> {
    return this.api.put<Entry>(`/finance/entries/${id}`, toBody(input)).pipe(map(toEntry));
  }

  deleteEntry(id: string): Observable<unknown> {
    return this.api.delete(`/finance/entries/${id}`);
  }

  postEntry(id: string): Observable<Entry> {
    return this.api.post<Entry>(`/finance/entries/${id}/post`, {}).pipe(map(toEntry));
  }

  reverseEntry(id: string, entryDate: string): Observable<Entry> {
    return this.api
      .post<Entry>(`/finance/entries/${id}/reverse`, { entryDate: entryDate || null })
      .pipe(map(toEntry));
  }

  // États -----------------------------------------------------------------------------------

  trialBalance(from: string, to: string, projectId: string): Observable<TrialBalance> {
    return this.api.get<TrialBalance>('/finance/trial-balance', {
      from: from || undefined,
      to: to || undefined,
      projectId: projectId || undefined,
    });
  }

  generalLedger(
    accountNumber: string,
    from: string,
    to: string,
    projectId: string,
  ): Observable<LedgerAccount[]> {
    return this.api.get<LedgerAccount[]>('/finance/general-ledger', {
      accountNumber: accountNumber.trim(),
      from: from || undefined,
      to: to || undefined,
      projectId: projectId || undefined,
    });
  }
}

/** Les montants BigDecimal peuvent arriver en chaîne : on les normalise en nombres. */
function toEntry(entry: Entry): Entry {
  return {
    ...entry,
    totalDebit: apiNumber(entry.totalDebit) ?? 0,
    totalCredit: apiNumber(entry.totalCredit) ?? 0,
    lines: entry.lines.map((line) => ({
      ...line,
      debit: apiNumber(line.debit) ?? 0,
      credit: apiNumber(line.credit) ?? 0,
    })),
  };
}

function toBody(input: EntryInput) {
  return {
    journalId: input.journalId,
    entryDate: input.entryDate,
    label: input.label.trim(),
    currency: input.currency,
    lines: input.lines.map((line) => ({
      accountId: line.accountId,
      debit: line.debit || null,
      credit: line.credit || null,
      label: line.label.trim() || null,
      projectId: line.projectId || null,
    })),
  };
}
