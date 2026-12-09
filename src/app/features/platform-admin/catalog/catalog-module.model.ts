import type { IconName } from '../../../shared/components/icon/icon.component';
import type { StatusTone } from '../../../shared/components/status-badge/status-badge.component';

/** Modèles provisoires de catalogue, distincts des implémentations et des licences. */
export type ModuleCategory = 'base' | 'complementary';
export type DevelopmentStatus = 'declared' | 'developed' | 'tested';
export type TechnicalAvailability = 'unavailable' | 'available' | 'validated';
export type PublicationStatus = 'unpublished' | 'published' | 'withdrawn';
export type RelationValidation = 'proposed' | 'confirmed';
export interface ModuleDependency {
  readonly moduleId: string;
  readonly minimumVersion: string;
  readonly validation: RelationValidation;
}
export interface ModuleInteraction {
  readonly moduleId: string;
  readonly direction: 'consumes' | 'provides';
  readonly description: string;
  readonly validation: RelationValidation;
}
export interface ModulePermission {
  readonly code: string;
  readonly description: string;
}
export interface ModuleEvent {
  readonly id: string;
  readonly date: string;
  readonly title: string;
  readonly detail: string;
}
export interface ModuleInformation {
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly objectives: string;
  readonly category: ModuleCategory;
  readonly version: string;
  readonly features: readonly string[];
  readonly icon: IconName;
  readonly dependencies: readonly ModuleDependency[];
  readonly interactions: readonly ModuleInteraction[];
}
export interface CatalogModule extends ModuleInformation {
  readonly id: string;
  readonly development: DevelopmentStatus;
  readonly availability: TechnicalAvailability;
  readonly publication: PublicationStatus;
  /** Projection commerciale réservée aux données de démonstration ; jamais une attestation technique. */
  readonly demoCommercial: { readonly available: boolean; readonly publication: PublicationStatus };
  readonly permissions: readonly ModulePermission[];
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly systemDefined: boolean;
  readonly history: readonly ModuleEvent[];
}
interface StatusPresentation {
  readonly label: string;
  readonly tone: StatusTone;
}
export const MODULE_CATEGORY: Record<ModuleCategory, string> = {
  base: 'Base',
  complementary: 'Complémentaire',
};
export const DEVELOPMENT_STATUS: Record<DevelopmentStatus, StatusPresentation> = {
  declared: { label: 'Déclaré', tone: 'neutral' },
  developed: { label: 'Développé', tone: 'info' },
  tested: { label: 'Testé', tone: 'success' },
};
export const TECHNICAL_AVAILABILITY: Record<TechnicalAvailability, StatusPresentation> = {
  unavailable: { label: 'Non disponible', tone: 'neutral' },
  available: { label: 'Disponible, à valider', tone: 'info' },
  validated: { label: 'Disponible et validé', tone: 'success' },
};
export const PUBLICATION_STATUS: Record<PublicationStatus, StatusPresentation> = {
  unpublished: { label: 'Non publié', tone: 'neutral' },
  published: { label: 'Publié', tone: 'success' },
  withdrawn: { label: 'Retiré', tone: 'warning' },
};
export const MODULE_ICONS: readonly { readonly value: IconName; readonly label: string }[] = [
  { value: 'folder', label: 'Projets' },
  { value: 'network', label: 'Résultats et liens' },
  { value: 'target', label: 'Indicateurs' },
  { value: 'checklist', label: 'Exécution' },
  { value: 'clipboard', label: 'Collecte' },
  { value: 'chart', label: 'Analyse' },
  { value: 'compass', label: 'Évaluation' },
  { value: 'users', label: 'Bénéficiaires' },
  { value: 'alert', label: 'Risques' },
  { value: 'files', label: 'Documents' },
  { value: 'layers', label: 'Autre capacité' },
];
