import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  DestroyRef,
  OnInit,
  Output,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { debounceTime } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PartialCreationError } from '../http-project.repository';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ApiError } from '../../../../core/models/api-response';
import { ProjectStore } from '../project.store';
import { ProjectDraftService } from '../project-draft.service';
import type { PortfolioKind, ProjectMilestone } from '../project.model';
import { ProjectStructureEditorComponent } from '../project-structure-editor/project-structure-editor.component';
import { validateStructure, type StructureNode } from '../project-structure';

type StepKey = 'general' | 'scope' | 'resources' | 'structure' | 'milestones' | 'review';
const text = (max: number, required = false) =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(max),
      ...(required ? [Validators.required, Validators.pattern(/\S/)] : []),
    ],
  });
const ids = () => new FormControl<string[]>([], { nonNullable: true });

/**
 * Création complète d'un projet ou programme dans une modale, étape par étape.
 * L'édition d'un dossier existant reste assurée par PortfolioEditorComponent.
 */
@Component({
  selector: 'binov-project-quick-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    NzButtonModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    ProjectStructureEditorComponent,
  ],
  templateUrl: './project-quick-create.component.html',
  styleUrls: ['./project-quick-create.scss', './project-quick-create-rail.scss'],
})
export class ProjectQuickCreateComponent implements OnInit {
  readonly store = inject(ProjectStore);
  private readonly router = inject(Router);
  private readonly drafts = inject(ProjectDraftService);
  private readonly destroyRef = inject(DestroyRef);

  /** Date de la saisie reprise, affichée tant que l'utilisateur n'a pas tout effacé. */
  readonly resumedAt = signal<string | null>(null);
  readonly kind = input<PortfolioKind>('project');
  readonly initialProgram = input('');
  readonly error = signal('');
  /** Projet créé malgré l'échec d'une étape suivante : ne pas le recréer. */
  readonly createdId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly step = signal(0);
  readonly structure = signal<readonly StructureNode[]>([]);
  @Output() readonly created = new EventEmitter<void>();
  readonly currencies = ['XOF', 'EUR', 'USD', 'XAF', 'GNF', 'MRU', 'MAD'];
  readonly noun = computed(() => (this.kind() === 'project' ? 'projet' : 'programme'));
  readonly segment = computed(() => (this.kind() === 'project' ? 'projets' : 'programmes'));
  readonly programs = computed(() =>
    this.store.programs().filter((item) => item.status !== 'archived'),
  );
  readonly people = computed(() =>
    this.store.admin.projectPeople().filter((person) => person.status === 'active'),
  );
  readonly refs = computed(() => this.store.admin.projectReferences().filter((ref) => ref.active));
  private static readonly TITLES: Record<StepKey, string> = {
    general: 'Informations générales',
    scope: 'Périmètre',
    resources: 'Ressources et équipe',
    structure: 'Structure et budget',
    milestones: 'Échéances',
    review: 'Récapitulatif',
  };
  readonly stepKeys = computed<readonly StepKey[]>(() =>
    this.kind() === 'project'
      ? ['general', 'scope', 'resources', 'structure', 'milestones', 'review']
      : ['general', 'scope', 'resources', 'milestones', 'review'],
  );
  readonly steps = computed(() =>
    this.stepKeys().map((key) => ProjectQuickCreateComponent.TITLES[key]),
  );
  readonly stepKey = computed(() => this.stepKeys()[this.step()]);

  /** Une ligne sous chaque étape du rail : ce qu'on y renseigne. */
  private static readonly HINTS: Record<StepKey, string> = {
    general: 'Nom, objectif, dates',
    scope: 'Zones, partenaires, bailleurs',
    resources: 'Budget, responsable, équipe',
    structure: 'Axes, composantes, activités',
    milestones: 'Jalons clés',
    review: 'Vérifier puis créer',
  };
  readonly stepHints = computed(() =>
    this.stepKeys().map((key) => ProjectQuickCreateComponent.HINTS[key]),
  );
  readonly progress = computed(() =>
    Math.round((this.step() / Math.max(1, this.steps().length - 1)) * 100),
  );
  readonly stepFields: Partial<Record<StepKey, readonly (keyof typeof this.form.controls)[]>> = {
    general: ['name', 'code', 'objective', 'description', 'startDate', 'endDate', 'programId'],
    scope: ['zoneIds', 'sectorIds', 'partnerIds', 'fundingIds'],
    resources: ['budget', 'currency', 'beneficiaryTarget', 'leaderId', 'teamIds'],
    milestones: ['milestones'],
  };
  readonly form = new FormGroup(
    {
      code: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/)],
      }),
      name: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.minLength(3),
          Validators.maxLength(180),
        ],
      }),
      objective: text(3000, true),
      description: text(5000),
      startDate: text(10, true),
      endDate: text(10, true),
      programId: text(100),
      zoneIds: ids(),
      sectorIds: ids(),
      partnerIds: ids(),
      fundingIds: ids(),
      budget: new FormControl(0, {
        nonNullable: true,
        validators: [Validators.required, Validators.min(0), Validators.max(1e15)],
      }),
      currency: new FormControl('XOF', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^[A-Z]{3}$/)],
      }),
      beneficiaryTarget: new FormControl(0, {
        nonNullable: true,
        validators: [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)],
      }),
      leaderId: text(100, true),
      teamIds: ids(),
      milestones: new FormArray<
        FormGroup<{ title: FormControl<string>; date: FormControl<string> }>
      >([]),
    },
    {
      validators: (control) => {
        const start = control.get('startDate')?.value as string;
        const end = control.get('endDate')?.value as string;
        return start && end && end < start ? { period: true } : null;
      },
    },
  );

  ngOnInit(): void {
    const kind = this.kind();
    this.form.reset({
      currency: 'XOF',
      budget: 0,
      beneficiaryTarget: 0,
      zoneIds: [],
      sectorIds: [],
      partnerIds: [],
      fundingIds: [],
      teamIds: [],
    });
    this.form.controls.milestones.clear();
    this.structure.set([]);
    this.step.set(0);
    this.error.set('');
    this.form.controls.code.setValue(this.suggestCode(kind));
    const self = this.people().find((person) => person.id === this.store.context.user()?.id);
    if (self) this.form.controls.leaderId.setValue(self.id);
    if (kind === 'project' && this.initialProgram())
      this.form.controls.programId.setValue(this.initialProgram());
    this.form.markAsPristine();

    if (kind === 'project') {
      this.restoreDraft();
      this.autosave();
    }
  }

  // Brouillon --------------------------------------------------------------------------

  /** Ferme la fenêtre en gardant la saisie : elle sera reprise à la prochaine ouverture. */
  saveForLater(): void {
    this.storeDraft();
    this.created.emit();
  }

  /** Abandonne la saisie en cours et repart d'un formulaire vierge. */
  discardDraft(): void {
    this.drafts.clear();
    this.resumedAt.set(null);
    this.ngOnInitWithoutDraft();
  }

  private ngOnInitWithoutDraft(): void {
    this.restoring = true;
    this.ngOnInit();
    this.restoring = false;
  }

  private restoring = false;

  private restoreDraft(): void {
    if (this.restoring) return;

    const draft = this.drafts.read();
    if (!draft) return;

    const { milestones, ...values } = draft.values as Record<string, unknown> & {
      milestones?: ProjectMilestone[];
    };
    this.form.patchValue(values);
    (milestones ?? []).forEach((milestone) => this.addMilestone(milestone));
    this.structure.set(draft.structure);
    this.step.set(Math.min(draft.step, this.steps().length - 1));
    this.resumedAt.set(draft.savedAt);
    // La saisie reprise compte comme modifiée : elle reste protégée et sauvegardée.
    this.form.markAsDirty();
  }

  private autosaveStarted = false;

  /** Enregistre la saisie dans le navigateur à chaque modification (après une courte pause). */
  private autosave(): void {
    if (this.autosaveStarted) return;
    this.autosaveStarted = true;

    this.form.valueChanges
      .pipe(debounceTime(600), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.storeDraft());
  }

  private readonly saveOnStepOrStructure = effect(() => {
    this.step();
    this.structure();
    if (this.autosaveStarted && this.form.dirty) this.storeDraft();
  });

  private storeDraft(): void {
    // Un formulaire vierge (ou tout juste réinitialisé) ne crée pas de brouillon.
    if (this.kind() !== 'project' || !this.form.dirty) return;

    this.drafts.write({
      values: this.form.getRawValue(),
      structure: this.structure(),
      step: this.step(),
    });
  }
  suggestCode(kind: PortfolioKind): string {
    const prefix = `${kind === 'project' ? 'PRJ' : 'PRG'}-${new Date().getFullYear()}-`;
    let number = 1;
    while (
      this.store.records().some((item) => item.code === prefix + String(number).padStart(3, '0'))
    )
      number++;
    return prefix + String(number).padStart(3, '0');
  }
  options(types: readonly string[]) {
    const selected = [
      ...this.form.controls.zoneIds.value,
      ...this.form.controls.sectorIds.value,
      ...this.form.controls.partnerIds.value,
      ...this.form.controls.fundingIds.value,
    ];
    return this.refs().filter(
      (ref) => types.includes(ref.type) && (ref.active || selected.includes(ref.id)),
    );
  }
  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }
  addMilestone(value?: ProjectMilestone): void {
    if (this.form.controls.milestones.length >= 50) return;
    this.form.controls.milestones.push(
      new FormGroup({
        title: new FormControl(value?.title ?? '', {
          nonNullable: true,
          validators: [Validators.required, Validators.maxLength(160)],
        }),
        date: new FormControl(value?.date ?? '', {
          nonNullable: true,
          validators: [Validators.required],
        }),
      }),
    );
    this.form.markAsDirty();
  }
  removeMilestone(index: number): void {
    this.form.controls.milestones.removeAt(index);
    this.form.markAsDirty();
  }
  setStructure(next: readonly StructureNode[]): void {
    this.structure.set(next);
    this.form.markAsDirty();
  }
  stepIndex(key: StepKey): number {
    return this.stepKeys().indexOf(key);
  }
  goToStep(target: number): void {
    if (target < 0 || target >= this.steps().length) return;
    if (target > this.step())
      for (let index = 0; index < target; index++)
        if (!this.validateStep(index)) {
          this.step.set(index);
          return;
        }
    this.error.set('');
    this.step.set(target);
  }
  structureCounts() {
    const list = this.structure();
    return {
      axes: list.filter((node) => node.level === 'axis').length,
      components: list.filter((node) => node.level === 'component').length,
      subcomponents: list.filter((node) => node.level === 'subcomponent').length,
    };
  }
  values() {
    return this.form.getRawValue();
  }
  programName(): string {
    return (
      this.programs().find((item) => item.id === this.form.controls.programId.value)?.name ??
      'Projet autonome'
    );
  }
  validateStep(index: number): boolean {
    this.error.set('');
    const key = this.stepKeys()[index];
    const controls = (key && this.stepFields[key]) ?? [];
    controls.forEach((name) => this.form.controls[name].markAllAsTouched());
    if (controls.some((name) => this.form.controls[name].invalid)) {
      this.error.set('Vérifiez les champs de cette étape avant de continuer.');
      return false;
    }
    const value = this.form.getRawValue();
    if (key === 'general') {
      if (this.form.hasError('period')) {
        this.error.set('La date de fin doit être postérieure ou égale à la date de début.');
        return false;
      }
      if (this.store.records().some((item) => item.code === value.code.trim().toUpperCase())) {
        this.error.set('Cette référence est déjà utilisée. Choisissez-en une autre.');
        return false;
      }
      const program = this.programs().find((item) => item.id === value.programId);
      if (
        value.programId &&
        (!program || value.startDate < program.startDate || value.endDate > program.endDate)
      ) {
        this.error.set('La période doit être comprise dans celle du programme choisi.');
        return false;
      }
    }
    if (key === 'structure') {
      try {
        validateStructure(this.structure(), value.budget);
      } catch (error: unknown) {
        this.error.set(error instanceof Error ? error.message : 'Structure invalide.');
        return false;
      }
    }
    if (
      key === 'milestones' &&
      value.milestones.some(
        (item) => !item.title.trim() || item.date < value.startDate || item.date > value.endDate,
      )
    ) {
      this.error.set('Chaque échéance doit être comprise dans la période de l’intervention.');
      return false;
    }
    return true;
  }
  submit(): void {
    if (this.saving()) return;
    if (this.step() < this.steps().length - 1) {
      this.goToStep(this.step() + 1);
      return;
    }
    this.error.set('');
    for (let index = 0; index < this.steps().length - 1; index++)
      if (!this.validateStep(index)) {
        this.step.set(index);
        return;
      }
    const raw = this.form.getRawValue();
    const input = {
      ...raw,
      kind: this.kind(),
      structure: this.kind() === 'project' ? this.structure() : [],
    };

    this.saving.set(true);
    this.store.save(null, 0, input).subscribe({
      next: (result) => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.drafts.clear();
        this.created.emit();
        void this.router.navigate(['/tenant-workspace/modules/M01', this.segment(), result.id]);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
        if (error instanceof PartialCreationError) this.createdId.set(error.projectId);
      },
    });
  }

  /** Ouvre le projet créé malgré un échec partiel, pour le compléter. */
  openCreated(): void {
    const id = this.createdId();
    if (!id) return;
    this.form.markAsPristine();
    this.drafts.clear();
    this.created.emit();
    void this.router.navigate(['/tenant-workspace/modules/M01', this.segment(), id]);
  }
}
