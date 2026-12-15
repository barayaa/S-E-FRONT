import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ApiClient } from '../../../../core/services/api-client';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { localToday } from '../../../../shared/utils/local-date';
import { severityOf } from '../../risks/risk-api.model';
import { ActivityListComponent } from '../activity-list/activity-list.component';
import { ActivitySheetComponent } from '../activity-sheet/activity-sheet.component';
import { BeneficiaryListComponent } from '../beneficiary-list/beneficiary-list.component';
import { DossierDocumentsComponent } from '../dossier-documents/dossier-documents.component';
import { DossierBeneficiariesComponent } from '../dossier-beneficiaries/dossier-beneficiaries.component';
import { DossierExpensesComponent } from '../dossier-expenses/dossier-expenses.component';
import { DossierFollowUpComponent } from '../dossier-follow-up/dossier-follow-up.component';
import { DossierIndicatorsComponent } from '../dossier-indicators/dossier-indicators.component';
import type { ComponentDossier } from './component-dossier.model';
import {
  activityGroups,
  count,
  isAlert,
  loadSynthesis,
  money,
  nodeKey,
  pct,
  spentRate,
  width,
  type ProjectSynthesis,
  type SynthesisDocument,
} from '../synthesis-data';

/** Onglets du dossier, dans l'ordre de lecture. */
type TabKey =
  | 'apercu'
  | 'activites'
  | 'beneficiaires'
  | 'indicateurs'
  | 'suivi'
  | 'finances'
  | 'documents';

/** Un point « à surveiller » de l'aperçu ; un clic ouvre l'onglet concerné. */
interface WatchItem {
  readonly level: 'bad' | 'warn' | 'info';
  readonly title: string;
  readonly text: string;
  readonly tab: TabKey;
}

/**
 * Dossier complet d'une composante. L'en-tête met le terrain avant l'argent ; le reste est
 * rangé en onglets : aperçu, activités, bénéficiaires, indicateurs, jalons et risques,
 * finances, documents. L'onglet (?onglet=) et l'activité ouverte (?activite=) sont dans
 * l'adresse : le retour arrière et le partage du lien les conservent.
 * Un onglet dont le module n'est pas accessible à l'utilisateur n'est pas affiché.
 * Les chiffres financiers viennent de /synthesis, le reste de /components/{id}/dossier.
 * Route : synthese/composantes/:componentKey ?activite=<id> pour déplier une activité.
 */
@Component({
  selector: 'binov-component-synthesis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ActivityListComponent,
    DossierDocumentsComponent,
    ActivitySheetComponent,
    BeneficiaryListComponent,
    DossierBeneficiariesComponent,
    DossierIndicatorsComponent,
    DossierFollowUpComponent,
    DossierExpensesComponent,
  ],
  templateUrl: './component-synthesis.component.html',
  styleUrl: './component-synthesis.scss',
})
export class ComponentSynthesisComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiClient);
  readonly context = inject(TenantWorkspaceContext);

  readonly data = signal<ProjectSynthesis | null>(null);
  readonly failed = signal(false);
  /** Dossier de la composante ; null pendant le chargement ou en cas d'échec. */
  readonly dossier = signal<ComponentDossier | null>(null);

  readonly componentKey = toSignal(this.route.paramMap.pipe(map((p) => p.get('componentKey'))));
  readonly openActivityId = toSignal(this.route.queryParamMap.pipe(map((p) => p.get('activite'))), {
    initialValue: null,
  });

  private readonly tabParam = toSignal(this.route.queryParamMap.pipe(map((p) => p.get('onglet'))), {
    initialValue: null,
  });

  /** Onglets visibles, avec le nombre d'éléments (null : pas de compteur). */
  readonly tabs = computed(() => {
    const d = this.dossier();
    const tabs: { key: TabKey; label: string; count: number | null }[] = [
      { key: 'apercu', label: 'Aperçu', count: null },
      { key: 'activites', label: 'Activités', count: this.activities().length },
    ];
    if (d?.beneficiaries)
      tabs.push({ key: 'beneficiaires', label: 'Bénéficiaires', count: d.beneficiaries.unique });
    if (d?.indicators)
      tabs.push({ key: 'indicateurs', label: 'Indicateurs', count: d.indicators.length });
    tabs.push({
      key: 'suivi',
      label: 'Jalons et risques',
      count: (d?.milestones.length ?? 0) + (d?.risks?.length ?? 0),
    });
    tabs.push({ key: 'finances', label: 'Finances', count: null });
    tabs.push({ key: 'documents', label: 'Documents', count: this.documents().length });
    return tabs;
  });

  /** Onglet ouvert : celui de l'adresse, « Activités » si on vient d'une alerte, sinon l'aperçu. */
  readonly tab = computed<TabKey>(() => {
    const wanted = this.tabParam();
    if (wanted && this.tabs().some((t) => t.key === wanted)) return wanted as TabKey;
    return this.openActivityId() ? 'activites' : 'apercu';
  });

  selectTab(key: TabKey): void {
    this.setParams({ onglet: key });
  }

  /** Ouvre (ou ferme avec null) la fiche d'une activité, sans changer d'onglet. */
  openActivity(id: string | null): void {
    this.setParams({ activite: id });
  }

  private setParams(params: Record<string, string | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  readonly projectId = computed(() => this.context.activeProject()?.id ?? null);

  readonly selectedActivity = computed(
    () => this.activities().find((a) => a.id === this.openActivityId()) ?? null,
  );

  activityInfo(id: string) {
    return this.dossier()?.activities.find((a) => a.id === id) ?? null;
  }

  readonly milestonesDone = computed(
    () => this.dossier()?.milestones.filter((m) => m.completedAt).length ?? 0,
  );

  /**
   * Aperçu « à surveiller » : activités et jalons en retard, risques ouverts élevés,
   * puis les trois prochains jalons. Au plus 8 lignes.
   */
  readonly watchList = computed((): WatchItem[] => {
    const d = this.dossier();
    if (!d) return [];
    const today = localToday();
    const items: WatchItem[] = [];
    for (const a of d.activities) {
      if (a.blockedReason) {
        items.push({
          level: 'bad',
          title: `${a.code} bloquée`,
          text: a.blockedReason,
          tab: 'activites',
        });
      } else if (a.endDate && a.endDate < today && a.status !== 'ACHEVEE') {
        items.push({ level: 'bad', title: `${a.code} en retard`, text: a.name, tab: 'activites' });
      }
    }
    const pending = d.milestones.filter((m) => !m.completedAt && m.plannedDate);
    for (const m of pending.filter((m) => m.plannedDate! < today)) {
      items.push({
        level: 'bad',
        title: 'Jalon dépassé',
        text: `${m.activityCode} · ${m.title}`,
        tab: 'suivi',
      });
    }
    for (const r of d.risks ?? []) {
      const level = severityOf(Number(r.criticality ?? 0));
      if (r.status !== 'CLOSED' && (level === 'HIGH' || level === 'CRITICAL')) {
        items.push({ level: 'warn', title: `Risque ${r.code}`, text: r.title, tab: 'suivi' });
      }
    }
    for (const m of pending.filter((m) => m.plannedDate! >= today).slice(0, 3)) {
      items.push({
        level: 'info',
        title: `Jalon le ${m.plannedDate!.split('-').reverse().join('/')}`,
        text: `${m.activityCode} · ${m.title}`,
        tab: 'suivi',
      });
    }
    return items.slice(0, 8);
  });

  readonly count = count;
  readonly money = money;
  readonly pct = pct;
  readonly width = width;
  readonly spentRate = spentRate;
  readonly isAlert = isAlert;

  constructor() {
    effect(() => this.load(this.context.activeProject()?.id ?? null));
    // Le dossier se charge dès que la composante est connue (après la synthèse).
    effect(() => this.loadDossier(this.context.activeProject()?.id ?? null, this.component()?.id));
  }

  readonly component = computed(
    () => this.data()?.components.find((c) => nodeKey(c) === this.componentKey()) ?? null,
  );

  readonly axis = computed(() => {
    const key = this.componentKey();
    const axis = this.data()?.axes.find((a) => a.children.some((c) => nodeKey(c) === key));
    return axis ? `${axis.code} · ${axis.name}` : '';
  });

  readonly groups = computed(() => {
    const component = this.component();
    return component ? activityGroups(component) : [];
  });

  /** Barres « budget et dépense » : la plus grosse sous-composante donne l'échelle. */
  readonly subBars = computed(() => {
    const subs = this.component()?.children ?? [];
    const max = Math.max(...subs.map((sub) => Math.max(sub.budget, sub.spent)), 1);
    return subs.map((sub) => ({
      label: `${sub.code} · ${sub.name}`,
      budget: sub.budget,
      spent: sub.spent,
      budgetWidth: (sub.budget / max) * 100,
      spentWidth: (Math.min(sub.spent, sub.budget) / max) * 100,
      overWidth: (Math.max(0, sub.spent - sub.budget) / max) * 100,
    }));
  });

  readonly activities = computed(() => this.groups().flatMap((group) => group.items));

  /** Documents de la composante (pièces, devis, preuves), via ses activités. */
  readonly documents = computed(() => {
    const id = this.component()?.id;
    return (this.data()?.documents ?? []).filter((doc) => doc.componentId === id);
  });

  private loadDossier(projectId: string | null, componentId: string | null | undefined): void {
    this.dossier.set(null);
    if (!projectId || !componentId) return;
    this.api
      .get<ComponentDossier>(`/projects/${projectId}/components/${componentId}/dossier`)
      .pipe(catchError(() => of(null)))
      .subscribe((value) => this.dossier.set(value));
  }

  private load(projectId: string | null): void {
    this.data.set(null);
    this.failed.set(false);
    if (!projectId) return;

    loadSynthesis(this.api, projectId)
      .pipe(
        catchError(() => {
          this.failed.set(true);
          return of(null);
        }),
      )
      .subscribe((value) => this.data.set(value));
  }
}
