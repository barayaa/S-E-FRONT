import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  type OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { catchError, debounceTime, filter, of, switchMap, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { TenantAdministrationStore } from '../../administration/tenant-administration.store';
import {
  DIRECT_INDIRECT,
  GENDERS,
  VULNERABILITIES,
  type Beneficiary,
  type DirectIndirect,
  type DuplicateCandidate,
  type Vulnerability,
} from '../beneficiary-api.model';
import { BeneficiaryApiService } from '../beneficiary-api.service';

/**
 * Fiche d'identité d'un bénéficiaire, en création ou en modification. En création,
 * les personnes déjà enregistrées qui lui ressemblent sont proposées pendant la saisie :
 * c'est le meilleur moment pour éviter un doublon.
 */
@Component({
  selector: 'binov-beneficiary-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, NzButtonModule, NzInputModule],
  templateUrl: './beneficiary-form.component.html',
  styleUrl: './beneficiary-form.scss',
})
export class BeneficiaryFormComponent implements OnInit {
  /** Bénéficiaire à modifier ; absent en création. */
  readonly beneficiary = input<Beneficiary | null>(null);
  /** Projet dans lequel inscrire la personne dès sa création (facultatif). */
  readonly projectId = input<string | null>(null);
  readonly projectName = input('');

  readonly saved = output<Beneficiary>();
  readonly cancelled = output<void>();

  private readonly api = inject(BeneficiaryApiService);
  private readonly admin = inject(TenantAdministrationStore);
  private readonly session = inject(AuthSessionService);

  readonly genders = GENDERS;
  readonly vulnerabilities = VULNERABILITIES;
  readonly vulnerabilityCodes = Object.keys(VULNERABILITIES) as Vulnerability[];
  readonly directIndirect = DIRECT_INDIRECT;
  readonly directCodes: readonly DirectIndirect[] = ['DIRECT', 'INDIRECT'];

  readonly busy = signal(false);
  readonly error = signal('');
  readonly candidates = signal<readonly DuplicateCandidate[]>([]);
  readonly checking = signal(false);
  /** L'utilisateur a vu les doublons possibles et confirme qu'il s'agit d'une autre personne. */
  readonly confirmedDistinct = signal(false);
  readonly enroll = signal(true);
  readonly enrollAs = signal<DirectIndirect>('DIRECT');

  readonly form = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    gender: new FormControl('', { nonNullable: true }),
    birthDate: new FormControl('', { nonNullable: true }),
    ageYears: new FormControl<number | null>(null, {
      validators: [Validators.min(0), Validators.max(150)],
    }),
    phone: new FormControl('', { nonNullable: true, validators: Validators.maxLength(50) }),
    nationalIdRef: new FormControl('', {
      nonNullable: true,
      validators: Validators.maxLength(100),
    }),
    villageId: new FormControl('', { nonNullable: true }),
    vulnerabilityCategory: new FormControl<Vulnerability | ''>('', { nonNullable: true }),
    vulnerabilityNotes: new FormControl('', { nonNullable: true }),
  });

  readonly editing = computed(() => !!this.beneficiary());
  /** Ressemblance forte (≥ 80 %) : on exige une confirmation explicite avant d'enregistrer. */
  readonly strongMatch = computed(() => this.candidates().some((item) => item.score >= 0.8));
  readonly canCheck = computed(() => this.session.has('beneficiary:duplicate_check'));
  readonly canEnroll = computed(() => this.session.has('beneficiary_project:update'));
  /** La vulnérabilité est une donnée sensible : seuls les rôles habilités la lisent et la saisissent. */
  readonly canSensitive = computed(() => this.session.has('beneficiary:read_sensitive'));

  /** Villages du référentiel, libellés « Village · Commune ». */
  readonly villages = computed(() =>
    this.admin
      .projectReferences()
      .filter((item) => item.type === 'village')
      .map((item) => ({ id: item.id.replace(/^village:/, ''), name: item.name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );

  constructor() {
    this.form.valueChanges
      .pipe(
        debounceTime(500),
        filter(() => !this.editing() && this.canCheck()),
        switchMap(() => this.checkDuplicates()),
        takeUntilDestroyed(),
      )
      .subscribe((candidates) => {
        this.checking.set(false);
        this.candidates.set(candidates);
        this.confirmedDistinct.set(false);
      });
  }

  ngOnInit(): void {
    const beneficiary = this.beneficiary();
    if (!beneficiary) return;

    this.form.reset(
      {
        fullName: beneficiary.fullName ?? '',
        gender: beneficiary.gender ?? '',
        birthDate: beneficiary.birthDate ?? '',
        ageYears: beneficiary.birthDate ? null : beneficiary.ageYears,
        phone: beneficiary.phone ?? '',
        nationalIdRef: beneficiary.nationalIdRef ?? '',
        villageId: beneficiary.villageId ?? '',
        vulnerabilityCategory: beneficiary.vulnerabilityCategory ?? '',
        vulnerabilityNotes: beneficiary.vulnerabilityNotes ?? '',
      },
      { emitEvent: false },
    );
  }

  village(id: string | null): string {
    if (!id) return '';
    return this.villages().find((item) => item.id === id)?.name ?? '';
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set('Indiquez au moins le nom complet de la personne.');
      return;
    }

    if (this.strongMatch() && !this.confirmedDistinct()) {
      this.error.set(
        'Une personne très proche est déjà enregistrée. Vérifiez-la, ou confirmez qu’il s’agit d’une autre personne.',
      );
      return;
    }

    const input = this.form.getRawValue();
    const beneficiary = this.beneficiary();
    const call$: Observable<Beneficiary> = beneficiary
      ? this.api.update(beneficiary.id, input)
      : this.api.create(input).pipe(switchMap((created) => this.enrollAfterCreate(created)));

    this.busy.set(true);
    this.error.set('');
    call$.subscribe({
      next: (result) => {
        this.busy.set(false);
        this.saved.emit(result);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  scoreLabel(score: number): string {
    return `${Math.round(score * 100)} %`;
  }

  /** Inscription au projet courant juste après la création, pour éviter un second écran. */
  private enrollAfterCreate(created: Beneficiary): Observable<Beneficiary> {
    const projectId = this.projectId();
    if (!projectId || !this.enroll() || !this.canEnroll()) return of(created);

    const input = {
      projectId,
      directIndirect: this.enrollAs(),
      beneficiaryType: '' as const,
      zoneId: '',
      notes: '',
    };
    return this.api.enroll(created.id, input).pipe(
      switchMap(() => of(created)),
      // La personne est créée même si l'inscription échoue : on le dira sur sa fiche.
      catchError(() => of(created)),
    );
  }

  private checkDuplicates(): Observable<DuplicateCandidate[]> {
    const input = this.form.getRawValue();
    if (input.fullName.trim().length < 3) return of([]);

    this.checking.set(true);
    return this.api
      .duplicates(input, this.projectId())
      .pipe(catchError(() => of([] as DuplicateCandidate[])));
  }
}
