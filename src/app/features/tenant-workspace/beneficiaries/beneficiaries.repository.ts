import { InjectionToken } from '@angular/core';
import {
  type Beneficiary,
  type BeneficiaryInput,
  type BeneficiaryService,
  type BeneficiaryStatus,
} from './beneficiaries.model';
export interface BeneficiariesRepository {
  read(): readonly Beneficiary[];
  save(id: string | null, revision: number, input: BeneficiaryInput): Beneficiary;
  changeStatus(
    id: string,
    revision: number,
    status: BeneficiaryStatus,
    reason: string,
  ): Beneficiary;
  saveService(id: string, revision: number, input: Omit<BeneficiaryService, 'id'>): Beneficiary;
  removeService(id: string, revision: number, serviceId: string): Beneficiary;
}
export const BENEFICIARIES_REPOSITORY = new InjectionToken<BeneficiariesRepository>(
  'BeneficiariesRepository',
);
