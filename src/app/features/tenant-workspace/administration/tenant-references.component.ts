import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { GeoColumnComponent } from './geography/geo-column.component';
import type { GeoItem } from './geography/geography.service';
import type { UnsavedTenantEditor } from './tenant-access.guard';
import { TenantAdministrationStore } from './tenant-administration.store';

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
    <binov-page-header
      title="Référentiel géographique"
      description="Les zones d’intervention utilisées par les projets, les affectations et la collecte."
    />

    <div class="columns">
      <binov-geo-column
        level="region"
        [selectedId]="region()?.id ?? ''"
        [canEdit]="canEdit()"
        (selectItem)="chooseRegion($event)"
      />
      <binov-geo-column
        level="department"
        [parentId]="region()?.id ?? ''"
        [selectedId]="department()?.id ?? ''"
        [canEdit]="canEdit()"
        (selectItem)="chooseDepartment($event)"
      />
      <binov-geo-column
        level="commune"
        [parentId]="department()?.id ?? ''"
        [selectedId]="commune()?.id ?? ''"
        [canEdit]="canEdit()"
        (selectItem)="commune.set($event)"
      />
      <binov-geo-column level="village" [parentId]="commune()?.id ?? ''" [canEdit]="canEdit()" />
    </div>
  `,
  styles: `
    .columns {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      align-items: stretch;
    }

    @media (max-width: 1100px) {
      .columns {
        grid-template-columns: repeat(2, minmax(0, 1fr));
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

  chooseRegion(item: GeoItem): void {
    this.region.set(item);
    this.department.set(null);
    this.commune.set(null);
  }

  chooseDepartment(item: GeoItem): void {
    this.department.set(item);
    this.commune.set(null);
  }

  /** Chaque ajout est enregistré aussitôt : rien n'est jamais en attente. */
  hasUnsavedChanges(): boolean {
    return false;
  }
}
