import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';

import { ApiClient } from './api-client';

/** Mesure d'indicateur soumise que l'utilisateur peut valider (GET /realisations/pending). */
export interface PendingRealisation {
  readonly id: string;
  readonly indicatorId: string;
  readonly indicatorCode: string;
  readonly indicatorTitle: string;
  readonly unit: string | null;
  readonly projectId: string;
  readonly projectCode: string | null;
  readonly projectName: string;
  readonly value: number | null;
  readonly textValue: string | null;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly submittedByName: string | null;
  readonly submittedAt: string | null;
}

/**
 * « À valider » : ce qui attend une décision de l'utilisateur connecté. Alimente le compteur du
 * menu et la liste en tête des indicateurs. Sans le droit de valider, la liste reste vide.
 */
@Injectable({ providedIn: 'root' })
export class PendingValidationsStore {
  private readonly api = inject(ApiClient);
  readonly items = signal<readonly PendingRealisation[]>([]);
  readonly count = computed(() => this.items().length);

  refresh(): void {
    this.api
      .get<PendingRealisation[]>('/realisations/pending')
      .pipe(catchError(() => of([] as PendingRealisation[])))
      .subscribe((items) => this.items.set(items ?? []));
  }

  remove(id: string): void {
    this.items.update((list) => list.filter((item) => item.id !== id));
  }
}
