import {
  aggregateIndicator,
  indicatorProgress,
  type Indicator,
  type Measurement,
} from '../indicators/indicator.model';
import {
  FRAMEWORK_STATUSES,
  RESULT_LEVELS,
  type LogicalFramework,
} from '../logical-framework/logical-framework.model';
import {
  ACTIVITY_STATUSES,
  MILESTONE_KINDS,
  VALIDATION_STATES,
  type ExecutionActivity,
} from '../execution/execution.model';
import { STRUCTURE_LEVELS, type StructureNode } from '../../../core/models/tenant-workspace';
import type { ResultIndicatorLink } from '../logical-framework/result-indicator-links';
import {
  structureChildren,
  structureDescendantIds,
  structureLabel,
  structurePath,
} from '../projects/project-structure';
import type {
  ActivityLine,
  FinanceLine,
  IndicatorLine,
  MilestoneLine,
  ReportContent,
  ReportPeriod,
  ReportScope,
  ReportSectionId,
  ScopeChildLine,
} from './reporting.model';
import { REPORT_SECTIONS } from './reporting.model';
export interface ReportSources {
  readonly project: {
    readonly name: string;
    readonly startDate: string;
    readonly endDate: string;
    readonly currency?: string;
    readonly budget?: number;
  };
  readonly structure?: readonly StructureNode[];
  readonly links?: readonly ResultIndicatorLink[];
  readonly access: { readonly M02: boolean; readonly M03: boolean; readonly M05: boolean };
  readonly framework: LogicalFramework | null;
  readonly indicators: readonly Indicator[];
  readonly measurements: readonly Measurement[];
  readonly activities: readonly ExecutionActivity[];
  readonly notices: readonly string[];
}
const today = () => new Date().toISOString().slice(0, 10);
export const inPeriod = (date: string, period: ReportPeriod): boolean =>
  !!date && (!period.from || date >= period.from) && (!period.to || date <= period.to);
const overlaps = (start: string, end: string, period: ReportPeriod): boolean =>
  (!period.to || start <= period.to) && (!period.from || end >= period.from);
export function periodMeasurements(
  measurements: readonly Measurement[],
  period: ReportPeriod,
): readonly Measurement[] {
  return measurements.filter(
    (item) => item.status === 'approved' && inPeriod(item.endDate, period),
  );
}
/** Identifiants des éléments du périmètre (descendants inclus) ; null pour tout le projet ou si l'élément n'existe plus. */
export function scopeIds(source: ReportSources, scopeId: string): ReadonlySet<string> | null {
  const structure = source.structure ?? [];
  return scopeId && structure.some((node) => node.id === scopeId)
    ? new Set(structureDescendantIds(structure, scopeId))
    : null;
}
/** Indicateurs rattachés (via un résultat M02 de la version retenue) au périmètre ; null si aucun filtrage. */
export function scopeIndicatorIds(
  source: ReportSources,
  scopeId: string,
): ReadonlySet<string> | null {
  const ids = scopeIds(source, scopeId);
  if (!ids) return null;
  const nodes = (source.framework?.nodes ?? []).filter(
    (node) => !!node.structureId && ids.has(node.structureId),
  );
  const nodeIds = new Set(nodes.map((node) => node.id));
  return new Set([
    ...nodes.flatMap((node) => node.indicatorIds ?? []),
    ...(source.links ?? [])
      .filter((link) => link.frameworkId === source.framework?.id && nodeIds.has(link.nodeId))
      .map((link) => link.indicatorId),
  ]);
}
function buildScope(
  source: ReportSources,
  scopeId: string,
  ids: ReadonlySet<string> | null,
  items: readonly ExecutionActivity[],
): ReportScope | undefined {
  const structure = source.structure ?? [];
  if (!structure.length) return undefined;
  const node = ids ? structure.find((item) => item.id === scopeId) : undefined;
  const currency = source.project.currency ?? '';
  const sum = (list: readonly ExecutionActivity[], key: 'budget' | 'spent'): number | null =>
    currency && source.access.M05
      ? list
          .filter((item) => item.currency === currency)
          .reduce((total, item) => total + item[key], 0)
      : null;
  const line = (
    id: string,
    label: string,
    level: string,
    allocated: number | null,
    list: readonly ExecutionActivity[],
  ): ScopeChildLine => ({
    id,
    label,
    level,
    allocated,
    committed: sum(list, 'budget'),
    spent: sum(list, 'spent'),
    activities: list.length,
  });
  const children = structureChildren(structure, node?.id ?? '').map((child) => {
    const childIds = new Set(structureDescendantIds(structure, child.id));
    return line(
      child.id,
      `${child.code} · ${child.title}`,
      STRUCTURE_LEVELS[child.level],
      child.budget,
      items.filter((item) => !!item.structureId && childIds.has(item.structureId)),
    );
  });
  const direct = node
    ? items.filter((item) => item.structureId === node.id)
    : items.filter((item) => !item.structureId);
  if (direct.length && (children.length || !node))
    children.push(
      line(
        '',
        node ? 'Rattachées directement au périmètre' : 'Sans rattachement à la structure',
        '',
        null,
        direct,
      ),
    );
  const others = [
    ...new Set(
      items.filter((item) => currency && item.currency !== currency).map((item) => item.currency),
    ),
  ]
    .sort()
    .map((code) => {
      const list = items.filter((item) => item.currency === code);
      const budget = list.reduce((total, item) => total + item.budget, 0);
      const spent = list.reduce((total, item) => total + item.spent, 0);
      return {
        currency: code,
        budget,
        spent,
        validatedSpent: 0,
        rate: budget > 0 ? (spent / budget) * 100 : null,
      };
    });
  return {
    id: node?.id ?? '',
    label: node ? structureLabel(structure, node.id) : 'Tout le projet',
    path: node ? structurePath(structure, node.id) : '',
    whole: !node,
    currency,
    allocated: node ? node.budget : (source.project.budget ?? null),
    committed: sum(items, 'budget'),
    spent: sum(items, 'spent'),
    others,
    children,
  };
}
export function buildReportContent(
  source: ReportSources,
  period: ReportPeriod,
  scopeId = '',
): ReportContent {
  const measures = periodMeasurements(source.measurements, period);
  const ids = scopeIds(source, scopeId);
  const indicatorIds = scopeIndicatorIds(source, scopeId);
  const indicators: IndicatorLine[] = source.access.M03
    ? source.indicators
        .filter((indicator) => !indicatorIds || indicatorIds.has(indicator.id))
        .map((indicator) => {
          const own = measures.filter((item) => item.indicatorId === indicator.id);
          const actual = aggregateIndicator(indicator, measures);
          return {
            id: indicator.id,
            code: indicator.code,
            name: indicator.name,
            qualitative: indicator.kind === 'qualitative',
            baseline: indicator.baseline,
            target: indicator.target,
            targetText: indicator.targetText,
            actual,
            progress: indicatorProgress(indicator, actual),
            validated: own.length,
            lastDate:
              own
                .map((item) => item.endDate)
                .sort()
                .at(-1) ?? '',
          };
        })
        .sort((a, b) => a.code.localeCompare(b.code))
    : [];
  const items = source.access.M05
    ? source.activities
        .filter(
          (item) =>
            (!ids || (!!item.structureId && ids.has(item.structureId))) &&
            overlaps(item.startDate, item.endDate, period),
        )
        .sort((a, b) => a.endDate.localeCompare(b.endDate))
    : [];
  const activities: ActivityLine[] = items.map((item) => ({
    id: item.id,
    code: item.code,
    name: item.name,
    status: ACTIVITY_STATUSES[item.status],
    declaredProgress: item.progress,
    endDate: item.endDate,
    late: item.status !== 'completed' && item.endDate < today(),
    blocked: item.status === 'blocked',
    validation: VALIDATION_STATES[item.validation.state],
    currency: item.currency,
    budget: item.budget,
    spent: item.spent,
    correctiveAction: item.correctiveAction,
    structure: structureLabel(source.structure, item.structureId) || undefined,
  }));
  const totals = new Map<
    string,
    { currency: string; budget: number; spent: number; validatedSpent: number }
  >();
  for (const item of items) {
    const total = totals.get(item.currency) ?? {
      currency: item.currency,
      budget: 0,
      spent: 0,
      validatedSpent: 0,
    };
    total.budget += item.budget;
    total.spent += item.spent;
    if (item.validation.state === 'validated') total.validatedSpent += item.validation.spent;
    totals.set(item.currency, total);
  }
  const finances: FinanceLine[] = [...totals.values()]
    .sort((a, b) => a.currency.localeCompare(b.currency))
    .map((total) => ({
      ...total,
      rate: total.budget > 0 ? (total.spent / total.budget) * 100 : null,
    }));
  const milestones: MilestoneLine[] = items
    .flatMap((activity) =>
      activity.milestones
        .filter((item) => inPeriod(item.dueDate, period) || inPeriod(item.doneDate, period))
        .map((item) => ({
          id: item.id,
          kind: MILESTONE_KINDS[item.kind],
          title: item.title,
          activity: activity.code,
          dueDate: item.dueDate,
          doneDate: item.doneDate,
          late: !item.doneDate && item.dueDate < today(),
        })),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const framework =
    source.access.M02 && source.framework
      ? {
          status: FRAMEWORK_STATUSES[source.framework.status],
          objective: source.framework.overallObjective,
          levels: RESULT_LEVELS.map((level) => ({
            label: level.plural,
            count: source.framework!.nodes.filter((node) => node.level === level.code).length,
          })),
        }
      : null;
  const scope = buildScope(source, scopeId, ids, items);
  return {
    project: {
      name: source.project.name,
      startDate: source.project.startDate,
      endDate: source.project.endDate,
    },
    ...(scope ? { scope } : {}),
    period,
    access: source.access,
    framework,
    indicators,
    activities,
    finances,
    milestones,
    notices: source.notices,
    counts: {
      activities: activities.length,
      completed: items.filter((item) => item.status === 'completed').length,
      late: activities.filter((item) => item.late).length,
      blocked: activities.filter((item) => item.blocked).length,
      validated: items.filter((item) => item.validation.state === 'validated').length,
      indicators: indicators.length,
      indicatorsWithData: indicators.filter((item) => item.validated > 0).length,
    },
  };
}
export function formatNumber(value: number | null, digits = 2): string {
  return value === null || !Number.isFinite(value)
    ? '—'
    : new Intl.NumberFormat('fr', { maximumFractionDigits: digits }).format(value);
}
export function contentToCsv(
  content: ReportContent,
  sections: readonly ReportSectionId[],
): readonly (readonly string[])[] {
  const n = (value: number | null) => (value === null ? '' : String(value));
  const rows: string[][] = [
    [
      'Projet',
      content.project.name,
      'Période',
      `${content.period.from || 'début'} vers ${content.period.to || 'fin'}`,
    ],
    ...(content.scope ? [['Périmètre', content.scope.label]] : []),
    [],
  ];
  if (sections.includes('summary'))
    rows.push(
      ['Synthèse'],
      [
        'Activités',
        String(content.counts.activities),
        'Terminées',
        String(content.counts.completed),
        'En retard',
        String(content.counts.late),
        'Bloquées',
        String(content.counts.blocked),
      ],
      [
        'Indicateurs',
        String(content.counts.indicators),
        'Avec mesure validée',
        String(content.counts.indicatorsWithData),
      ],
      [],
    );
  if (sections.includes('structure') && content.scope) {
    const scope = content.scope;
    rows.push(
      [REPORT_SECTIONS.structure],
      ['Périmètre', scope.label, 'Devise', scope.currency],
      [
        'Budget alloué',
        n(scope.allocated),
        'Budget des activités',
        n(scope.committed),
        'Dépenses déclarées',
        n(scope.spent),
      ],
      ...scope.others.map((row) => [
        'Autre devise',
        row.currency,
        'Budget des activités',
        String(row.budget),
        'Dépenses déclarées',
        String(row.spent),
      ]),
      [
        'Élément',
        'Niveau',
        'Budget alloué',
        'Budget des activités',
        'Dépenses déclarées',
        'Activités',
      ],
      ...scope.children.map((row) => [
        row.label,
        row.level,
        n(row.allocated),
        n(row.committed),
        n(row.spent),
        String(row.activities),
      ]),
      [],
    );
  }
  if (sections.includes('indicators') && content.access.M03)
    rows.push(
      [REPORT_SECTIONS.indicators],
      [
        'Code',
        'Indicateur',
        'Valeur de référence',
        'Cible',
        'Réalisation validée',
        'Progression vers la cible (%)',
        'Mesures validées',
        'Dernière période',
      ],
      ...content.indicators.map((row) => [
        row.code,
        row.name,
        n(row.baseline),
        row.target === null ? row.targetText : String(row.target),
        row.qualitative ? 'Qualitatif' : n(row.actual),
        n(row.progress === null ? null : Math.round(row.progress * 10) / 10),
        String(row.validated),
        row.lastDate,
      ]),
      [],
    );
  if (sections.includes('finances') && content.access.M05)
    rows.push(
      [REPORT_SECTIONS.finances],
      [
        'Devise',
        'Budget prévu',
        'Dépenses déclarées',
        'Dépenses validées',
        'Taux de consommation (%)',
      ],
      ...content.finances.map((row) => [
        row.currency,
        String(row.budget),
        String(row.spent),
        String(row.validatedSpent),
        n(row.rate === null ? null : Math.round(row.rate * 10) / 10),
      ]),
      [],
    );
  if (sections.includes('activities') && content.access.M05)
    rows.push(
      [REPORT_SECTIONS.activities],
      [
        'Code',
        'Activité',
        'État',
        'Avancement déclaré (%)',
        'Fin prévue',
        'En retard',
        'Validation',
        'Devise',
        'Budget',
        'Dépenses déclarées',
      ],
      ...content.activities.map((row) => [
        row.code,
        row.name,
        row.status,
        String(row.declaredProgress),
        row.endDate,
        row.late ? 'Oui' : 'Non',
        row.validation,
        row.currency,
        String(row.budget),
        String(row.spent),
      ]),
      [],
    );
  if (sections.includes('milestones') && content.access.M05)
    rows.push(
      [REPORT_SECTIONS.milestones],
      ['Type', 'Intitulé', 'Activité', 'Échéance', 'Atteint le'],
      ...content.milestones.map((row) => [
        row.kind,
        row.title,
        row.activity,
        row.dueDate,
        row.doneDate,
      ]),
      [],
    );
  return rows;
}
