import { DateBoundsDirective } from '../../../../shared/directives/date-bounds.directive';
import { localToday } from '../../../../shared/utils/local-date';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { AgreementFormComponent } from '../agreement-form/agreement-form.component';
import { AgreementListComponent } from '../agreement-list/agreement-list.component';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import { amount } from '../accounting-format';
import type {
  Agreement,
  DossierExpense,
  FinancialReport,
  FundsStatement,
  Tranche,
  TrancheDossier,
  TreasuryAccount,
} from '../finance-ops-api.model';
import { FinanceOpsApiService } from '../finance-ops-api.service';

/** Onglets du détail d'une convention. */
type Tab = 'tranches' | 'funds' | 'report' | 'pieces';

function today(): string {
  return localToday();
}

/**
 * Conventions bailleurs (M11, lot 4). Le financier saisit la convention et ses tranches ;
 * le comptable enregistre chaque tranche reçue sur un compte bancaire (D 52x / C 458). La
 * situation des fonds rapproche le reçu, le dépensé et la trésorerie du projet.
 */
@Component({
  selector: 'binov-donor-agreements',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DateBoundsDirective,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
    StatusBadgeComponent,
    EvidenceFieldComponent,
    EvidenceListComponent,
    AgreementFormComponent,
    AgreementListComponent,
  ],
  templateUrl: './donor-agreements.component.html',
  styleUrls: [
    '../../workspace-common.scss',
    '../accounting.scss',
    '../expenses.scss',
    './donor-report.scss',
    './donor-cards.scss',
  ],
})
export class DonorAgreementsComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(FinanceOpsApiService);
  private readonly session = inject(AuthSessionService);

  readonly amount = amount;

  readonly canCreate = computed(() => this.session.has('budget:revise'));
  readonly canReceive = computed(() => this.session.has('cash:manage'));
  readonly canReport = computed(() => this.session.has('donor_report:read'));

  readonly projectId = signal('');
  readonly agreements = signal<readonly Agreement[]>([]);
  readonly banks = signal<readonly TreasuryAccount[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly funds = signal<FundsStatement | null>(null);
  readonly report = signal<FinancialReport | null>(null);
  readonly receiving = signal<Tranche | null>(null);

  /** Pièces de la convention sélectionnée, en cours de modification (null : lecture). */
  readonly editedDocuments = signal<string[] | null>(null);
  /** Tranche dont on monte la demande. */
  readonly requesting = signal<Tranche | null>(null);
  readonly requestDocuments = signal<string[]>([]);
  readonly dossier = signal<TrancheDossier | null>(null);

  readonly requestForm = new FormGroup({
    from: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    to: new FormControl(today(), { nonNullable: true, validators: [Validators.required] }),
    note: new FormControl('', { nonNullable: true }),
  });

  /** Dépenses du dossier, par activité. */
  readonly dossierGroups = computed(() => {
    const groups: {
      key: string;
      label: string;
      items: DossierExpense[];
      total: number;
    }[] = [];
    for (const expense of this.dossier()?.expenses ?? []) {
      const key = expense.activityCode ?? '';
      let group = groups.find((item) => item.key === key);
      if (!group) {
        group = {
          key,
          label: expense.activityCode
            ? `${expense.activityCode} · ${expense.activityName ?? ''}`
            : 'Sans activité rattachée',
          items: [],
          total: 0,
        };
        groups.push(group);
      }
      group.items.push(expense);
      group.total += expense.amount;
    }
    return groups;
  });

  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly showForm = signal(false);

  readonly selected = computed(
    () => this.agreements().find((item) => item.id === this.selectedId()) ?? null,
  );

  /** Onglet ouvert dans le détail de la convention. */
  readonly tab = signal<Tab>('tranches');

  /** Onglets visibles : la situation des fonds et le rapport demandent le droit de rapport. */
  readonly tabs = computed(() => {
    const agreement = this.selected();
    const tabs: { key: Tab; label: string; count: number | null }[] = [
      { key: 'tranches', label: 'Tranches et demandes', count: agreement?.tranches.length ?? 0 },
    ];
    if (this.canReport()) {
      tabs.push({ key: 'funds', label: 'Situation des fonds', count: null });
      tabs.push({ key: 'report', label: 'Rapport financier', count: null });
    }
    tabs.push({
      key: 'pieces',
      label: 'Pièces et conditions',
      count: agreement?.documentIds.length ?? 0,
    });
    return tabs;
  });

  readonly receiveForm = new FormGroup({
    treasuryAccountId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    receivedAt: new FormControl(today(), { nonNullable: true }),
    receivedAmount: new FormControl<number | null>(null),
  });

  readonly reportForm = new FormGroup({
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl(today(), { nonNullable: true }),
  });

  /** Total reçu sur les tranches de la convention. */
  receivedTotal(agreement: {
    readonly tranches: readonly { readonly receivedAmount: number | null }[];
  }): number {
    return agreement.tranches.reduce((sum, tranche) => sum + (tranche.receivedAmount ?? 0), 0);
  }

  /** Part de la convention déjà reçue, en pourcentage entier. */
  receivedRate(agreement: {
    readonly amount: number;
    readonly tranches: readonly { readonly receivedAmount: number | null }[];
  }): number {
    return agreement.amount > 0
      ? Math.min(100, Math.round((this.receivedTotal(agreement) / agreement.amount) * 100))
      : 0;
  }

  readonly today = localToday();

  /** Pourcentage à la française : une décimale au plus, virgule. */
  pct(value: number): string {
    return value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  }

  /** Dépensé cumulé rapporté au budget des lignes, à une décimale. */
  executionRate(report: {
    readonly totalBudget: number;
    readonly totalSpentToDate: number;
  }): number {
    return report.totalBudget > 0
      ? Math.round((report.totalSpentToDate / report.totalBudget) * 1000) / 10
      : 0;
  }

  /** Dépenses justifiées rapportées aux fonds reçus, à une décimale. */
  justifiedRate(statement: {
    readonly received: number;
    readonly justifiedExpenses: number;
  }): number {
    return statement.received > 0
      ? Math.min(100, Math.round((statement.justifiedExpenses / statement.received) * 1000) / 10)
      : 0;
  }

  constructor() {
    // Projet actif de l'en-tête : ouvert d'office.
    effect(() => {
      const project = this.context.activeProject();
      if (!project || untracked(this.projectId)) return;
      untracked(() => {
        this.projectId.set(project.id);
        this.load();
      });
    });
    if (this.canReceive()) {
      this.api.treasuryAccounts().subscribe({
        next: (accounts) => this.banks.set(accounts.filter((item) => item.type === 'BANK')),
        error: () => this.banks.set([]),
      });
    }
  }

  chooseProject(event: Event): void {
    this.projectId.set((event.target as HTMLSelectElement).value);
    this.selectedId.set(null);
    this.agreements.set([]);
    this.load();
  }

  load(): void {
    const projectId = this.projectId();
    if (!projectId) return;
    this.api.agreements(projectId).subscribe({
      next: (items) => {
        this.agreements.set(items);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  /** Ouvre le détail d'une convention depuis la liste, sur l'onglet des tranches. */
  select(agreement: Agreement): void {
    this.selectedId.set(agreement.id);
    this.tab.set('tranches');
    this.funds.set(null);
    this.report.set(null);
    this.receiving.set(null);
    this.requesting.set(null);
    this.dossier.set(null);
    this.editedDocuments.set(null);
    if (!this.selectedId() || !this.canReport()) return;
    this.reportForm.reset({ from: agreement.startDate, to: today() });
    this.loadFunds(agreement);
  }

  /** Retour à la liste des conventions. */
  close(): void {
    this.selectedId.set(null);
    this.dossier.set(null);
    this.report.set(null);
    this.receiving.set(null);
    this.requesting.set(null);
    this.editedDocuments.set(null);
  }

  private loadFunds(agreement: Agreement): void {
    this.api.fundsStatement(agreement.id).subscribe({
      next: (funds) => this.funds.set(funds),
      error: (error: unknown) => this.fail(error),
    });
  }

  formClosed(reference: string | null): void {
    this.showForm.set(false);
    if (!reference) return;
    this.success.set(`Convention ${reference} enregistrée.`);
    this.load();
  }

  // Réception -------------------------------------------------------------------------------

  startReceive(tranche: Tranche): void {
    this.receiving.set(tranche);
    this.receiveForm.reset({
      treasuryAccountId: this.banks()[0]?.id ?? '',
      receivedAt: today(),
      receivedAmount: tranche.expectedAmount,
    });
  }

  receive(agreement: Agreement): void {
    const tranche = this.receiving();
    const value = this.receiveForm.getRawValue();
    if (!tranche || !value.treasuryAccountId) {
      this.error.set('Choisissez le compte bancaire qui a reçu les fonds.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api
      .receiveTranche(
        agreement.id,
        tranche.id,
        value.treasuryAccountId,
        value.receivedAt,
        value.receivedAmount,
      )
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.receiving.set(null);
          this.success.set(`${tranche.label} reçue : écriture passée.`);
          this.load();
          if (this.canReport()) this.loadFunds(agreement);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.fail(error);
        },
      });
  }

  trancheState(tranche: Tranche): string {
    if (tranche.receivedAt) return 'Reçue';
    if (tranche.requestStatus === 'SENT') return 'Demandée';
    if (tranche.requestStatus === 'PREPARED') return 'Dossier prêt';
    return tranche.late ? 'En retard' : 'À demander';
  }

  trancheTone(tranche: Tranche): string {
    if (tranche.receivedAt) return 'is-received';
    if (tranche.requestStatus) return 'is-requested';
    return tranche.late ? 'is-late' : 'is-pending';
  }

  // Pièces de la convention --------------------------------------------------------------

  editDocuments(agreement: Agreement): void {
    this.editedDocuments.set([...agreement.documentIds]);
  }

  saveDocuments(agreement: Agreement): void {
    const documentIds = this.editedDocuments();
    if (!documentIds) return;
    this.busy.set(true);
    this.error.set('');
    this.api.setAgreementDocuments(agreement.id, documentIds).subscribe({
      next: () => {
        this.busy.set(false);
        this.editedDocuments.set(null);
        this.success.set('Pièces de la convention enregistrées.');
        this.load();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.fail(error);
      },
    });
  }

  // Demande de tranche --------------------------------------------------------------------

  /** Le financier monte la demande : tranche non reçue, pas encore envoyée, précédentes reçues. */
  canPrepare(agreement: Agreement, tranche: Tranche): boolean {
    if (!this.canCreate() || tranche.receivedAt || tranche.requestStatus === 'SENT') return false;
    const index = agreement.tranches.findIndex((item) => item.id === tranche.id);
    return agreement.tranches.slice(0, index).every((item) => item.receivedAt);
  }

  /** Une autre personne que celle qui a monté le dossier l'envoie au bailleur. */
  canSend(tranche: Tranche): boolean {
    return (
      this.canReport() &&
      tranche.requestStatus === 'PREPARED' &&
      !tranche.receivedAt &&
      tranche.requestedBy !== this.session.me()?.id
    );
  }

  preparedByMe(tranche: Tranche): boolean {
    return tranche.requestedBy === this.session.me()?.id;
  }

  startRequest(agreement: Agreement, tranche: Tranche): void {
    const index = agreement.tranches.findIndex((item) => item.id === tranche.id);
    const previous = index > 0 ? agreement.tranches[index - 1] : null;
    this.receiving.set(null);
    this.requesting.set(tranche);
    this.requestDocuments.set([...(tranche.requestDocumentIds ?? [])]);
    this.requestForm.reset({
      from: tranche.requestFrom ?? agreement.startDate,
      to: tranche.requestTo ?? today(),
      note:
        tranche.requestNote ??
        (previous
          ? `Les fonds de « ${previous.label} » étant justifiés, nous sollicitons le versement de « ${tranche.label} ».`
          : `Nous sollicitons le versement de « ${tranche.label} ».`),
    });
  }

  prepareRequest(agreement: Agreement): void {
    const tranche = this.requesting();
    const value = this.requestForm.getRawValue();
    if (!tranche || this.requestForm.invalid) {
      this.error.set('Indiquez la période justifiée.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api
      .prepareTrancheRequest(agreement.id, tranche.id, {
        from: value.from,
        to: value.to,
        note: value.note.trim(),
        documentIds: this.requestDocuments(),
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.requesting.set(null);
          this.success.set(
            `Demande de « ${tranche.label} » prête : le coordinateur ou le directeur l’envoie au bailleur.`,
          );
          this.load();
          this.openDossier(agreement, tranche);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.fail(error);
        },
      });
  }

  sendRequest(agreement: Agreement, tranche: Tranche): void {
    this.busy.set(true);
    this.error.set('');
    this.api.sendTrancheRequest(agreement.id, tranche.id, today()).subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(`Demande de « ${tranche.label} » envoyée au bailleur.`);
        this.load();
        if (this.dossier()?.tranche.id === tranche.id) this.openDossier(agreement, tranche);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.fail(error);
      },
    });
  }

  openDossier(agreement: Agreement, tranche: Tranche): void {
    this.report.set(null);
    this.api.trancheDossier(agreement.id, tranche.id).subscribe({
      next: (dossier) => this.dossier.set(dossier),
      error: (error: unknown) => this.fail(error),
    });
  }

  /** Part du budget prévu d'une activité déjà dépensée, à une décimale. */
  activityRate(activity: {
    readonly plannedBudget: number | null;
    readonly spent: number;
  }): number {
    return activity.plannedBudget
      ? Math.round((activity.spent / activity.plannedBudget) * 1000) / 10
      : 0;
  }

  // Rapport ---------------------------------------------------------------------------------

  loadReport(agreement: Agreement): void {
    const value = this.reportForm.getRawValue();
    this.dossier.set(null);
    this.api.financialReport(agreement.id, value.from, value.to).subscribe({
      next: (report) => this.report.set(report),
      error: (error: unknown) => this.fail(error),
    });
  }

  print(): void {
    globalThis.print();
  }

  private fail(error: unknown): void {
    this.error.set(ApiError.from(error).message);
  }
}
