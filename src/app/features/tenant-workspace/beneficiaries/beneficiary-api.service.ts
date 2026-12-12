import { localToday } from '../../../shared/utils/local-date';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiNumber } from '../../../core/models/api-response';
import { ApiClient } from '../../../core/services/api-client';
import type {
  Beneficiary,
  BeneficiaryInput,
  BeneficiaryStatus,
  BeneficiaryTimeline,
  DuplicateCandidate,
  Enrollment,
  EnrollmentInput,
  EnrollmentStatus,
  Intervention,
  InterventionInput,
  UniqueStats,
} from './beneficiary-api.model';

export interface BeneficiaryFilters {
  readonly projectId: string | null;
  readonly status: string;
  readonly type: string;
  /** Recherche nominative : réservée aux rôles qui ont le droit de voir les noms. */
  readonly q: string;
}

/** Registre des bénéficiaires, inscriptions et interventions (module M08). */
@Injectable({ providedIn: 'root' })
export class BeneficiaryApiService {
  private readonly api = inject(ApiClient);

  // Registre ------------------------------------------------------------------------------

  list(filters: BeneficiaryFilters): Observable<Beneficiary[]> {
    return this.api.all<Beneficiary>('/beneficiaries', {
      projectId: filters.projectId,
      status: filters.status,
      type: filters.type,
      q: filters.q.trim(),
    });
  }

  get(id: string): Observable<Beneficiary> {
    return this.api.get<Beneficiary>(`/beneficiaries/${id}`);
  }

  /** Comptage dédoublonné : une personne suivie par deux projets compte une fois. */
  stats(projectId: string | null): Observable<UniqueStats> {
    return this.api.get<UniqueStats>('/beneficiaries/statistics/unique', { projectId });
  }

  /** Personnes déjà enregistrées qui ressemblent à celle qu'on s'apprête à créer. */
  duplicates(input: BeneficiaryInput, projectId: string | null): Observable<DuplicateCandidate[]> {
    return this.api
      .post<DuplicateCandidate[]>('/beneficiaries/duplicates/check', {
        projectId,
        candidate: {
          fullName: input.fullName.trim(),
          birthDate: input.birthDate || null,
          ageYears: input.ageYears,
          gender: input.gender || null,
          phone: input.phone.trim() || null,
          nationalIdRef: input.nationalIdRef.trim() || null,
          villageId: input.villageId || null,
        },
      })
      .pipe(
        map((items) =>
          items
            .map((item) => ({ ...item, score: apiNumber(item.score) ?? 0 }))
            .sort((a, b) => b.score - a.score),
        ),
      );
  }

  create(input: BeneficiaryInput): Observable<Beneficiary> {
    return this.api.post<Beneficiary>('/beneficiaries', toBody(input));
  }

  update(id: string, input: BeneficiaryInput): Observable<Beneficiary> {
    return this.api.patch<Beneficiary>(`/beneficiaries/${id}`, toBody(input));
  }

  setStatus(id: string, status: BeneficiaryStatus, reason: string): Observable<Beneficiary> {
    return this.api.patch<Beneficiary>(`/beneficiaries/${id}/status`, {
      status,
      reason: reason.trim() || null,
    });
  }

  timeline(id: string): Observable<BeneficiaryTimeline> {
    return this.api.get<BeneficiaryTimeline>(`/beneficiaries/${id}/timeline`).pipe(
      map((timeline) => ({
        ...timeline,
        events: [...(timeline.events ?? [])].sort((a, b) =>
          b.occurredAt.localeCompare(a.occurredAt),
        ),
        interventions: (timeline.interventions ?? []).map(normalizeIntervention),
        enrollments: timeline.enrollments ?? [],
        householdMemberships: timeline.householdMemberships ?? [],
      })),
    );
  }

  // Inscriptions aux projets ------------------------------------------------------------------

  enrollments(beneficiaryId: string): Observable<Enrollment[]> {
    return this.api.get<Enrollment[]>(`/beneficiaries/${beneficiaryId}/projects`);
  }

  enroll(beneficiaryId: string, input: EnrollmentInput): Observable<Enrollment> {
    return this.api.post<Enrollment>(`/beneficiaries/${beneficiaryId}/projects`, {
      projectId: input.projectId,
      directIndirect: input.directIndirect,
      beneficiaryType: input.beneficiaryType || null,
      zoneId: input.zoneId || null,
      notes: input.notes.trim() || null,
      registrationDate: localToday(),
    });
  }

  /** Sortie du projet : l'inscription est conservée avec sa date de sortie. */
  exit(beneficiaryId: string, enrollmentId: string, exitDate: string, notes: string) {
    const status: EnrollmentStatus = 'EXITED';
    return this.api.patch<Enrollment>(`/beneficiaries/${beneficiaryId}/projects/${enrollmentId}`, {
      status,
      exitDate,
      notes: notes.trim() || null,
    });
  }

  // Interventions ------------------------------------------------------------------------------

  interventions(projectId: string | null, status = ''): Observable<Intervention[]> {
    return this.api
      .all<Intervention>('/interventions', { projectId, status })
      .pipe(map((items) => items.map(normalizeIntervention)));
  }

  interventionsOf(beneficiaryId: string): Observable<Intervention[]> {
    return this.api.all<Intervention>('/interventions', { beneficiaryId }).pipe(
      map((items) => items.map(normalizeIntervention)),
      map((items) => items.sort((x, y) => y.occurredAt.localeCompare(x.occurredAt))),
    );
  }

  createIntervention(input: InterventionInput): Observable<Intervention> {
    return this.api.post<Intervention>('/interventions', {
      ...input,
      activityId: input.activityId || null,
      zoneId: input.zoneId || null,
      unit: input.unit.trim() || null,
    });
  }

  /** Corrige une intervention brouillon ou rejetée (le projet et l'activité restent fixés). */
  updateIntervention(
    id: string,
    input: Pick<
      InterventionInput,
      'type' | 'directIndirect' | 'occurredAt' | 'quantity' | 'unit' | 'evidenceDocumentIds'
    >,
  ): Observable<Intervention> {
    return this.api.patch<Intervention>(`/interventions/${id}`, input);
  }

  submitIntervention(id: string): Observable<Intervention> {
    return this.api.post<Intervention>(`/interventions/${id}/submit`, {});
  }

  validateIntervention(id: string): Observable<Intervention> {
    return this.api.post<Intervention>(`/interventions/${id}/validate`, {});
  }

  rejectIntervention(id: string, reason: string): Observable<Intervention> {
    return this.api.post<Intervention>(`/interventions/${id}/reject`, { reason: reason.trim() });
  }
}

function toBody(input: BeneficiaryInput): Record<string, unknown> {
  return {
    fullName: input.fullName.trim(),
    birthDate: input.birthDate || null,
    // L'âge déclaré ne sert que si la date de naissance est inconnue.
    ageYears: input.birthDate ? null : input.ageYears,
    gender: input.gender || null,
    phone: input.phone.trim() || null,
    nationalIdRef: input.nationalIdRef.trim() || null,
    villageId: input.villageId || null,
    vulnerabilityCategory: input.vulnerabilityCategory || null,
    vulnerabilityNotes: input.vulnerabilityNotes.trim() || null,
  };
}

function normalizeIntervention(item: Intervention): Intervention {
  return { ...item, quantity: apiNumber(item.quantity) };
}
