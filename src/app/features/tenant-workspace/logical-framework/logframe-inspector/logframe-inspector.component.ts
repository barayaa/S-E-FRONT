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
import { RouterLink } from '@angular/router';
import { IndicatorApiService } from '../../indicators/indicator-api.service';
import type { IndicatorSummary } from '../../indicators/indicator-api.model';
import { ApiError } from '../../../../core/models/api-response';
import type { Activity } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import type { InspectorTarget } from '../logframe-page/logframe-page.component';
import {
  LEVELS,
  type Assumption,
  type Logframe,
  type LogframeLevel,
  type LogframeResult,
} from '../logframe.model';
import { LogframeService } from '../logframe.service';

/** Panneau latéral : création ou édition d'un résultat, hypothèses et activités liées. */
@Component({
  selector: 'binov-logframe-inspector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, NzButtonModule, NzInputModule],
  templateUrl: './logframe-inspector.component.html',
  styleUrl: './logframe-inspector.scss',
})
export class LogframeInspectorComponent {
  readonly target = input.required<InspectorTarget>();
  readonly logframe = input.required<Logframe>();
  readonly canEdit = input(false);

  readonly changed = output<void>();
  readonly closed = output<void>();
  readonly addChild = output<{ level: LogframeLevel; parentId: string }>();

  private readonly service = inject(LogframeService);
  private readonly projectDetails = inject(ProjectDetailsService);
  private readonly indicatorApi = inject(IndicatorApiService);

  readonly levels = LEVELS;
  readonly busy = signal(false);
  readonly error = signal('');
  readonly projectActivities = signal<readonly Activity[]>([]);
  readonly projectIndicators = signal<readonly IndicatorSummary[]>([]);

  /** Indicateurs cochés, enregistrés en une fois (le serveur remplace la liste). */
  readonly selectedIndicators = signal<ReadonlySet<string>>(new Set());

  readonly linkedIndicators = computed(() => {
    const ids = new Set(this.result()?.indicatorIds ?? []);
    return this.projectIndicators().filter((indicator) => ids.has(indicator.id));
  });

  readonly indicatorsDirty = computed(() => {
    const saved = new Set(this.result()?.indicatorIds ?? []);
    const selected = this.selectedIndicators();
    if (saved.size !== selected.size) return true;
    return [...selected].some((id) => !saved.has(id));
  });

  readonly result = computed<LogframeResult | null>(() => {
    const target = this.target();
    if (target.mode !== 'view') return null;
    // Toujours la version fraîche renvoyée par le serveur.
    return this.logframe().results.find((item) => item.id === target.result.id) ?? target.result;
  });
  readonly level = computed<LogframeLevel>(() => {
    const target = this.target();
    return target.mode === 'view' ? target.result.level : target.level;
  });
  readonly parentTitle = computed(() => {
    const target = this.target();
    const parentId = target.mode === 'view' ? target.result.parentResultId : target.parentId;
    return this.logframe().results.find((item) => item.id === parentId)?.title ?? '';
  });

  readonly linkedActivities = computed(() => {
    const ids = new Set(this.result()?.activityIds ?? []);
    return this.projectActivities().filter((activity) => ids.has(activity.id));
  });

  /** Cases cochées, modifiées localement puis enregistrées en une fois. */
  readonly selected = signal<ReadonlySet<string>>(new Set());
  readonly activityFilter = signal('');

  readonly activitiesDirty = computed(() => {
    const saved = new Set(this.result()?.activityIds ?? []);
    const selected = this.selected();
    if (saved.size !== selected.size) return true;
    return [...selected].some((id) => !saved.has(id));
  });

  readonly visibleActivities = computed(() => {
    const filter = this.activityFilter().trim().toLowerCase();
    return [...this.projectActivities()]
      .filter(
        (activity) =>
          !filter || `${activity.code ?? ''} ${activity.name}`.toLowerCase().includes(filter),
      )
      .sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '', 'fr', { numeric: true }));
  });

  /** Autres produits auxquels chaque activité est déjà liée (affiché à titre indicatif). */
  readonly otherProducts = computed(() => {
    const current = this.result()?.id;
    const map = new Map<string, string>();
    for (const item of this.logframe().results) {
      if (item.level !== 'PRODUIT' || item.id === current) continue;
      for (const id of item.activityIds ?? []) {
        const label = item.code || item.title;
        map.set(id, map.has(id) ? `${map.get(id)}, ${label}` : label);
      }
    }
    return map;
  });

  readonly form = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(30)] }),
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(300)],
    }),
    description: new FormControl('', { nonNullable: true }),
    verificationSources: new FormControl('', { nonNullable: true }),
  });

  readonly assumptionForm = new FormGroup({
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    assumptionType: new FormControl<'HYPOTHESIS' | 'EXTERNAL_CONDITION'>('HYPOTHESIS', {
      nonNullable: true,
    }),
  });

  constructor() {
    effect(() => {
      const target = this.target();
      untracked(() => this.fill(target));
    });

    // Les cases reprennent les liens enregistrés à chaque nouvelle version du produit.
    effect(() => {
      const ids = this.result()?.activityIds ?? [];
      untracked(() => this.selected.set(new Set(ids)));
    });

    effect(() => {
      const ids = this.result()?.indicatorIds ?? [];
      untracked(() => this.selectedIndicators.set(new Set(ids)));
    });

    // Indicateurs actifs du projet, proposés à tous les niveaux.
    effect(() => {
      const projectId = this.logframe().projectId;
      untracked(() =>
        this.indicatorApi.getByProject(projectId).subscribe({
          next: (indicators) =>
            this.projectIndicators.set(
              indicators
                .filter((indicator) => indicator.active)
                .sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true })),
            ),
          error: () => this.projectIndicators.set([]),
        }),
      );
    });

    // Les activités du projet ne sont utiles qu'aux produits.
    effect(() => {
      const projectId = this.logframe().projectId;
      const isProduct = this.level() === 'PRODUIT';
      untracked(() => {
        if (!isProduct) return;
        this.projectDetails.getActivities(projectId).subscribe({
          next: (activities) => this.projectActivities.set(activities),
          error: () => this.projectActivities.set([]),
        });
      });
    });
  }

  private fill(target: InspectorTarget): void {
    this.error.set('');
    const result = target.mode === 'view' ? target.result : null;
    this.form.reset({
      code: result?.code ?? '',
      title: result?.title ?? '',
      description: result?.description ?? '',
      verificationSources: result?.verificationSources ?? '',
    });
    if (this.canEdit()) this.form.enable();
    else this.form.disable();
  }

  // Résultat -------------------------------------------------------------------

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const target = this.target();
    const input = {
      ...this.form.getRawValue(),
      level: this.level(),
      parentResultId:
        target.mode === 'view' ? (target.result.parentResultId ?? '') : target.parentId,
    };
    const request$ =
      target.mode === 'view'
        ? this.service.updateResult(target.result.id, input)
        : this.service.createResult(this.logframe().id, input);

    this.run(request$, () => {
      this.form.markAsPristine();
      if (target.mode === 'create') this.closed.emit();
    });
  }

  remove(): void {
    const result = this.result();
    if (!result) return;
    const warning =
      result.level === 'PRODUIT' ? '' : ' Ses éléments enfants doivent être supprimés avant.';
    if (!globalThis.confirm(`Supprimer « ${result.title} » ?${warning}`)) return;
    this.run(this.service.deleteResult(result.id), () => this.closed.emit());
  }

  // Hypothèses -------------------------------------------------------------------

  addAssumption(): void {
    const result = this.result();
    this.assumptionForm.markAllAsTouched();
    if (!result || this.assumptionForm.invalid) return;

    this.run(this.service.addAssumption(result.id, this.assumptionForm.getRawValue()), () =>
      this.assumptionForm.reset({ assumptionType: 'HYPOTHESIS' }),
    );
  }

  removeAssumption(assumption: Assumption): void {
    const result = this.result();
    if (!result) return;
    this.run(this.service.deleteAssumption(result.id, assumption.id));
  }

  assumptionLabel(assumption: Assumption): string {
    return assumption.assumptionType === 'EXTERNAL_CONDITION' ? 'Condition externe' : 'Hypothèse';
  }

  // Activités liées (produits) ------------------------------------------------

  toggleActivity(id: string): void {
    this.selected.update((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  resetActivities(): void {
    this.selected.set(new Set(this.result()?.activityIds ?? []));
  }

  /** Le serveur remplace la liste entière : on envoie toutes les activités cochées. */
  saveActivities(): void {
    const result = this.result();
    if (!result) return;
    this.run(this.service.linkActivities(result.id, [...this.selected()]));
  }

  // Indicateurs ----------------------------------------------------------------------

  toggleIndicator(id: string): void {
    this.selectedIndicators.update((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  resetIndicators(): void {
    this.selectedIndicators.set(new Set(this.result()?.indicatorIds ?? []));
  }

  saveIndicators(): void {
    const result = this.result();
    if (!result) return;
    this.run(this.service.linkIndicators(result.id, [...this.selectedIndicators()]));
  }

  // Outils -------------------------------------------------------------------------

  requestChild(): void {
    const result = this.result();
    const child = LEVELS[this.level()].child;
    if (result && child) this.addChild.emit({ level: child, parentId: result.id });
  }

  private run(request$: Observable<unknown>, done?: () => void): void {
    this.busy.set(true);
    this.error.set('');

    request$.subscribe({
      next: () => {
        this.busy.set(false);
        done?.();
        this.changed.emit();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
