import { InjectionToken, type Signal } from '@angular/core';
import type { LogicalFramework } from '../logical-framework/logical-framework.model';
import type { ResultIndicatorLinks } from '../logical-framework/result-indicator-links';
import type {
  Indicator,
  IndicatorInformation,
  Measurement,
  MeasurementInput,
} from './indicator.model';

export interface IndicatorAssociation {
  readonly frameworkId: string;
  readonly nodeId: string;
}

export interface IndicatorData {
  readonly indicators: readonly Indicator[];
  readonly measurements: readonly Measurement[];
}

export type MeasurementAction = 'submit' | 'approve' | 'reject' | 'correct';

/** Indicateurs du projet actif (module M3). Implémentation HTTP à venir. */
export interface IndicatorRepository {
  /** Incrémenté à chaque modification, pour rafraîchir les vues dépendantes. */
  readonly changes: Signal<number>;
  readonly links: ResultIndicatorLinks;

  read(): IndicatorData;
  references(ids: readonly string[]): readonly Pick<Indicator, 'id' | 'code' | 'name'>[];
  frameworksForProject(): readonly LogicalFramework[];
  save(
    id: string | null,
    revision: number,
    input: IndicatorInformation,
    reason: string,
    association: IndicatorAssociation | null,
  ): Indicator;
  saveMeasurement(
    indicatorId: string,
    id: string | null,
    revision: number,
    input: MeasurementInput,
  ): Measurement;
  transitionMeasurement(
    id: string,
    revision: number,
    action: MeasurementAction,
    reason: string,
  ): void;
  previewImport(
    indicatorId: string,
    inputs: readonly MeasurementInput[],
  ): readonly { readonly input: MeasurementInput; readonly error: string }[];
  importMeasurements(indicatorId: string, inputs: readonly MeasurementInput[]): void;
}

export const INDICATOR_REPOSITORY = new InjectionToken<IndicatorRepository>('IndicatorRepository');
