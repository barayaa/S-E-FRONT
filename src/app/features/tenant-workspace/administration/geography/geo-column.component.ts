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
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Observable } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../core/models/api-response';
import { GEO_LEVELS, GeographyService, type GeoItem, type GeoLevel } from './geography.service';

/** Une colonne du référentiel géographique : les éléments d'un niveau pour un parent donné. */
@Component({
  selector: 'binov-geo-column',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzButtonModule, NzInputModule],
  templateUrl: './geo-column.component.html',
  styleUrl: './geo-column.component.scss',
})
export class GeoColumnComponent {
  readonly level = input.required<GeoLevel>();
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
  readonly visible = computed(() =>
    this.items().filter((item) => item.active || this.showInactive()),
  );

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
    this.run(this.geography.create(this.level(), this.parentId(), input), () => this.form.reset());
  }

  rename(item: GeoItem): void {
    const name = globalThis.prompt(`Nouveau nom pour « ${item.name} » :`, item.name);
    if (!name?.trim() || name.trim() === item.name) return;
    this.run(
      this.geography.update(this.level(), item, { code: item.code, name, active: item.active }),
    );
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
