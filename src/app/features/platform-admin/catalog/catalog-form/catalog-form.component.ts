import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { finalize, startWith } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { IconComponent, IconName } from '../../../../shared/components/icon/icon.component';
import { CatalogStore } from '../catalog.store';
import {
  MODULE_ICONS,
  ModuleCategory,
  ModuleInformation,
  ModuleDependency,
  ModuleInteraction,
} from '../catalog-module.model';
import {
  CatalogValidationError,
  MODULE_CODE_PATTERN,
  MODULE_VERSION_PATTERN,
  moduleIssues,
} from '../catalog.rules';

const requiredText = (max: number, value = ''): FormControl<string> =>
  new FormControl(value, {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.maxLength(max),
      (control) => (control.value.trim() ? null : { required: true }),
    ],
  });
function dependencyGroup(value?: ModuleDependency) {
  return new FormGroup({
    moduleId: requiredText(100, value?.moduleId),
    minimumVersion: new FormControl(value?.minimumVersion ?? '', {
      nonNullable: true,
      validators: [Validators.pattern(MODULE_VERSION_PATTERN)],
    }),
  });
}
function interactionGroup(value?: ModuleInteraction) {
  return new FormGroup({
    moduleId: requiredText(100, value?.moduleId),
    direction: new FormControl<'consumes' | 'provides'>(value?.direction ?? 'consumes', {
      nonNullable: true,
    }),
    description: requiredText(500, value?.description),
  });
}
@Component({
  selector: 'binov-catalog-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    LoadingStateComponent,
    EmptyStateComponent,
    IconComponent,
  ],
  templateUrl: './catalog-form.component.html',
  styleUrl: './catalog-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogFormComponent {
  readonly store = inject(CatalogStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly id = computed(() => this.params().get('id'));
  readonly module = computed(() => this.store.find(this.id() ?? ''));
  readonly editing = computed(() => this.id() !== null);
  readonly candidates = computed(() =>
    this.store.modules().filter((item) => item.id !== this.id()),
  );
  readonly icons = MODULE_ICONS;
  readonly section = signal<'information' | 'relations'>(
    this.route.snapshot.queryParamMap.get('section') === 'dependencies'
      ? 'relations'
      : 'information',
  );
  readonly attempted = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly savedId = signal('');
  readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(MODULE_CODE_PATTERN)],
    }),
    name: requiredText(120),
    category: new FormControl<ModuleCategory>('complementary', { nonNullable: true }),
    version: new FormControl('0.1.0', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(MODULE_VERSION_PATTERN)],
    }),
    icon: new FormControl<IconName>('layers', { nonNullable: true }),
    description: requiredText(2000),
    objectives: requiredText(2000),
    featureText: requiredText(4200),
    dependencies: new FormArray<ReturnType<typeof dependencyGroup>>([]),
    interactions: new FormArray<ReturnType<typeof interactionGroup>>([]),
  });
  private readonly values = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
  );
  readonly information = computed<ModuleInformation>(() => {
    this.values();
    const value = this.form.getRawValue();
    return {
      code: value.code.trim().toUpperCase(),
      name: value.name,
      category: value.category,
      version: value.version.trim(),
      icon: value.icon,
      description: value.description,
      objectives: value.objectives,
      features: value.featureText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      dependencies: value.dependencies.map((item) => ({ ...item, validation: 'proposed' })),
      interactions: value.interactions.map((item) => ({ ...item, validation: 'proposed' })),
    };
  });
  readonly issues = computed(() =>
    moduleIssues(this.information(), this.id() ?? '__new_module__', this.store.modules()),
  );
  readonly relationIssues = computed(() =>
    this.issues().filter((item) => item.field === 'dependencies' || item.field === 'interactions'),
  );
  private hydratedId = '';
  constructor() {
    this.store.load();
    effect(() => {
      const module = this.module();
      if (!module || module.id === this.hydratedId) return;
      this.hydratedId = module.id;
      this.savedId.set('');
      this.error.set('');
      this.attempted.set(false);
      this.form.controls.dependencies.clear();
      this.form.controls.interactions.clear();
      for (const dependency of module.dependencies)
        this.form.controls.dependencies.push(dependencyGroup(dependency));
      for (const interaction of module.interactions)
        this.form.controls.interactions.push(interactionGroup(interaction));
      this.form.patchValue({
        code: module.code,
        name: module.name,
        category: module.category,
        version: module.version,
        icon: module.icon,
        description: module.description,
        objectives: module.objectives,
        featureText: module.features.join('\n'),
      });
      if (module.systemDefined) this.form.controls.category.disable();
      else this.form.controls.category.enable();
      this.form.markAsPristine();
      this.form.markAsUntouched();
    });
  }
  addDependency(): void {
    this.form.controls.dependencies.push(dependencyGroup());
    this.form.markAsDirty();
  }
  removeDependency(index: number): void {
    this.form.controls.dependencies.removeAt(index);
    this.form.markAsDirty();
  }
  addInteraction(): void {
    this.form.controls.interactions.push(interactionGroup());
    this.form.markAsDirty();
  }
  removeInteraction(index: number): void {
    this.form.controls.interactions.removeAt(index);
    this.form.markAsDirty();
  }
  messages(field: keyof ModuleInformation): readonly string[] {
    return this.issues()
      .filter((issue) => issue.field === field)
      .map((issue) => issue.message);
  }
  invalid(
    key:
      | 'code'
      | 'name'
      | 'category'
      | 'version'
      | 'icon'
      | 'description'
      | 'objectives'
      | 'featureText',
  ): boolean {
    const control = this.form.controls[key];
    const field = key === 'featureText' ? 'features' : key;
    return (
      (control.touched || this.attempted()) && (control.invalid || this.messages(field).length > 0)
    );
  }
  normalizeCode(): void {
    if (!this.editing())
      this.form.controls.code.setValue(this.form.controls.code.value.trim().toUpperCase());
  }
  submit(): void {
    if (
      this.saving() ||
      this.savedId() ||
      !this.store.loaded() ||
      this.store.loading() ||
      (this.editing() && !this.module())
    )
      return;
    this.attempted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.issues().length) {
      this.section.set(
        this.issues().some(
          (issue) => issue.field !== 'dependencies' && issue.field !== 'interactions',
        )
          ? 'information'
          : 'relations',
      );
      return;
    }
    this.error.set('');
    this.saving.set(true);
    const request = this.editing()
      ? this.store.update(this.id() ?? '', this.information())
      : this.store.create(this.information());
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (module) => {
          this.savedId.set(module.id);
          this.form.markAsPristine();
          void this.router
            .navigate(['/platform-admin/catalogue', module.id], {
              queryParams: { notice: this.editing() ? 'updated' : 'created' },
            })
            .then((success) => {
              if (!success)
                this.error.set('Module enregistré. Ouvrez sa fiche avec le lien ci-dessous.');
            })
            .catch(() =>
              this.error.set(
                'Module enregistré. La navigation a échoué ; ouvrez sa fiche ci-dessous.',
              ),
            );
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof CatalogValidationError
              ? error.message
              : 'L’enregistrement a échoué. Vos saisies sont conservées ; vous pouvez réessayer.',
          ),
      });
  }
}
