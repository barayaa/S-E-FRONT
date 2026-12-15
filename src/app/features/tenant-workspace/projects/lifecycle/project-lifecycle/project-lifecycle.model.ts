import type { PortfolioRecord, ProjectStatus } from '../../project.model';

/** Étapes principales du parcours d'un projet, dans l'ordre. La suspension est à part. */
export const LIFECYCLE_STEPS: readonly {
  readonly status: ProjectStatus;
  readonly label: string;
}[] = [
  { status: 'draft', label: 'Brouillon' },
  { status: 'submitted', label: 'Soumis' },
  { status: 'approved', label: 'Approuvé' },
  { status: 'active', label: 'En cours' },
  { status: 'completed', label: 'Clôturé' },
];

export type ReasonMode = 'none' | 'required' | 'optional';

/** Une action du cycle de vie, telle que le backend l'expose (ProjectController). */
export interface LifecycleAction {
  readonly code: string;
  readonly label: string;
  readonly from: readonly ProjectStatus[];
  readonly to: ProjectStatus;
  /** Permission backend exigée par la route correspondante. */
  readonly permission: string;
  readonly reason: ReasonMode;
  readonly question: string;
  readonly tone: 'primary' | 'default' | 'danger';
}

export const LIFECYCLE_ACTIONS: readonly LifecycleAction[] = [
  {
    code: 'submit',
    label: 'Soumettre pour approbation',
    from: ['draft'],
    to: 'submitted',
    permission: 'project:submit',
    reason: 'none',
    question: 'Soumettre ce projet à la direction pour approbation ?',
    tone: 'primary',
  },
  {
    code: 'approve',
    label: 'Approuver le projet',
    from: ['submitted'],
    to: 'approved',
    permission: 'project:approve',
    reason: 'none',
    question: 'Approuver ce projet ? Il pourra ensuite être démarré.',
    tone: 'primary',
  },
  {
    code: 'return',
    label: 'Retourner pour correction',
    from: ['submitted'],
    to: 'draft',
    permission: 'project:return',
    reason: 'required',
    question: 'Qu’est-ce qui doit être corrigé avant une nouvelle soumission ?',
    tone: 'default',
  },
  {
    code: 'start',
    label: 'Démarrer le projet',
    from: ['approved'],
    to: 'active',
    permission: 'project:start',
    reason: 'none',
    question: 'Démarrer l’exécution de ce projet ?',
    tone: 'primary',
  },
  {
    code: 'suspend',
    label: 'Suspendre',
    from: ['active'],
    to: 'on_hold',
    permission: 'project:suspend',
    reason: 'required',
    question: 'Pourquoi suspendre ce projet ?',
    tone: 'default',
  },
  {
    code: 'resume',
    label: 'Reprendre le projet',
    from: ['on_hold'],
    to: 'active',
    permission: 'project:suspend',
    reason: 'none',
    question: 'Reprendre l’exécution de ce projet ?',
    tone: 'primary',
  },
  {
    code: 'close',
    label: 'Clôturer',
    from: ['submitted', 'approved', 'active', 'on_hold'],
    to: 'completed',
    permission: 'project:close',
    reason: 'optional',
    question: 'Clôturer définitivement ce projet ? Ajoutez une note de clôture si besoin.',
    tone: 'danger',
  },
];

/** Ce que chaque état attend, et de qui. */
export const STATUS_GUIDANCE: Readonly<Record<ProjectStatus, string>> = {
  draft: 'En préparation : complétez le projet puis soumettez-le à la direction.',
  submitted: 'En attente d’approbation par la direction.',
  approved: 'Approuvé : la coordination peut démarrer le projet.',
  planned: 'Planifié.',
  active: 'En exécution : activités, indicateurs et budget sont suivis.',
  on_hold: 'Suspendu : les opérations sont gelées jusqu’à la reprise.',
  completed: 'Clôturé : le projet est consultable mais n’évolue plus.',
  archived: 'Archivé.',
};

export interface ReadinessCheck {
  readonly label: string;
  readonly ok: boolean;
}

/** Conditions vérifiées par le serveur avant une soumission (ProjectService). */
export function submissionChecks(project: PortfolioRecord): readonly ReadinessCheck[] {
  return [
    { label: 'Intitulé', ok: !!project.name.trim() },
    { label: 'Objectif général', ok: !!project.objective.trim() },
    { label: 'Bailleur', ok: project.fundingIds.length > 0 },
    { label: 'Budget et devise', ok: project.budget > 0 && !!project.currency },
    { label: 'Dates de début et de fin', ok: !!project.startDate && !!project.endDate },
  ];
}
