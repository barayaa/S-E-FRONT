import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { CatalogStore } from '../../catalog/catalog.store';
import { OrganizationStore } from '../organization.store';
import {
  INVITATION_STATUS,
  LICENSE_STATUS,
  ORGANIZATION_STATUS,
  PROVISIONING_STATUS,
} from '../organization.model';
import { OrganizationLifecycleComponent } from '../organization-lifecycle/organization-lifecycle.component';
import type { AdministrativeEvent } from '../organization.model';
import { GENERAL_FIELDS, CONTACT_FIELDS } from '../organization.fields';

const SECTIONS = [
  { key: 'overview', label: 'Vue d’ensemble' },
  { key: 'information', label: 'Informations générales' },
  { key: 'license', label: 'Licence' },
  { key: 'modules', label: 'Modules' },
  { key: 'provisioning', label: 'Provisionnement' },
  { key: 'administrators', label: 'Administrateurs' },
  { key: 'lifecycle', label: 'Cycle de vie' },
  { key: 'history', label: 'Historique' },
] as const;
@Component({
  selector: 'binov-organization-detail',
  standalone: true,
  imports: [
    OrganizationLifecycleComponent,
    DatePipe,
    RouterLink,
    NzButtonModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    LoadingStateComponent,
    EmptyStateComponent,
    IconComponent,
  ],
  templateUrl: './organization-detail.component.html',
  styleUrl: './organization-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationDetailComponent {
  private readonly lifecycleEditor = viewChild(OrganizationLifecycleComponent);
  readonly store = inject(OrganizationStore);
  readonly catalog = inject(CatalogStore);
  readonly licenseStore = this.store.licenseStore;
  readonly linkedLicense = computed(() =>
    this.licenseStore.forOrganization(this.organization()?.id ?? ''),
  );
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly organization = computed(() => this.store.find(this.params().get('id') ?? ''));
  readonly sections = SECTIONS;
  readonly section = computed(
    () => SECTIONS.find((item) => item.key === this.query().get('section'))?.key ?? 'overview',
  );
  readonly requestedAction = computed(() => this.query().get('operation'));
  readonly historyEntries = computed<readonly AdministrativeEvent[]>(() =>
    [
      ...(this.organization()?.history ?? []),
      ...(this.linkedLicense()?.history.map((event) => ({
        id: `license-${event.id}`,
        title: event.title,
        date: event.date,
        detail: event.detail,
      })) ?? []),
    ].sort((a, b) => b.date.localeCompare(a.date)),
  );
  readonly notice = computed(() => this.query().get('notice'));
  readonly statuses = ORGANIZATION_STATUS;
  readonly licenses = LICENSE_STATUS;
  readonly provisions = PROVISIONING_STATUS;
  readonly invitations = INVITATION_STATUS;
  readonly informationFields = GENERAL_FIELDS;
  readonly contactFields = CONTACT_FIELDS;
  readonly nextSteps = computed(() => {
    const org = this.organization();
    if (!org) return [];
    if (org.status === 'active')
      return [
        'Suivre la validité de la licence et les modules attribués.',
        'Suspendre l’accès depuis le cycle de vie si nécessaire.',
      ];
    if (org.status === 'suspended')
      return [
        'Examiner le motif de suspension et la validité de la licence.',
        'Réactiver depuis le cycle de vie lorsque les conditions sont réunies.',
      ];
    if (org.status === 'archived')
      return [
        'Consulter les informations et les historiques conservés.',
        'Restaurer le dossier avant toute nouvelle opération.',
      ];
    return [
      'Configurer et valider la licence, puis attribuer les modules autorisés.',
      org.provisioning === 'failed'
        ? 'Examiner l’échec de préparation et organiser une reprise contrôlée.'
        : org.provisioning === 'running'
          ? 'Attendre et vérifier la fin de préparation de l’environnement.'
          : 'Provisionner la base dédiée et vérifier l’environnement métier.',
      'Inviter l’administrateur client, puis vérifier les conditions d’activation.',
    ];
  });
  constructor() {
    this.store.load();
    this.catalog.load();
  }
  hasUnsavedChanges(): boolean {
    return this.lifecycleEditor()?.hasUnsavedChanges() ?? false;
  }
  selectSection(key: (typeof SECTIONS)[number]['key']): void {
    if (
      key !== 'lifecycle' &&
      this.hasUnsavedChanges() &&
      !globalThis.confirm('Quitter sans enregistrer le motif de cette opération ?')
    )
      return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { section: key, notice: null, operation: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
