import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import type { Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../../core/models/api-response';
import { GEO_LEVELS, GeographyService, type GeoItem, type GeoLevel } from '../geography.service';

/** Une colonne du référentiel géographique : les éléments d'un niveau pour un parent donné. */
@Component({
  selector: 'binov-geo-column',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LowerCasePipe, ReactiveFormsModule, NzButtonModule, NzInputModule],
  templateUrl: './geo-column.component.html',
  styleUrl: './geo-column.component.scss',
})
export class GeoColumnComponent {
  readonly level = input.required<GeoLevel>();
  /** Rang de la colonne, affiché comme une étape (1 à 4). */
  readonly step = input(1);
  /** Parent sélectionné dans la colonne précédente (vide pour les régions). */
  readonly parentId = input('');
  readonly selectedId = input('');
  readonly canEdit = input(false);

  readonly selectItem = output<GeoItem>();

  private readonly geography = inject(GeographyService);

  readonly items = signal<readonly GeoItem[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly showInactive = signal(false);

  readonly config = computed(() => GEO_LEVELS[this.level()]);
  readonly waitingForParent = computed(() => !!this.config().parentKey && !this.parentId());
  /** Élément en cours de renommage, modifié directement dans la liste. */
  readonly editingId = signal('');
  /** Formulaire d'ajout replié par défaut pour garder la liste lisible. */
  readonly adding = signal(false);

  readonly search = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.search.valueChanges, { initialValue: '' });

  readonly renameControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(150)],
  });

  readonly activeCount = computed(() => this.items().filter((item) => item.active).length);
  readonly inactiveCount = computed(() => this.items().length - this.activeCount());

  readonly visible = computed(() => {
    const term = normalize(this.term());
    return this.items()
      .filter((item) => item.active || this.showInactive())
      .filter((item) => normalize(`${item.code} ${item.name}`).includes(term));
  });

  readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(20)],
    }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)],
    }),
  });

  constructor() {
    effect(() => {
      const level = this.level();
      const parentId = this.parentId();
      untracked(() => this.load(level, parentId));
    });
  }

  private load(level = this.level(), parentId = this.parentId()): void {
    this.items.set([]);
    this.editingId.set('');
    this.search.reset();
    this.error.set('');
    if (this.waitingForParent()) return;

    this.loading.set(true);
    this.geography.getChildren(level, parentId).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  add(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;

    const input = { ...this.form.getRawValue(), active: true };
    this.run(this.geography.create(this.level(), this.parentId(), input), () => {
      this.form.reset();
      this.adding.set(false);
    });
  }

  startRename(item: GeoItem): void {
    this.renameControl.setValue(item.name);
    this.editingId.set(item.id);
  }

  cancelRename(): void {
    this.editingId.set('');
  }

  saveRename(item: GeoItem): void {
    const name = this.renameControl.value.trim();
    if (!name || name === item.name) {
      this.cancelRename();
      return;
    }

    const input = { code: item.code, name, active: item.active };
    this.run(this.geography.update(this.level(), item, input), () => this.cancelRename());
  }

  toggleAdding(): void {
    this.adding.update((value) => !value);
    this.form.reset();
  }

  /** Désactiver plutôt que supprimer : les données déjà rattachées restent valides. */
  toggleActive(item: GeoItem): void {
    const input = { code: item.code, name: item.name, active: !item.active };
    this.run(this.geography.update(this.level(), item, input));
  }

  private run(request$: Observable<unknown>, done?: () => void): void {
    this.busy.set(true);
    this.error.set('');

    request$.subscribe({
      next: () => {
        this.busy.set(false);
        done?.();
        this.load();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .trim();
}
