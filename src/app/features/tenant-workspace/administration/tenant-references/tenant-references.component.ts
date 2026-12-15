import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { GeoColumnComponent } from '../geography/geo-column/geo-column.component';
import { GEO_LEVELS, type GeoItem, type GeoLevel } from '../geography/geography.service';
import type { UnsavedTenantEditor } from '../tenant-access.guard';
import { TenantAdministrationStore } from '../tenant-administration.store';

/**
 * Référentiel géographique de l'organisation, parcouru niveau par niveau :
 * région, département, commune, village. Les bailleurs et partenaires se gèrent
 * depuis le module Projets.
 */
@Component({
  selector: 'binov-tenant-references',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, GeoColumnComponent],
  template: `
    <div class="page-stack">
      <binov-page-header
        title="Référentiel géographique"
        description="Les zones d’intervention utilisées par les projets, les affectations et la collecte."
      />

      <!-- Chemin sélectionné : on voit toujours où l'on se trouve. -->
      <section class="surface path-bar">
        <nav class="path" aria-label="Zone sélectionnée">
          <button type="button" class="crumb" (click)="reset()">Toutes les régions</button>
          @for (crumb of path(); track crumb.level) {
            <span class="sep" aria-hidden="true">›</span>
            <button type="button" class="crumb" [class.current]="$last" (click)="goTo(crumb.level)">
              <small>{{ crumb.label }}</small>
              {{ crumb.item.name }}
            </button>
          }
        </nav>
        <p class="hint">
          @if (canEdit()) {
            Cliquez sur un élément pour afficher ses subdivisions. Survolez-le pour le renommer ou
            le désactiver ; utilisez <strong>+</strong> pour en ajouter.
          } @else {
            Cliquez sur un élément pour afficher ses subdivisions.
          }
        </p>
      </section>

      <div class="columns">
        <binov-geo-column
          level="region"
          [step]="1"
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

      <p class="footnote">
        Un élément désactivé n’est plus proposé dans les formulaires, mais les projets qui
        l’utilisent déjà restent valides. Bailleurs et partenaires se gèrent depuis le module
        Projets.
      </p>
    </div>
  `,
  styles: `
    .path-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px 24px;
      padding: 12px 16px;
    }

    .path {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
    }

    .crumb {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      padding: 5px 10px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      font-size: 13px;
      font-weight: 600;
      color: #526178;
      cursor: pointer;

      small {
        font-size: 10.5px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: #94a3b8;
      }

      &:hover {
        background: #f1f5f9;
      }

      &.current {
        background: #eaf1ff;
        color: #1846a3;
      }
    }

    .sep {
      color: #cbd5e1;
    }

    .hint {
      margin: 0;
      font-size: 12px;
      color: #64748b;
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
      color: #94a3b8;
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
    }
  `,
})
export class TenantReferencesComponent implements UnsavedTenantEditor {
  private readonly store = inject(TenantAdministrationStore);

  readonly region = signal<GeoItem | null>(null);
  readonly department = signal<GeoItem | null>(null);
  readonly commune = signal<GeoItem | null>(null);

  readonly canEdit = computed(() => this.store.can('references.manage'));

  /** Fil d'Ariane des niveaux sélectionnés. */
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

  chooseRegion(item: GeoItem): void {
    this.region.set(item);
    this.department.set(null);
    this.commune.set(null);
  }

  chooseDepartment(item: GeoItem): void {
    this.department.set(item);
    this.commune.set(null);
  }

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

  /** Chaque ajout est enregistré aussitôt : rien n'est jamais en attente. */
  hasUnsavedChanges(): boolean {
    return false;
  }
}
