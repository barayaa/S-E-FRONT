import { DestroyRef, Injectable, InjectionToken, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timer } from 'rxjs';

export const LICENSE_DATE = new InjectionToken<() => string>('LicenseCivilDate', {
  providedIn: 'root',
  factory: () => () => new Date().toISOString().slice(0, 10),
});
@Injectable({ providedIn: 'root' })
export class LicenseClock {
  private readonly readDate = inject(LICENSE_DATE);
  readonly today = signal(this.readDate());
  constructor() {
    timer(60_000, 60_000)
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.refresh());
  }
  refresh(): void {
    this.today.set(this.readDate());
  }
}
