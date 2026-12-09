import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type { ApiPage } from '../../../../core/models/api-response';
import { ApiClient } from '../../../../core/services/api-client';
import type {
  AssignmentInput,
  CreatedUser,
  ProjectChoice,
  RoleSummary,
  UserDetail,
  UserInput,
  UserListItem,
  UserQuery,
} from './user-admin.model';

/** Comptes utilisateurs et affectations de rôles (`/api/v1/users`). */
@Injectable({ providedIn: 'root' })
export class UserAdminService {
  private readonly api = inject(ApiClient);

  // Comptes -------------------------------------------------------------------

  getPage(query: UserQuery): Observable<ApiPage<UserListItem>> {
    return this.api.page<UserListItem>('/users', {
      q: query.q?.trim(),
      status: query.status,
      roleId: query.roleId,
      page: query.page ?? 0,
      size: query.size ?? 20,
      sort: 'lastName,asc',
    });
  }

  getById(userId: string): Observable<UserDetail> {
    return this.api.get<UserDetail>(`/users/${userId}`);
  }

  create(organizationId: string, input: UserInput): Observable<CreatedUser> {
    return this.api.post<CreatedUser>('/users', { ...toBody(input), organizationId });
  }

  update(userId: string, input: UserInput): Observable<UserDetail> {
    return this.api.patch<UserDetail>(`/users/${userId}`, toBody(input));
  }

  activate(userId: string): Observable<UserDetail> {
    return this.api.post<UserDetail>(`/users/${userId}/activate`);
  }

  deactivate(userId: string): Observable<UserDetail> {
    return this.api.post<UserDetail>(`/users/${userId}/deactivate`);
  }

  unlock(userId: string): Observable<UserDetail> {
    return this.api.post<UserDetail>(`/users/${userId}/unlock`);
  }

  // Rôles et affectations ------------------------------------------------------

  getRoles(): Observable<RoleSummary[]> {
    return this.api.get<RoleSummary[]>('/roles');
  }

  assignRole(userId: string, input: AssignmentInput): Observable<unknown> {
    return this.api.post(`/users/${userId}/roles`, {
      roleId: input.roleId,
      organizationId: input.organizationId,
      projectId: input.level === 'project' ? input.targetId : null,
      regionId: input.level === 'region' ? input.targetId : null,
    });
  }

  /** Liste minimale prévue pour les affectations (droit `project:read_metadata`). */
  getProjectChoices(): Observable<ProjectChoice[]> {
    return this.api.get<ProjectChoice[]>('/projects/metadata');
  }

  revokeRole(userId: string, assignmentId: string): Observable<unknown> {
    return this.api.delete(`/users/${userId}/roles/${assignmentId}`);
  }
}

function toBody(input: UserInput) {
  return {
    email: input.email.trim().toLowerCase(),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    phone: input.phone.trim() || null,
  };
}
