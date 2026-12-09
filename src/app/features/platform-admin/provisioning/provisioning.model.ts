import type { Organization } from '../organizations/organization.model';
import type { StatusTone } from '../../../shared/components/status-badge/status-badge.component';

export type ProvisioningOperationStatus = 'running' | 'failed' | 'succeeded';
export type ProvisioningStepStatus = 'waiting' | 'running' | 'failed' | 'succeeded';
export const PROVISIONING_STEPS = [
  {
    key: 'checks',
    name: 'Contrôles préalables',
    description: 'Organisation, licence, modules et dépendances.',
  },
  {
    key: 'environment',
    name: 'Environnement dédié',
    description: 'Préparation de l’espace isolé de l’organisation.',
  },
  {
    key: 'migrations',
    name: 'Migrations du schéma',
    description: 'Mise à niveau du schéma métier commun.',
  },
  {
    key: 'initialization',
    name: 'Initialisation',
    description: 'Préparation de la configuration et des référentiels communs.',
  },
  {
    key: 'availability',
    name: 'Contrôle de disponibilité',
    description: 'Vérification de la préparation de l’environnement.',
  },
] as const;
export type ProvisioningStepKey = (typeof PROVISIONING_STEPS)[number]['key'];
export interface ProvisioningStep {
  readonly key: ProvisioningStepKey;
  readonly status: ProvisioningStepStatus;
  readonly completedAt: string | null;
}
export const PROVISIONING_FAILURES = {
  PRECHECK_FAILED: {
    label: 'Contrôle préalable bloqué',
    message: 'La configuration ne satisfait pas les contrôles préalables.',
  },
  ENVIRONMENT_UNAVAILABLE: {
    label: 'Environnement indisponible',
    message: 'L’environnement dédié n’a pas pu être préparé.',
  },
  MIGRATION_BLOCKED: {
    label: 'Migration interrompue',
    message: 'La préparation du schéma n’a pas abouti.',
  },
  INITIALIZATION_FAILED: {
    label: 'Initialisation interrompue',
    message: 'L’initialisation de l’environnement n’a pas abouti.',
  },
  AVAILABILITY_FAILED: {
    label: 'Contrôle de disponibilité échoué',
    message: 'La disponibilité de l’environnement n’a pas pu être confirmée.',
  },
} as const;
export type ProvisioningFailureCode = keyof typeof PROVISIONING_FAILURES;
export const PROVISIONING_FAILURE_STEP: Record<ProvisioningFailureCode, ProvisioningStepKey> = {
  PRECHECK_FAILED: 'checks',
  ENVIRONMENT_UNAVAILABLE: 'environment',
  MIGRATION_BLOCKED: 'migrations',
  INITIALIZATION_FAILED: 'initialization',
  AVAILABILITY_FAILED: 'availability',
};
export interface ProvisioningError {
  readonly code: ProvisioningFailureCode;
  readonly message: string;
  readonly step: ProvisioningStepKey;
  readonly date: string;
}
export interface ProvisioningEvent {
  readonly id: string;
  readonly date: string;
  readonly title: string;
  readonly detail: string;
  readonly attempt: number;
  readonly step: ProvisioningStepKey | null;
  readonly error: ProvisioningError | null;
}
export interface ProvisioningOperation {
  readonly id: string;
  readonly organizationId: string;
  readonly status: ProvisioningOperationStatus;
  readonly revision: number;
  readonly attempt: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly finishedAt: string | null;
  readonly schemaVersion: string | null;
  readonly steps: readonly ProvisioningStep[];
  readonly error: ProvisioningError | null;
  readonly history: readonly ProvisioningEvent[];
}
export type ProvisioningAction = 'request' | 'retry' | 'advance' | 'fail' | 'complete';
export interface ProvisioningCommand {
  readonly action: ProvisioningAction;
  readonly organizationId: string;
  readonly expectedRevision?: number;
  readonly expectedOrganizationHistoryLength: number;
  readonly expectedLicenseRevision: number;
  readonly reason: string;
  readonly failureCode?: ProvisioningFailureCode;
}
export interface ProvisioningResult {
  readonly operation: ProvisioningOperation;
  readonly organization: Organization;
}
export const PROVISIONING_OPERATION_STATUS: Record<
  ProvisioningOperationStatus,
  { readonly label: string; readonly tone: StatusTone }
> = {
  running: { label: 'En cours', tone: 'info' },
  failed: { label: 'En échec', tone: 'danger' },
  succeeded: { label: 'Prêt', tone: 'success' },
};
export const PROVISIONING_STEP_STATUS: Record<ProvisioningStepStatus, string> = {
  waiting: 'À venir',
  running: 'En cours',
  failed: 'En échec',
  succeeded: 'Terminée',
};
export function provisioningProgress(operation: ProvisioningOperation): number {
  return Math.round(
    (operation.steps.filter((step) => step.status === 'succeeded').length /
      operation.steps.length) *
      100,
  );
}
