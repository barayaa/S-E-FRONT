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
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import type { Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import {
  CONNECTOR_PROVIDERS,
  type Connector,
  type ConnectorInput,
  type ConnectorProvider,
  type ConnectorSyncResult,
  type FormItem,
  type Question,
  type SourceField,
} from '../collection-api.model';
import { CollectionApiService } from '../collection-api.service';
import {
  META_FIELDS,
  META_LABELS,
  importableQuestions,
} from '../collection-import/collection-import';

/** Aide à la saisie de la référence du formulaire source, selon la plateforme. */
const SOURCE_HINTS: Record<ConnectorProvider, string> = {
  KOBO: 'Identifiant de l’asset Kobo (dans l’adresse du formulaire, ex. aBcDeFgHiJkLmN).',
  ODK_CENTRAL: 'Identifiant du projet et du formulaire ODK Central, ex. 3/enquete_menage.',
};

const SECRET_LABELS: Record<ConnectorProvider, string> = {
  KOBO: 'Jeton d’API Kobo',
  ODK_CENTRAL: 'Mot de passe du compte de service',
};

/**
 * Connecteurs KoboToolbox / ODK Central : le serveur récupère lui-même les nouvelles
 * soumissions (à la demande ou périodiquement) ; le jeton ne revient jamais au navigateur.
 * Les collectes importées arrivent soumises et suivent le circuit de validation habituel.
 */
@Component({
  selector: 'binov-connectors-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    DisplayDatePipe,
    StatusBadgeComponent,
  ],
  templateUrl: './connectors-panel.component.html',
  styleUrl: './connectors-panel.scss',
})
export class ConnectorsPanelComponent {
  readonly projectId = input.required<string>();
  readonly forms = input.required<readonly FormItem[]>();
  /** Des collectes ont été importées : la page appelante recharge sa liste. */
  readonly imported = output<void>();

  readonly context = inject(TenantWorkspaceContext);
  private readonly api = inject(CollectionApiService);

  readonly providers = CONNECTOR_PROVIDERS;
  readonly providerCodes = Object.keys(CONNECTOR_PROVIDERS) as ConnectorProvider[];
  readonly sourceHints = SOURCE_HINTS;
  readonly secretLabels = SECRET_LABELS;
  readonly metaFields = META_FIELDS;
  readonly metaLabels = META_LABELS;

  readonly connectors = signal<readonly Connector[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  /** Formulaire de création ou de modification ouvert (null : fermé ; 'new' : création). */
  readonly editing = signal<Connector | 'new' | null>(null);

  /** Correspondance des champs en cours, pour un connecteur testé. */
  readonly mappingFor = signal<Connector | null>(null);
  readonly sourceFields = signal<readonly SourceField[]>([]);
  readonly questions = signal<readonly Question[]>([]);
  readonly mapping = signal<Readonly<Record<string, string>>>({});

  readonly lastSync = signal<{ id: string; result: ConnectorSyncResult } | null>(null);

  /** Seuls les formulaires publiés peuvent recevoir des collectes. */
  readonly publishedForms = computed(() =>
    this.forms().filter((form) => form.publishedVersionNumber !== null),
  );

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(160)],
    }),
    provider: new FormControl<ConnectorProvider>('KOBO', { nonNullable: true }),
    formId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    serverUrl: new FormControl('https://kf.kobotoolbox.org', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^https?:\/\/\S+$/)],
    }),
    sourceRef: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    username: new FormControl('', { nonNullable: true }),
    secret: new FormControl('', { nonNullable: true }),
    autoSync: new FormControl(false, { nonNullable: true }),
  });

  readonly provider = signal<ConnectorProvider>('KOBO');

  constructor() {
    effect(() => {
      const projectId = this.projectId();
      untracked(() => this.load(projectId));
    });

    this.form.controls.provider.valueChanges.subscribe((provider) => this.provider.set(provider));
  }

  // Lecture ------------------------------------------------------------------------------

  load(projectId = this.projectId()): void {
    this.loading.set(true);
    this.api.connectors(projectId).subscribe({
      next: (items) => {
        this.connectors.set(items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  formTitle(formId: string): string {
    return this.forms().find((form) => form.id === formId)?.title ?? 'Formulaire inconnu';
  }

  // Création et modification -----------------------------------------------------------

  openCreate(): void {
    this.closeMapping();
    this.form.reset({
      provider: 'KOBO',
      serverUrl: 'https://kf.kobotoolbox.org',
      formId: this.publishedForms()[0]?.id ?? '',
    });
    this.provider.set('KOBO');
    this.editing.set('new');
  }

  openEdit(connector: Connector): void {
    this.closeMapping();
    this.form.reset({
      name: connector.name,
      provider: connector.provider,
      formId: connector.formId,
      serverUrl: connector.serverUrl,
      sourceRef: connector.sourceRef,
      username: connector.username ?? '',
      secret: '',
      autoSync: connector.autoSync,
    });
    this.provider.set(connector.provider);
    this.editing.set(connector);
  }

  cancelEdit(): void {
    this.editing.set(null);
  }

  save(): void {
    this.form.markAllAsTouched();
    const editing = this.editing();
    if (this.form.invalid || !editing) return;

    const value = this.form.getRawValue();
    if (editing === 'new' && !value.secret.trim()) {
      this.error.set(`${SECRET_LABELS[value.provider]} : obligatoire.`);
      return;
    }
    if (value.provider === 'ODK_CENTRAL' && !value.username.trim()) {
      this.error.set('ODK Central : indiquez l’e-mail du compte de service.');
      return;
    }

    const input: ConnectorInput = {
      name: value.name.trim(),
      formId: value.formId,
      serverUrl: value.serverUrl.trim(),
      sourceRef: value.sourceRef.trim(),
      username: value.username.trim(),
      autoSync: value.autoSync,
      ...(value.secret.trim() ? { secret: value.secret.trim() } : {}),
    };

    const request$ =
      editing === 'new'
        ? this.api.createConnector(this.projectId(), { ...input, provider: value.provider })
        : this.api.updateConnector(editing.id, input);

    this.run(request$, 'Le connecteur est enregistré.', () => this.editing.set(null));
  }

  toggleActive(connector: Connector): void {
    this.run(
      this.api.updateConnector(connector.id, { active: !connector.active }),
      connector.active ? 'Le connecteur est suspendu.' : 'Le connecteur est réactivé.',
    );
  }

  remove(connector: Connector): void {
    const confirmed = globalThis.confirm(
      `Supprimer le connecteur « ${connector.name} » ? Les collectes déjà importées sont conservées.`,
    );
    if (!confirmed) return;

    this.run(this.api.deleteConnector(connector.id), 'Le connecteur est supprimé.');
  }

  // Test et correspondance des champs -------------------------------------------------------

  /** Teste la connexion, puis propose la correspondance des champs. */
  openMapping(connector: Connector): void {
    this.editing.set(null);
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    this.api.sourceFields(connector.id).subscribe({
      next: (fields) => {
        this.sourceFields.set(fields);
        this.mapping.set({ ...connector.fieldMapping });
        this.mappingFor.set(connector);
        this.loadQuestions(connector.formId);
        this.busy.set(false);
        this.success.set(
          `Connexion réussie : ${fields.length} champ(s) dans le formulaire source.`,
        );
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  closeMapping(): void {
    this.mappingFor.set(null);
    this.sourceFields.set([]);
    this.questions.set([]);
  }

  setMapping(target: string, event: Event): void {
    const path = (event.target as HTMLSelectElement).value;
    const next = { ...this.mapping() };
    if (path) next[target] = path;
    else delete next[target];
    this.mapping.set(next);
  }

  saveMapping(): void {
    const connector = this.mappingFor();
    if (!connector) return;

    this.run(
      this.api.updateConnector(connector.id, { fieldMapping: this.mapping() }),
      'La correspondance des champs est enregistrée.',
      () => this.closeMapping(),
    );
  }

  private loadQuestions(formId: string): void {
    this.api.publishedForm(formId).subscribe({
      next: (published) => this.questions.set(importableQuestions(published.questions)),
      error: () => this.questions.set([]),
    });
  }

  // Synchronisation ----------------------------------------------------------------------

  sync(connector: Connector): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    this.lastSync.set(null);

    this.api.syncConnector(connector.id).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.lastSync.set({ id: connector.id, result });
        if (result.imported > 0) this.imported.emit();
        this.load();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  statusTone(connector: Connector): 'success' | 'warning' | 'danger' | 'neutral' {
    switch (connector.lastStatus) {
      case 'SUCCESS':
        return 'success';
      case 'PARTIAL':
        return 'warning';
      case 'FAILED':
        return 'danger';
      default:
        return 'neutral';
    }
  }

  statusLabel(connector: Connector): string {
    switch (connector.lastStatus) {
      case 'SUCCESS':
        return 'Réussie';
      case 'PARTIAL':
        return 'Partielle';
      case 'FAILED':
        return 'En échec';
      default:
        return 'Jamais synchronisé';
    }
  }

  // Outils -------------------------------------------------------------------------------

  private run(request$: Observable<unknown>, message: string, done?: () => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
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
