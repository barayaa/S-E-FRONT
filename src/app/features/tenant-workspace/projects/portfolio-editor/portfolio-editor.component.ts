import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { CurrencyPipe } from '@angular/common';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { ApiError } from '../../../../core/models/api-response';
import { ProjectStore } from '../project.store';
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
@Component({
  selector: 'binov-portfolio-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzSelectModule,
    NzStepsModule,
    CurrencyPipe,
    DisplayDatePipe,
    PageHeaderComponent,
    ProjectStructureEditorComponent,
  ],
  templateUrl: './portfolio-editor.component.html',
  styleUrl: './portfolio-editor.scss',
})
export class PortfolioEditorComponent {
  readonly store = inject(ProjectStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  private readonly data = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly id = computed(() => this.params().get('id'));
  readonly kind = computed(() => this.data()['kind'] as PortfolioKind);
  readonly noun = computed(() => (this.kind() === 'project' ? 'projet' : 'programme'));
  readonly segment = computed(() => (this.kind() === 'project' ? 'projets' : 'programmes'));
  readonly item = computed(() =>
    this.store.records().find((item) => item.id === this.id() && item.kind === this.kind()),
  );
  readonly currencies = ['XOF', 'EUR', 'USD', 'XAF', 'GNF', 'MRU', 'MAD'];
  readonly error = signal('');
  readonly saving = signal(false);
  readonly step = signal(0);
  readonly structure = signal<readonly StructureNode[]>([]);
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
    this.stepKeys().map((key) => PortfolioEditorComponent.TITLES[key]),
  );
  readonly stepKey = computed(() => this.stepKeys()[this.step()]);
  private readonly stepFields: Partial<
    Record<StepKey, readonly (keyof typeof this.form.controls)[]>
  > = {
    general: ['name', 'code', 'objective', 'description', 'startDate', 'endDate', 'programId'],
    scope: ['zoneIds', 'sectorIds', 'partnerIds', 'fundingIds'],
    resources: ['budget', 'currency', 'beneficiaryTarget', 'leaderId', 'teamIds'],
    milestones: ['milestones'],
  };
  private revision = 0;
  private boundKey = '';
  private tenantAtOpen = '';
  private actorAtOpen = '';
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
  readonly people = computed(() =>
    this.store.admin
      .projectPeople()
      .filter(
        (user) =>
          user.status === 'active' ||
          this.form.controls.teamIds.value.includes(user.id) ||
          this.form.controls.leaderId.value === user.id,
      ),
  );
  readonly refs = computed(() => this.store.admin.projectReferences());
  readonly programs = computed(() =>
    this.store.programs().filter((item) => item.status !== 'archived'),
  );
  constructor() {
    effect(() => {
      const key = `${this.store.context.organization()?.id}/${this.store.context.user()?.id}/${this.id()}/${this.kind()}`;
      const item = this.item();
      untracked(() => {
        if (this.boundKey === key) return;
        this.boundKey = key;
        this.tenantAtOpen = this.store.context.organization()?.id ?? '';
        this.actorAtOpen = this.store.context.user()?.id ?? '';
        this.revision = item?.revision ?? 0;
        this.error.set('');
        this.step.set(0);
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
        if (!this.id()) {
          this.form.controls.code.setValue(this.suggestCode());
          const self = this.store.admin
            .projectPeople()
            .find(
              (person) => person.id === this.store.context.user()?.id && person.status === 'active',
            );
          if (self) this.form.controls.leaderId.setValue(self.id);
        }
        if (!this.id() && this.kind() === 'project')
          this.form.controls.programId.setValue(this.query().get('programme') ?? '');
        if (item) {
          this.form.patchValue({
            ...item,
            milestones: [],
            zoneIds: [...item.zoneIds],
            sectorIds: [...item.sectorIds],
            partnerIds: [...item.partnerIds],
            fundingIds: [...item.fundingIds],
            teamIds: [...item.teamIds],
          });
          item.milestones.forEach((milestone) => this.addMilestone(milestone, false));
          this.structure.set(item.structure ?? []);
        }
        this.form.markAsPristine();
        if (item && this.kind() === 'project' && this.query().get('etape') === 'structure')
          this.step.set(this.stepKeys().indexOf('structure'));
      });
    });
  }
  suggestCode(): string {
    const prefix = `${this.kind() === 'project' ? 'PRJ' : 'PRG'}-${new Date().getFullYear()}-`;
    let number = 1;
    while (
      this.store.records().some((item) => item.code === prefix + String(number).padStart(3, '0'))
    )
      number++;
    return prefix + String(number).padStart(3, '0');
  }
  readonly codeLocked = computed(
    () =>
      !!this.item() &&
      (this.item()?.status !== 'draft' ||
        this.store.records().some((record) => record.programId === this.id())),
  );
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
  addMilestone(value?: ProjectMilestone, dirty = true): void {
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
    if (dirty) this.form.markAsDirty();
  }
  removeMilestone(index: number): void {
    this.form.controls.milestones.removeAt(index);
    this.form.markAsDirty();
  }
  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }
  stepIndex(key: StepKey): number {
    return this.stepKeys().indexOf(key);
  }
  setStructure(next: readonly StructureNode[]): void {
    this.structure.set(next);
    this.form.markAsDirty();
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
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
    controls.forEach((key) => this.form.controls[key].markAllAsTouched());
    if (controls.some((key) => this.form.controls[key].invalid)) {
      this.error.set('Vérifiez les champs de cette étape avant de continuer.');
      return false;
    }
    const value = this.form.getRawValue();
    if (key === 'general') {
      if (this.form.hasError('period')) {
        this.error.set('La date de fin doit être postérieure ou égale à la date de début.');
        return false;
      }
      if (
        this.store
          .records()
          .some((item) => item.id !== this.id() && item.code === value.code.trim().toUpperCase())
      ) {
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
  goToStep(target: number): void {
    if (target < 0 || target >= this.steps().length) return;
    if (target > this.step()) {
      for (let index = 0; index < target; index++) {
        if (!this.validateStep(index)) {
          this.step.set(index);
          return;
        }
      }
    }
    this.error.set('');
    this.step.set(target);
  }
  save(): void {
    if (this.saving()) return;
    if (this.step() < this.steps().length - 1) {
      this.goToStep(this.step() + 1);
      return;
    }
    this.error.set('');
    if (
      this.tenantAtOpen !== this.store.context.organization()?.id ||
      this.actorAtOpen !== this.store.context.user()?.id
    ) {
      this.error.set('Votre contexte a changé. Rouvrez le formulaire.');
      return;
    }
    for (let index = 0; index < this.steps().length - 1; index++) {
      if (!this.validateStep(index)) {
        this.step.set(index);
        return;
      }
    }
    const input = {
      ...this.form.getRawValue(),
      kind: this.kind(),
      ...(this.kind() === 'project' ? { structure: this.structure() } : {}),
    };

    this.saving.set(true);
    this.store.save(this.id(), this.revision, input).subscribe({
      next: (result) => {
        this.saving.set(false);
        this.form.markAsPristine();
        void this.router.navigate(['/tenant-workspace/modules/M01', this.segment(), result.id]);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
