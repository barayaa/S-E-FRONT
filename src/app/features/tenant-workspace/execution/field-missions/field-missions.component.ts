import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, of, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import type { ApiTeamMember } from '../../projects/details/project-details.model';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  MISSION_LANES,
  MISSION_STATUSES,
  isClosed,
  isOverdue,
  type FieldMission,
  type MissionStatus,
} from '../field-mission.model';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import { FieldMissionService, type MissionZone } from '../field-mission.service';

type Panel = { readonly kind: 'edit'; readonly mission: FieldMission | null } | null;
type Step = 'start' | 'finish' | 'validate' | 'cancel';

/** Missions de terrain d'un projet : préparation, départ, retour avec rapport, validation. */
@Component({
  selector: 'binov-field-missions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    EvidenceFieldComponent,
    EvidenceListComponent,
  ],
  templateUrl: './field-missions.component.html',
  styleUrls: ['../corrective-actions/corrective-actions.scss', './field-missions.scss'],
})
export class FieldMissionsComponent {
  readonly projectId = input.required<string>();

  private readonly api = inject(FieldMissionService);
  private readonly details = inject(ProjectDetailsService);
  private readonly session = inject(AuthSessionService);

  readonly lanes = MISSION_LANES;
  readonly statuses = MISSION_STATUSES;
  readonly isOverdue = isOverdue;
  readonly isClosed = isClosed;

  readonly missions = signal<readonly FieldMission[]>([]);
  readonly team = signal<readonly ApiTeamMember[]>([]);
  readonly zones = signal<readonly MissionZone[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly panel = signal<Panel>(null);
  readonly selected = signal<FieldMission | null>(null);
  readonly step = signal<Step | null>(null);
  readonly showCancelled = signal(false);

  // Droits : DIR, COORD, CP et SUP organisent ; les autres rôles consultent.
  readonly canCreate = computed(() => this.session.has('field_mission:create'));
  readonly canUpdate = computed(() => this.session.has('field_mission:update'));
  readonly canValidate = computed(() => this.session.has('field_mission:validate'));

  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    objective: new FormControl('', { nonNullable: true }),
    zoneId: new FormControl('', { nonNullable: true }),
    location: new FormControl('', { nonNullable: true, validators: Validators.maxLength(255) }),
    plannedStart: new FormControl('', { nonNullable: true }),
    plannedEnd: new FormControl('', { nonNullable: true }),
    program: new FormControl('', { nonNullable: true }),
    agentUserId: new FormControl('', { nonNullable: true }),
    responsibleUserId: new FormControl('', { nonNullable: true }),
    teamUserIds: new FormControl<string[]>([], { nonNullable: true }),
  });

  /** Pièces jointes au rapport de retour (photos, listes de présence…). */
  readonly evidence = signal<string[]>([]);

  readonly stepForm = new FormGroup({
    report: new FormControl('', { nonNullable: true }),
    findings: new FormControl('', { nonNullable: true }),
    comment: new FormControl('', { nonNullable: true }),
  });

  // Lecture --------------------------------------------------------------------------------

  readonly board = computed(() =>
    MISSION_LANES.map((lane) => ({
      ...lane,
      items: this.missions()
        .filter((mission) => mission.status === lane.status)
        .sort((a, b) => (a.plannedStart ?? '').localeCompare(b.plannedStart ?? '')),
    })),
  );

  readonly cancelled = computed(() =>
    this.missions().filter((mission) => mission.status === 'CANCELLED'),
  );

  readonly overdueCount = computed(() => this.missions().filter((item) => isOverdue(item)).length);

  constructor() {
    effect(() => {
      const projectId = this.projectId();
      untracked(() => {
        this.load(projectId);
        this.loadReferences(projectId);
      });
    });
  }

  // Préparation ----------------------------------------------------------------------------

  openCreate(): void {
    this.form.reset();
    this.panel.set({ kind: 'edit', mission: null });
    this.clearMessages();
  }

  openEdit(mission: FieldMission): void {
    this.form.reset({
      title: mission.title,
      objective: mission.objective ?? '',
      zoneId: mission.zoneId ?? '',
      location: mission.location ?? '',
      plannedStart: toDate(mission.plannedStart),
      plannedEnd: toDate(mission.plannedEnd),
      program: mission.program ?? '',
      agentUserId: mission.agentUserId ?? '',
      responsibleUserId: mission.responsibleUserId ?? '',
      teamUserIds: [...mission.teamUserIds],
    });
    this.selected.set(null);
    this.panel.set({ kind: 'edit', mission });
    this.clearMessages();
  }

  closePanel(): void {
    this.panel.set(null);
  }

  toggleMember(userId: string): void {
    const control = this.form.controls.teamUserIds;
    const current = control.value;
    control.setValue(
      current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId],
    );
  }

  save(): void {
    const panel = this.panel();
    if (!panel) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set('Donnez un intitulé à la mission.');
      return;
    }

    const input = this.form.getRawValue();
    if (input.plannedStart && input.plannedEnd && input.plannedEnd < input.plannedStart) {
      this.error.set('La date de retour doit suivre la date de départ.');
      return;
    }

    const call$ = panel.mission
      ? this.api.update(panel.mission.id, input)
      : this.api.create(this.projectId(), input);

    this.run(call$, panel.mission ? 'Mission mise à jour.' : 'Mission planifiée.', () =>
      this.panel.set(null),
    );
  }

  // Suivi ------------------------------------------------------------------------------------

  open(mission: FieldMission): void {
    this.selected.set(mission);
    this.step.set(null);
    this.clearMessages();
  }

  closeDetail(): void {
    this.selected.set(null);
    this.step.set(null);
  }

  startStep(step: Step): void {
    const mission = this.selected();
    this.stepForm.reset({
      report: mission?.report ?? '',
      findings: mission?.findings ?? '',
      comment: '',
    });
    this.evidence.set([...(mission?.evidenceDocumentIds ?? [])]);
    this.step.set(step);
    this.error.set('');
  }

  confirmStep(): void {
    const mission = this.selected();
    const step = this.step();
    if (!mission || !step) return;

    const { report, findings, comment } = this.stepForm.getRawValue();
    if (step === 'finish' && !report.trim()) {
      this.error.set('Rédigez au moins un court rapport de mission.');
      return;
    }

    const calls: Record<Step, () => Observable<FieldMission>> = {
      start: () => this.api.start(mission.id),
      finish: () => this.api.finish(mission.id, report, findings, this.evidence()),
      validate: () => this.api.validate(mission.id, comment),
      cancel: () => this.api.cancel(mission.id),
    };
    const messages: Record<Step, string> = {
      start: 'Départ enregistré : la mission est sur le terrain.',
      finish: 'Retour enregistré : la mission attend sa validation.',
      validate: 'Mission validée.',
      cancel: 'Mission annulée.',
    };

    this.run(calls[step](), messages[step], (updated) => {
      this.step.set(null);
      this.selected.set(updated);
    });
  }

  // Affichage ----------------------------------------------------------------------------------

  person(id: string | null): string {
    if (!id) return '—';
    const member = this.team().find((item) => item.userId === id);
    return member ? `${member.firstName} ${member.lastName}`.trim() : 'Membre de l’organisation';
  }

  initials(id: string | null): string {
    const name = this.person(id);
    if (name === '—') return '?';
    return name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  zone(id: string | null): string {
    if (!id) return '';
    return this.zones().find((item) => item.id === id)?.label ?? '';
  }

  place(mission: FieldMission): string {
    return [mission.location, this.zone(mission.zoneId)].filter((part) => !!part).join(' — ');
  }

  /** Durée prévue en jours, bornes incluses. */
  days(mission: FieldMission): number | null {
    if (!mission.plannedStart || !mission.plannedEnd) return null;
    const start = new Date(toDate(mission.plannedStart)).getTime();
    const end = new Date(toDate(mission.plannedEnd)).getTime();
    return Math.max(1, Math.round((end - start) / 86_400_000) + 1);
  }

  stepTitle(step: Step): string {
    const titles: Record<Step, string> = {
      start: 'Confirmer le départ sur le terrain',
      finish: 'Déclarer le retour de mission',
      validate: 'Valider la mission',
      cancel: 'Annuler la mission',
    };
    return titles[step];
  }

  /** Étape du cycle déjà atteinte (une mission annulée n'en atteint aucune). */
  reached(mission: FieldMission, index: number): boolean {
    const position = MISSION_LANES.findIndex((lane) => lane.status === mission.status);
    return position >= index;
  }

  laneCount(status: MissionStatus): number {
    return this.missions().filter((mission) => mission.status === status).length;
  }

  // Interne -------------------------------------------------------------------------------------

  private load(projectId: string): void {
    this.loading.set(true);
    this.error.set('');

    this.api.list(projectId).subscribe({
      next: (missions) => {
        this.missions.set(missions);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private loadReferences(projectId: string): void {
    this.details
      .getTeam(projectId)
      .pipe(catchError(() => of([] as ApiTeamMember[])))
      .subscribe((team) => this.team.set(team.filter((member) => member.active)));

    this.api
      .zones(projectId)
      .pipe(catchError(() => of([] as MissionZone[])))
      .subscribe((zones) => this.zones.set(zones));
  }

  private run(
    call$: Observable<FieldMission>,
    message: string,
    done: (mission: FieldMission) => void,
  ): void {
    this.busy.set(true);
    this.clearMessages();

    call$.subscribe({
      next: (mission) => {
        this.busy.set(false);
        this.success.set(message);
        done(mission);
        this.load(this.projectId());
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  private clearMessages(): void {
    this.error.set('');
    this.success.set('');
  }
}

/** Instant serveur → date locale `AAAA-MM-JJ` pour les champs de saisie. */
function toDate(instant: string | null): string {
  if (!instant) return '';
  const date = new Date(instant);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
