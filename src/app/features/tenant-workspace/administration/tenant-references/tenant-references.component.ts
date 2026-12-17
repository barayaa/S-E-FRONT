import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ApiError } from '../../../../core/models/api-response';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { GeoColumnComponent } from '../geography/geo-column/geo-column.component';
import {
  GEO_LEVELS,
  GeographyService,
  type GeoItem,
  type GeoLevel,
} from '../geography/geography.service';
import type { UnsavedTenantEditor } from '../tenant-access.guard';
import { TenantAdministrationStore } from '../tenant-administration.store';

/**
 * Référentiel géographique de l'organisation.
 *
 * Le pays se choisit dans un sélecteur avec recherche (il peut y en avoir des
 * dizaines) et se gère dans un panneau à part ; les quatre niveaux de travail
 * (région, département, commune, village) restent en colonnes.
 */
@Component({
  selector: 'binov-tenant-references',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzSelectModule,
    PageHeaderComponent,
    GeoColumnComponent,
  ],
  template: `
    <div class="page-stack">
      <binov-page-header
        title="Référentiel géographique"
        description="Les zones d’intervention utilisées par les projets, les affectations et la collecte."
      >
        @if (canEdit()) {
          <button nz-button (click)="managing.set(true)">Gérer les pays</button>
        }
      </binov-page-header>

      @if (error()) {
        <p class="notice-box is-error" role="alert">{{ error() }}</p>
      }

      <!-- Pays + chemin sélectionné : on voit toujours où l'on se trouve. -->
      <section class="surface path-bar">
        <div class="country">
          <label for="country-select">Pays</label>
          <nz-select
            id="country-select"
            nzShowSearch
            nzPlaceHolder="Choisir un pays"
            nzNotFoundContent="Aucun pays trouvé"
            [nzLoading]="loadingCountries()"
            [ngModel]="country()?.id ?? null"
            (ngModelChange)="chooseCountryById($event)"
          >
            @for (item of activeCountries(); track item.id) {
              <nz-option [nzValue]="item.id" [nzLabel]="item.name + ' (' + item.code + ')'" />
            }
          </nz-select>
        </div>

        @if (country()) {
          <nav class="path" aria-label="Zone sélectionnée">
            <button type="button" class="crumb" [class.current]="!path().length" (click)="reset()">
              Toutes les régions
            </button>
            @for (crumb of path(); track crumb.level) {
              <span class="sep" aria-hidden="true">›</span>
              <button
                type="button"
                class="crumb"
                [class.current]="$last"
                (click)="goTo(crumb.level)"
              >
                <small>{{ crumb.label }}</small>
                {{ crumb.item.name }}
              </button>
            }
          </nav>
        }
      </section>

      @if (country(); as current) {
        <div class="columns">
          <binov-geo-column
            level="region"
            [step]="1"
            [parentId]="current.id"
            [selectedId]="region()?.id ?? ''"
            [canEdit]="canEdit()"
            (selectItem)="chooseRegion($event)"
          />
          <binov-geo-column
            level="department"
            [step]="2"
            [parentId]="region()?.id ?? ''"
            [selectedId]="department()?.id ?? ''"
            [canEdit]="canEdit()"
            (selectItem)="chooseDepartment($event)"
          />
          <binov-geo-column
            level="commune"
            [step]="3"
            [parentId]="department()?.id ?? ''"
            [selectedId]="commune()?.id ?? ''"
            [canEdit]="canEdit()"
            (selectItem)="commune.set($event)"
          />
          <binov-geo-column
            level="village"
            [step]="4"
            [parentId]="commune()?.id ?? ''"
            [canEdit]="canEdit()"
          />
        </div>
      } @else if (!loadingCountries()) {
        <p class="surface empty-hint">
          @if (canEdit()) {
            Aucun pays enregistré. Utilisez « Gérer les pays » pour en ajouter un.
          } @else {
            Aucun pays enregistré.
          }
        </p>
      }

      <p class="footnote">
        Un élément désactivé n’est plus proposé dans les formulaires, mais les projets qui
        l’utilisent déjà restent valides. Bailleurs et partenaires se gèrent depuis le module
        Projets.
      </p>
    </div>

    <!-- Gestion des pays : liste avec recherche, ajout, renommage, désactivation. -->
    <nz-drawer
      nzTitle="Pays"
      [nzWidth]="440"
      [nzVisible]="managing()"
      (nzOnClose)="closeManager()"
    >
      <ng-container *nzDrawerContent>
        <p class="drawer-hint">Cliquez sur un pays pour afficher ses régions.</p>
        <binov-geo-column
          class="drawer-column"
          level="country"
          [step]="1"
          [selectedId]="country()?.id ?? ''"
          [canEdit]="canEdit()"
          (selectItem)="chooseCountry($event); closeManager()"
        />
      </ng-container>
    </nz-drawer>
  `,
  styles: `
    .path-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px 24px;
      padding: 12px 16px;
    }

    .country {
      display: flex;
      align-items: center;
      gap: 10px;

      label {
        font-size: 12px;
        font-weight: 600;
        color: var(--binov-gray-600);
      }

      nz-select {
        width: 260px;
      }
    }

    .path {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      padding-left: 20px;
      border-left: 1px solid var(--binov-gray-200);
    }

    .crumb {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      padding: 5px 10px;
      border: 0;
      border-radius: var(--binov-radius-lg);
      background: transparent;
      font-size: 13px;
      font-weight: 600;
      color: var(--binov-gray-700);
      cursor: pointer;

      small {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--binov-gray-400);
      }

      &:hover {
        background: var(--binov-gray-50);
      }

      &.current {
        background: var(--binov-blue-50);
        color: var(--binov-blue-800);
      }
    }

    .sep {
      color: var(--binov-gray-300);
    }

    .columns {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
      align-items: stretch;
    }

    .footnote {
      margin: 0;
      font-size: 12px;
      color: var(--binov-gray-400);
    }

    .drawer-hint {
      margin: 0 0 12px;
      font-size: 12px;
      color: var(--binov-gray-600);
    }

    @media (max-width: 1200px) {
      .columns {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .columns {
        grid-template-columns: 1fr;
      }

      .path {
        padding-left: 0;
        border-left: 0;
      }

      .country nz-select {
        width: 100%;
      }
    }
  `,
})
export class TenantReferencesComponent implements UnsavedTenantEditor {
  private readonly store = inject(TenantAdministrationStore);
  private readonly geography = inject(GeographyService);

  readonly countries = signal<readonly GeoItem[]>([]);
  readonly loadingCountries = signal(true);
  readonly managing = signal(false);
  readonly error = signal('');

  readonly country = signal<GeoItem | null>(null);
  readonly region = signal<GeoItem | null>(null);
  readonly department = signal<GeoItem | null>(null);
  readonly commune = signal<GeoItem | null>(null);

  readonly canEdit = computed(() => this.store.can('references.manage'));

  /** Un pays désactivé n'est plus proposé dans le sélecteur. */
  readonly activeCountries = computed(() => this.countries().filter((item) => item.active));

  /** Fil d'Ariane des niveaux sélectionnés sous le pays. */
  readonly path = computed(() => {
    const crumbs: { level: GeoLevel; label: string; item: GeoItem }[] = [];
    const steps: [GeoLevel, GeoItem | null][] = [
      ['region', this.region()],
      ['department', this.department()],
      ['commune', this.commune()],
    ];

    for (const [level, item] of steps) {
      if (!item) break;
      crumbs.push({ level, label: GEO_LEVELS[level].label, item });
    }
    return crumbs;
  });

  constructor() {
    this.loadCountries();
  }

  /** Recharge les pays ; garde le pays courant s'il est encore actif, sinon prend le premier. */
  private loadCountries(): void {
    this.loadingCountries.set(true);
    this.geography.getChildren('country').subscribe({
      next: (items) => {
        this.countries.set(items);
        this.loadingCountries.set(false);
        const current = this.activeCountries().find((item) => item.id === this.country()?.id);
        const next = current ?? this.activeCountries()[0] ?? null;
        if (next?.id !== this.country()?.id) this.chooseCountry(next);
        else this.country.set(next);
      },
      error: (error: unknown) => {
        this.loadingCountries.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  chooseCountryById(id: string | null): void {
    this.chooseCountry(this.countries().find((item) => item.id === id) ?? null);
  }

  chooseCountry(item: GeoItem | null): void {
    this.country.set(item);
    this.reset();
  }

  chooseRegion(item: GeoItem): void {
    this.region.set(item);
    this.department.set(null);
    this.commune.set(null);
  }

  chooseDepartment(item: GeoItem): void {
    this.department.set(item);
    this.commune.set(null);
  }

  /** Revient à la liste des régions du pays courant. */
  reset(): void {
    this.region.set(null);
    this.department.set(null);
    this.commune.set(null);
  }

  /** Revenir à un niveau du fil d'Ariane efface les sélections plus fines. */
  goTo(level: GeoLevel): void {
    if (level === 'region') this.department.set(null);
    if (level !== 'commune') this.commune.set(null);
  }

  /** Les pays ajoutés ou renommés dans le panneau apparaissent dans le sélecteur. */
  closeManager(): void {
    this.managing.set(false);
    this.loadCountries();
  }

  /** Chaque ajout est enregistré aussitôt : rien n'est jamais en attente. */
  hasUnsavedChanges(): boolean {
    return false;
  }
}
