import { InjectionToken } from '@angular/core';
import { type Observable } from 'rxjs';
import { type TenantAdministration, type TenantReference } from './tenant-administration.model';

export interface TenantAdministrationRepository {
  load(tenantId: string): Observable<TenantAdministration>;
  saveReference(
    tenantId: string,
    id: string | null,
    reference: Omit<TenantReference, 'id'>,
  ): TenantAdministration;
  readNotification(tenantId: string, id: string): TenantAdministration;
}
export const TENANT_ADMINISTRATION_REPOSITORY = new InjectionToken<TenantAdministrationRepository>(
  'TenantAdministrationRepository',
);
