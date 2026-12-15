import { DateBoundsDirective } from '../../../../shared/directives/date-bounds.directive';
import { localToday } from '../../../../shared/utils/local-date';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, map, of, switchMap, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { TenantAdministrationStore } from '../../administration/tenant-administration.store';
import { EvidenceFieldComponent } from '../../documents/evidence-field/evidence-field.component';
import { EvidenceListComponent } from '../../documents/evidence-list/evidence-list.component';
import { ProjectDetailsService } from '../../projects/details/project-details.service';
import {
  BENEFICIARY_STATUSES,
  BENEFICIARY_TYPES,
  DIRECT_INDIRECT,
  ENROLLMENT_STATUSES,
  EVENT_LABELS,
  GENDERS,
  INTERVENTION_STATUSES,
  INTERVENTION_TYPES,
  VULNERABILITIES,
  ageOf,
  initialsOf,
  type Beneficiary,
  type BeneficiaryEvent,
  type BeneficiaryType,
  type DirectIndirect,
  type Enrollment,
  type Intervention,
} from '../beneficiary-api.model';
import { BeneficiaryApiService } from '../beneficiary-api.service';
import { BeneficiaryFormComponent } from '../beneficiary-form/beneficiary-form.component';

type Panel = 'edit' | 'status' | 'enroll' | 'intervention' | { exit: Enrollment } | null;

/** Fiche d'un bénéficiaire : qui il est, dans quels projets, ce qu'il a reçu. */
@Component({
  selector: 'binov-beneficiary-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DateBoundsDirective,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    BeneficiaryFormComponent,
    EvidenceFieldComponent,
    EvidenceListComponent,
  ],
  templateUrl: './beneficiary-detail.component.html',
  styleUrls: ['../beneficiaries-page/beneficiaries-page.scss', './beneficiary-detail.scss'],
})
export class BeneficiaryDetailComponent {
  private readonly route = inject(ActivatedRoute);
  readonly beneficiaryId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('beneficiaryId') ?? '')),
    { initialValue: '' },
  );

  private readonly api = inject(BeneficiaryApiService);
  private readonly projects = inject(ProjectDetailsService);
  private readonly admin = inject(TenantAdministrationStore);
  private readonly session = inject(AuthSessionService);
  readonly context = inject(TenantWorkspaceContext);

  readonly statuses = BENEFICIARY_STATUSES;
  readonly genders = GENDERS;
  readonly vulnerabilities = VULNERABILITIES;
  readonly directIndirect = DIRECT_INDIRECT;
  readonly beneficiaryTypes = BENEFICIARY_TYPES;
  readonly typeCodes = Object.keys(BENEFICIARY_TYPES) as BeneficiaryType[];
  readonly enrollmentStatuses = ENROLLMENT_STATUSES;
  readonly interventionStatuses = INTERVENTION_STATUSES;
  readonly interventionTypes = INTERVENTION_TYPES;
  readonly initialsOf = initialsOf;

  readonly beneficiary = signal<Beneficiary | null>(null);
  readonly enrollments = signal<readonly Enrollment[]>([]);
  readonly interventions = signal<readonly Intervention[]>([]);
  readonly events = signal<readonly BeneficiaryEvent[]>([]);
  readonly activities = signal<readonly { id: string; name: string }[]>([]);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly panel = signal<Panel>(null);
  readonly evidence = signal<string[]>([]);

  readonly statusReason = new FormControl('', { nonNullable: true });

  readonly enrollForm = new FormGroup({
    projectId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    directIndirect: new FormControl<DirectIndirect>('DIRECT', { nonNullable: true }),
    beneficiaryType: new FormControl<BeneficiaryType | ''>('', { nonNullable: true }),
    notes: new FormControl('', { nonNullable: true }),
  });

  readonly exitForm = new FormGroup({
    exitDate: new FormControl(today(), { nonNullable: true, validators: Validators.required }),
    notes: new FormControl('', { nonNullable: true }),
  });

  readonly interventionForm = new FormGroup({
    projectId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    activityId: new FormControl('', { nonNullable: true }),
    type: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    directIndirect: new FormControl<DirectIndirect>('DIRECT', { nonNullable: true }),
    occurredAt: new FormControl(today(), { nonNullable: true, validators: Validators.required }),
    quantity: new FormControl<number | null>(null, { validators: Validators.min(0) }),
    unit: new FormControl('', { nonNullable: true, validators: Validators.maxLength(50) }),
  });

  // Droits --------------------------------------------------------------------------------

  readonly canEdit = computed(() => this.session.has('beneficiary:update'));
  readonly canChangeStatus = computed(() => this.session.has('beneficiary:status:update'));
  readonly canEnroll = computed(() => this.session.has('beneficiary_project:update'));
  readonly canRecord = computed(() => this.session.has('intervention:create'));
  readonly canSubmit = computed(() => this.session.has('intervention:submit'));
  readonly canCorrect = computed(() => this.session.has('intervention:update'));

  /** Intervention rejetée (ou brouillon) en cours de correction. */
  readonly correcting = signal<Intervention | null>(null);
  readonly canSeeHistory = computed(() => this.session.has('beneficiary:history:read'));

  // Lecture -------------------------------------------------------------------------------

  readonly age = computed(() => {
    const beneficiary = this.beneficiary();
    return beneficiary ? ageOf(beneficiary) : null;
  });

  readonly village = computed(() => {
    const id = this.beneficiary()?.villageId;
    if (!id) return '';
    const reference = this.admin.projectReferences().find((item) => item.id === `village:${id}`);
    return reference?.name ?? '';
  });

  readonly activeEnrollments = computed(() =>
    this.enrollments().filter((item) => item.status === 'ACTIVE'),
  );

  /** Projets accessibles où la personne n'est pas encore inscrite. */
  readonly enrollableProjects = computed(() => {
    const enrolled = new Set(this.activeEnrollments().map((item) => item.projectId));
    return this.context.projects().filter((project) => !enrolled.has(project.id));
  });

  readonly totals = computed(() => {
    const items = this.interventions();
    return {
      validated: items.filter((item) => item.status === 'VALIDATED').length,
      pending: items.filter((item) => item.status === 'SUBMITTED').length,
      drafts: items.filter((item) => item.status === 'DRAFT' || item.status === 'REJECTED').length,
    };
  });

  constructor() {
    effect(() => {
      const id = this.beneficiaryId();
      untracked(() => {
        if (id) this.load(id);
      });
    });

    // Les activités proposées dépendent du projet choisi pour l'intervention.
    this.interventionForm.controls.projectId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((projectId) => {
        this.interventionForm.controls.activityId.setValue('');
        this.loadActivities(projectId);
      });
  }

  projectName(id: string): string {
    const project = this.context.projects().find((item) => item.id === id);
    return project ? `${project.code} · ${project.name}` : 'Projet hors de votre périmètre';
  }

  eventLabel(action: string): string {
    return EVENT_LABELS[action] ?? action.toLowerCase().replaceAll('_', ' ');
  }

  isExit(panel: Panel, enrollment: Enrollment): boolean {
    return typeof panel === 'object' && panel !== null && panel.exit.id === enrollment.id;
  }

  // Ouverture des panneaux ----------------------------------------------------------------------

  open(panel: Panel): void {
    this.error.set('');
    this.success.set('');
    this.panel.set(panel);
  }

  openEnroll(): void {
    this.enrollForm.reset({
      projectId: this.enrollableProjects()[0]?.id ?? '',
      directIndirect: 'DIRECT',
      beneficiaryType: '',
      notes: '',
    });
    this.open('enroll');
  }

  openExit(enrollment: Enrollment): void {
    this.exitForm.reset({ exitDate: today(), notes: '' });
    this.open({ exit: enrollment });
  }

  openIntervention(): void {
    this.correcting.set(null);
    this.interventionForm.controls.projectId.enable({ emitEvent: false });
    this.interventionForm.controls.activityId.enable({ emitEvent: false });
    const first = this.activeEnrollments()[0];
    this.interventionForm.reset({
      projectId: first?.projectId ?? '',
      activityId: '',
      type: '',
      directIndirect: first?.directIndirect ?? 'DIRECT',
      occurredAt: today(),
      quantity: null,
      unit: '',
    });
    this.evidence.set([]);
    this.open('intervention');
  }

  /** Rouvre une intervention rejetée avec ses valeurs, pour la corriger puis la renvoyer. */
  correctIntervention(item: Intervention): void {
    this.correcting.set(item);
    this.interventionForm.reset(
      {
        projectId: item.projectId,
        activityId: item.activityId ?? '',
        type: item.type,
        directIndirect: item.directIndirect,
        occurredAt: item.occurredAt,
        quantity: item.quantity,
        unit: item.unit ?? '',
      },
      { emitEvent: false },
    );
    this.interventionForm.controls.projectId.disable({ emitEvent: false });
    this.interventionForm.controls.activityId.disable({ emitEvent: false });
    this.evidence.set([...(item.evidenceDocumentIds ?? [])]);
    this.open('intervention');
  }

  // Enregistrements ---------------------------------------------------------------------------

  onEdited(beneficiary: Beneficiary): void {
    this.beneficiary.set(beneficiary);
    this.panel.set(null);
    this.success.set('Fiche mise à jour.');
    this.reloadEvents();
  }

  toggleStatus(): void {
    const beneficiary = this.beneficiary();
    if (!beneficiary) return;
    const next = beneficiary.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const message = next === 'ACTIVE' ? 'Bénéficiaire réactivé.' : 'Bénéficiaire désactivé.';

    this.run(
      this.api.setStatus(beneficiary.id, next, this.statusReason.value),
      message,
      (updated) => this.beneficiary.set(updated),
    );
  }

  enroll(): void {
    const beneficiary = this.beneficiary();
    if (!beneficiary || this.enrollForm.invalid) return;

    const input = { ...this.enrollForm.getRawValue(), zoneId: '' };
    this.run(this.api.enroll(beneficiary.id, input), 'Inscription enregistrée.', () =>
      this.reloadEnrollments(),
    );
  }

  exit(enrollment: Enrollment): void {
    const { exitDate, notes } = this.exitForm.getRawValue();
    const call$ = this.api.exit(enrollment.beneficiaryId, enrollment.id, exitDate, notes);
    this.run(call$, 'Sortie du projet enregistrée.', () => this.reloadEnrollments());
  }

  /** Enregistre l'intervention, et la soumet aussitôt à validation si demandé. */
  record(thenSubmit: boolean): void {
    const beneficiary = this.beneficiary();
    this.interventionForm.markAllAsTouched();
    if (!beneficiary || this.interventionForm.invalid) {
      this.error.set('Indiquez au moins le projet, le type et la date de l’intervention.');
      return;
    }

    const raw = this.interventionForm.getRawValue();
    const input = {
      ...raw,
      beneficiaryId: beneficiary.id,
      householdId: null,
      zoneId: '',
      evidenceDocumentIds: this.evidence(),
    };

    const correcting = this.correcting();
    let call$: Observable<Intervention> = correcting
      ? this.api.updateIntervention(correcting.id, {
          type: raw.type,
          directIndirect: raw.directIndirect,
          occurredAt: raw.occurredAt,
          quantity: raw.quantity,
          unit: raw.unit,
          evidenceDocumentIds: this.evidence(),
        })
      : this.api.createIntervention(input);
    if (thenSubmit) {
      call$ = call$.pipe(switchMap((created) => this.api.submitIntervention(created.id)));
    }

    const message = thenSubmit ? 'Intervention envoyée pour validation.' : 'Brouillon enregistré.';
    this.run(call$, message, () => {
      this.correcting.set(null);
      this.reloadInterventions();
    });
  }

  submit(item: Intervention): void {
    this.run(this.api.submitIntervention(item.id), 'Intervention soumise pour validation.', () =>
      this.reloadInterventions(),
    );
  }

  // Chargement ------------------------------------------------------------------------------

  private load(id: string): void {
    this.loading.set(true);
    this.api.get(id).subscribe({
      next: (beneficiary) => {
        this.beneficiary.set(beneficiary);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });

    this.reloadEnrollments();
    this.reloadInterventions();
    this.reloadEvents();
  }

  private reloadEnrollments(): void {
    if (!this.session.has('beneficiary_project:read')) return;
    this.api
      .enrollments(this.beneficiaryId())
      .pipe(catchError(() => of([] as Enrollment[])))
      .subscribe((items) => this.enrollments.set(items));
  }

  private reloadInterventions(): void {
    if (!this.session.has('intervention:read')) return;
    this.api
      .interventionsOf(this.beneficiaryId())
      .pipe(catchError(() => of([] as Intervention[])))
      .subscribe((items) => this.interventions.set(items));
  }

  private reloadEvents(): void {
    if (!this.canSeeHistory()) return;
    this.api
      .timeline(this.beneficiaryId())
      .pipe(catchError(() => of(null)))
      .subscribe((timeline) => this.events.set(timeline?.events ?? []));
  }

  private loadActivities(projectId: string): void {
    this.activities.set([]);
    if (!projectId) return;
    this.projects
      .getActivities(projectId)
      .pipe(catchError(() => of([])))
      .subscribe((items) => this.activities.set(items));
  }

  private run<T>(call$: Observable<T>, message: string, after: (result: T) => void): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    call$.subscribe({
      next: (result) => {
        this.busy.set(false);
        this.panel.set(null);
        this.success.set(message);
        after(result);
        this.reloadEvents();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}

function today(): string {
  return localToday();
}
