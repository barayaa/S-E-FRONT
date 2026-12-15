import { paginate } from '../../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../../shared/table/table-pager/table-pager.component';
import { ListToolsComponent } from '../../../../../shared/table/list-tools/list-tools.component';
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
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../../core/models/api-response';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { ProjectStore } from '../../project.store';
import {
  PARTNER_TYPES,
  FundingPartnersService,
  type FundingPartner,
  type PartnerKind,
} from './funding-partners.service';

const LABELS: Record<PartnerKind, { plural: string; singular: string; article: string }> = {
  donors: { plural: 'Bailleurs', singular: 'bailleur', article: 'le bailleur' },
  partners: { plural: 'Partenaires', singular: 'partenaire', article: 'le partenaire' },
  sectors: { plural: 'Secteurs', singular: 'secteur', article: 'le secteur' },
};

/** Page « Bailleurs, partenaires et secteurs » : référentiels utilisés dans les fiches projet. */
@Component({
  selector: 'binov-funding-partners',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablePagerComponent,
    ListToolsComponent,
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
  ],
  templateUrl: './funding-partners.component.html',
  styleUrls: ['../../details/project-tab.scss', './funding-partners.component.scss'],
})
export class FundingPartnersComponent {
  /** Ordre inversé par le bouton ⇅. */
  readonly reversed = signal(false);
  readonly partnerPager = paginate(() =>
    this.reversed() ? [...this.visible()].reverse() : this.visible(),
  );
  private readonly store = inject(ProjectStore);
  private readonly service = inject(FundingPartnersService);

  readonly kinds: readonly PartnerKind[] = ['donors', 'partners', 'sectors'];
  readonly labels = LABELS;
  readonly types = PARTNER_TYPES;

  readonly kind = signal<PartnerKind>('donors');
  readonly items = signal<readonly FundingPartner[]>([]);
  readonly showArchived = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly formOpen = signal(false);
  readonly editing = signal<FundingPartner | null>(null);

  readonly canEdit = computed(() => this.store.admin.can('module.M01.update'));
  readonly typeOptions = computed(() => Object.entries(PARTNER_TYPES[this.kind()]));

  readonly query = signal('');
  readonly view = signal<'cards' | 'table'>(
    (localStorage.getItem('binov.partners.view') as 'cards' | 'table' | null) ?? 'cards',
  );
  private readonly rememberView = effect(() =>
    localStorage.setItem('binov.partners.view', this.view()),
  );

  readonly visible = computed(() => {
    const term = this.query().trim().toLowerCase();
    return this.items().filter(
      (item) =>
        (this.showArchived() || item.active) &&
        (!term ||
          [item.name, item.code, item.country, item.contactName]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(term))),
    );
  });

  readonly stats = computed(() => {
    const items = this.items();
    const active = items.filter((item) => item.active);
    return {
      active: active.length,
      archived: items.length - active.length,
      projects: active.reduce((sum, item) => sum + (item.projectCount ?? 0), 0),
      countries: new Set(active.map((item) => item.country).filter(Boolean)).size,
    };
  });

  private readonly hues = ['#1f5fd6', '#10a37f', '#f59e0b', '#8b5cf6', '#ef4444', '#0ea5e9'];

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter((word) => word.length > 2 || /^[A-Z]/.test(word))
      .slice(0, 2)
      .map((word) => word[0]!.toUpperCase())
      .join('');
  }

  hue(name: string): string {
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return this.hues[hash % this.hues.length]!;
  }

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    code: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(50)] }),
    type: new FormControl('', { nonNullable: true }),
    country: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(100)] }),
    contactName: new FormControl('', { nonNullable: true }),
    contactEmail: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    contactPhone: new FormControl('', { nonNullable: true }),
    website: new FormControl('', { nonNullable: true }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(5000)],
    }),
  });

  constructor() {
    effect(() => {
      const kind = this.kind();
      untracked(() => this.load(kind));
    });
  }

  select(kind: PartnerKind): void {
    this.cancel();
    this.success.set('');
    this.kind.set(kind);
  }

  load(kind = this.kind()): void {
    this.loading.set(true);
    this.error.set('');

    this.service.getAll(kind).subscribe({
      next: (items) => {
        this.items.set([...items].sort((a, b) => a.name.localeCompare(b.name, 'fr')));
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset();
    this.formOpen.set(true);
  }

  openEdit(item: FundingPartner): void {
    this.editing.set(item);
    this.form.reset({
      name: item.name,
      code: item.code ?? '',
      type: item.type ?? '',
      country: item.country ?? '',
      contactName: item.contactName ?? '',
      contactEmail: item.contactEmail ?? '',
      contactPhone: item.contactPhone ?? '',
      website: item.website ?? '',
      description: item.description ?? '',
    });
    this.formOpen.set(true);
  }

  cancel(): void {
    this.formOpen.set(false);
    this.editing.set(null);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    const kind = this.kind();
    // Le code d'un secteur est obligatoire côté serveur.
    if (kind === 'sectors' && !this.form.controls.code.value.trim()) {
      this.error.set('Le code du secteur est obligatoire.');
      return;
    }

    const item = this.editing();
    const request$ = item
      ? this.service.update(kind, item.id, this.form.getRawValue())
      : this.service.create(kind, this.form.getRawValue());

    this.execute(request$, `${capitalize(LABELS[kind].article)} a été enregistré.`, () =>
      this.cancel(),
    );
  }

  archive(item: FundingPartner): void {
    const kind = this.kind();
    const reason =
      kind === 'sectors'
        ? ''
        : globalThis.prompt(`Motif d’archivage de « ${item.name} » (facultatif) :`);
    if (reason === null) return;

    this.execute(this.service.archive(kind, item, reason), `« ${item.name} » est archivé.`);
  }

  restore(item: FundingPartner): void {
    this.execute(this.service.restore(this.kind(), item), `« ${item.name} » est restauré.`);
  }

  /** Après chaque modification, les listes des formulaires projet sont rechargées. */
  private execute(
    request$: ReturnType<FundingPartnersService['restore']>,
    message: string,
    done?: () => void,
  ): void {
    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.success.set(message);
        done?.();
        this.load();
        this.store.admin.refreshCurrent();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
