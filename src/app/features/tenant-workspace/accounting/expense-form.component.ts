import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../core/services/tenant-workspace-context';
import { ProjectStore } from '../projects/project.store';
import type { Activity } from '../projects/details/project-details.model';
import { ProjectDetailsService } from '../projects/details/project-details.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EvidenceFieldComponent } from '../documents/evidence-field.component';
import { amount } from './accounting-format';
import {
  EXPENSE_KINDS,
  type BudgetLineExecution,
  type Expense,
  type ExpenseKind,
  type FinanceSettings,
  type Supplier,
} from './expenses-api.model';
import { ExpensesApiService } from './expenses-api.service';
import { AuthSessionService } from '../../../core/services/auth-session.service';

const BASE = '/tenant-workspace/modules/M11';

/**
 * Demande de dépense : création, ou modification du brouillon par son auteur. Le disponible
 * de chaque ligne et le plafond des petites dépenses sont affichés avant l'envoi ; le serveur
 * refait tous les contrôles à la soumission.
 */
@Component({
  selector: 'binov-expense-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    EvidenceFieldComponent,
  ],
  templateUrl: './expense-form.component.html',
  styleUrls: [
    '../workspace-common.scss',
    './accounting.scss',
    './expenses.scss',
    './expense-form.scss',
    './expense-summary.scss',
  ],
})
export class ExpenseFormComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(ExpensesApiService);
  private readonly projects = inject(ProjectDetailsService);
  /** Charge le portefeuille : les listes de projets en dépendent, même en lien direct. */
  private readonly portfolio = inject(ProjectStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly amount = amount;
  readonly base = BASE;
  readonly kinds = Object.entries(EXPENSE_KINDS) as [ExpenseKind, string][];

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly id = computed(() => this.params().get('id'));

  readonly existing = signal<Expense | null>(null);
  readonly lines = signal<readonly BudgetLineExecution[]>([]);
  readonly settings = signal<FinanceSettings | null>(null);
  readonly quotes = signal<string[]>([]);
  readonly suppliers = signal<readonly Supplier[]>([]);
  /** Activités du projet : la dépense s'y rattache pour le suivi par activité. */
  readonly activities = signal<readonly Activity[]>([]);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = new FormGroup({
    kind: new FormControl<ExpenseKind>('PURCHASE_ORDER', { nonNullable: true }),
    projectId: new FormControl(this.context.activeProject()?.id ?? '', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    budgetLineId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    object: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    justification: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(5000)],
    }),
    estimatedAmount: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    /** Achat : le bon de commande est émis à son nom dès l'approbation. */
    supplierId: new FormControl('', { nonNullable: true }),
    activityId: new FormControl('', { nonNullable: true }),
  });

  /**
   * Valeurs brutes : en modification, le circuit et le projet sont désactivés, et
   * `valueChanges` les omettrait (champ Devis masqué, lignes budgétaires vidées).
   */
  readonly values = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });

  readonly kind = computed(() => this.values().kind ?? 'PURCHASE_ORDER');
  readonly projectId = computed(() => this.values().projectId ?? '');
  readonly selectedLine = computed(
    () => this.lines().find((line) => line.budgetLineId === this.values().budgetLineId) ?? null,
  );

  readonly kindCards = [
    {
      code: 'PURCHASE_ORDER' as ExpenseKind,
      icon: '🧾',
      title: 'Achat avec bon de commande',
      text: 'Fournitures, prestations, travaux. Payé sur facture.',
    },
    {
      code: 'PETTY' as ExpenseKind,
      icon: '🪙',
      title: 'Petite dépense',
      text: 'Frais courants payés en caisse, sous le plafond.',
    },
    {
      code: 'ADVANCE' as ExpenseKind,
      icon: '🧳',
      title: 'Avance pour une mission',
      text: 'Argent remis avant, justifié avec les pièces après.',
    },
  ];
  readonly kindTitle = computed(
    () => this.kindCards.find((card) => card.code === this.kind())?.title ?? '',
  );

  // Fournisseur : recherche, choix, ajout rapide (comptable ou réglages finance).
  private readonly session = inject(AuthSessionService);
  readonly supplierQuery = signal('');
  readonly addingSupplier = signal(false);
  readonly canAddSupplier = computed(
    () => this.session.has('expense:impute') || this.session.has('finance:settings'),
  );
  readonly selectedSupplier = computed(
    () => this.suppliers().find((item) => item.id === this.values().supplierId) ?? null,
  );
  readonly filteredSuppliers = computed(() => {
    const query = this.supplierQuery().trim().toLowerCase();
    const list = [...this.suppliers()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    if (!query) return list.slice(0, 6);
    return list.filter((item) =>
      [item.name, item.taxId, item.phone, item.address].some((field) =>
        (field ?? '').toLowerCase().includes(query),
      ),
    );
  });

  chooseSupplier(id: string): void {
    this.form.controls.supplierId.setValue(id);
    this.supplierQuery.set('');
  }

  createSupplier(name: string, taxId: string, phone: string, address: string): void {
    if (!name.trim()) {
      this.error.set('Indiquez au moins le nom du fournisseur.');
      return;
    }
    this.api
      .createSupplier({
        name: name.trim(),
        taxId: taxId.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
      })
      .subscribe({
        next: (supplier) => {
          this.suppliers.update((list) => [...list, supplier]);
          this.addingSupplier.set(false);
          this.chooseSupplier(supplier.id);
        },
        error: (error: unknown) => this.error.set(ApiError.from(error).message),
      });
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter((word) => word.length > 2)
      .slice(0, 2)
      .map((word) => word[0]!.toUpperCase())
      .join('');
  }

  supplierLine(supplier: Supplier): string {
    return (
      [supplier.address, supplier.phone, supplier.taxId ? 'NIF ' + supplier.taxId : null]
        .filter(Boolean)
        .join(' · ') || 'Coordonnées non renseignées'
    );
  }

  /** Disponible de la ligne une fois cette demande engagée. */
  readonly afterRequest = computed(() => {
    const line = this.selectedLine();
    return line ? line.available - (this.values().estimatedAmount ?? 0) : null;
  });

  share(value: number): number {
    const budget = this.selectedLine()?.budget ?? 0;
    return budget > 0 ? Math.max(0, Math.min(100, (value / budget) * 100)) : 0;
  }

  /** Avertissements affichés avant l'envoi (le serveur décide). */
  readonly warnings = computed(() => {
    const messages: string[] = [];
    const value = this.values().estimatedAmount ?? 0;
    const settings = this.settings();
    const line = this.selectedLine();

    if (settings && this.kind() === 'PETTY' && value > settings.pettyExpenseCeiling) {
      messages.push(
        `Au-delà de ${amount(settings.pettyExpenseCeiling)}, une petite dépense est refusée : passez par un bon de commande.`,
      );
    }
    if (line && value > line.available) {
      messages.push(
        `Le montant dépasse le disponible de la ligne ${line.code} (${amount(line.available)} ${line.currency}).`,
      );
    }
    return messages;
  });

  constructor() {
    this.api.suppliers().subscribe({
      next: (suppliers) => this.suppliers.set(suppliers.filter((item) => item.active)),
      error: () => this.suppliers.set([]),
    });
    this.api.settings().subscribe({
      next: (settings) => this.settings.set(settings),
      error: () => this.settings.set(null),
    });

    effect(() => {
      const projectId = this.projectId();
      untracked(() => this.loadLines(projectId));
    });

    const id = this.id();
    if (id) this.loadExisting(id);
  }

  private loadLines(projectId: string): void {
    if (!projectId) {
      this.lines.set([]);
      this.activities.set([]);
      return;
    }
    this.projects.getActivities(projectId).subscribe({
      next: (activities) => this.activities.set(activities),
      error: () => this.activities.set([]),
    });
    this.api.budgetExecution(projectId).subscribe({
      next: (lines) => this.lines.set(lines),
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  private loadExisting(id: string): void {
    this.api.get(id).subscribe({
      next: (expense) => {
        this.existing.set(expense);
        this.quotes.set([...expense.quoteDocumentIds]);
        this.form.reset({
          kind: expense.kind,
          projectId: expense.projectId,
          budgetLineId: expense.budgetLineId,
          object: expense.object,
          justification: expense.justification ?? '',
          estimatedAmount: expense.estimatedAmount,
          supplierId: expense.supplierId ?? '',
          activityId: expense.activityId ?? '',
        });
        this.form.controls.kind.disable();
        this.form.controls.projectId.disable();
      },
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set('Complétez le projet, la ligne budgétaire, l’objet et le montant.');
      return;
    }

    const value = this.form.getRawValue();
    if (value.kind !== 'PETTY' && !value.activityId) {
      this.error.set(
        'Choisissez l’activité que finance cette dépense (obligatoire pour un achat ou une avance).',
      );
      return;
    }
    if (value.kind === 'PURCHASE_ORDER' && !value.supplierId) {
      this.error.set('Choisissez le fournisseur : le bon de commande sera émis à son nom.');
      return;
    }
    const input = {
      budgetLineId: value.budgetLineId,
      object: value.object.trim(),
      justification: value.justification.trim(),
      estimatedAmount: value.estimatedAmount ?? 0,
      quoteDocumentIds: this.quotes(),
      supplierId: value.kind === 'PURCHASE_ORDER' ? value.supplierId || null : null,
      activityId: value.activityId || null,
    };
    const existing = this.existing();
    const request$ = existing
      ? this.api.update(existing.id, input)
      : this.api.create({ ...input, kind: value.kind, projectId: value.projectId });

    this.saving.set(true);
    this.error.set('');
    request$.subscribe({
      next: (saved) =>
        void this.router.navigate([BASE, 'depenses', saved.id], { replaceUrl: true }),
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
