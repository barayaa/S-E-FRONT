import { InjectionToken } from '@angular/core';
import {
  type Campaign,
  type CampaignInput,
  type CollectionData,
  type CollectionForm,
  type FormInput,
  type Submission,
} from './collection.model';
export interface CollectionRepository {
  read(): CollectionData;
  saveForm(id: string | null, revision: number, input: FormInput): CollectionForm;
  publishForm(id: string, revision: number): CollectionForm;
  newVersion(id: string): CollectionForm;
  saveCampaign(id: string | null, revision: number, input: CampaignInput): Campaign;
  submit(
    campaignId: string,
    agentId: string,
    date: string,
    answers: Readonly<Record<string, string>>,
  ): Submission;
  decide(
    id: string,
    revision: number,
    decision: 'validated' | 'rejected',
    comment: string,
  ): Submission;
}
export const COLLECTION_REPOSITORY = new InjectionToken<CollectionRepository>(
  'CollectionRepository',
);
