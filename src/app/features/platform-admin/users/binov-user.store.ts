import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, tap } from 'rxjs';
import { BINOV_USER_REPOSITORY, CURRENT_BINOV_USER_ID } from './binov-user.repository';
import { userCommandIssues } from './binov-user.rules';
import type {
  BinovUser,
  BinovUserCommand,
  BinovUserEvent,
  BinovUserInput,
} from './binov-user.model';

@Injectable({ providedIn: 'root' })
export class BinovUserStore {
  private readonly repository = inject(BINOV_USER_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  private readonly records = signal<readonly BinovUser[]>([]);
  readonly users = computed(() =>
    [...this.records()].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
  );
  readonly events = computed<readonly BinovUserEvent[]>(() =>
    this.records().flatMap((user) => user.history),
  );
  readonly currentUserId = CURRENT_BINOV_USER_ID;
  readonly currentUser = computed(() =>
    this.records().find((item) => item.id === CURRENT_BINOV_USER_ID),
  );
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal('');
  constructor() {
    this.load();
  }
  load(force = false): void {
    if (this.loading() || (this.loaded() && !force)) return;
    this.loading.set(true);
    this.error.set('');
    this.repository
      .list()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (records) => {
          this.records.set(records);
          this.loaded.set(true);
        },
        error: () => this.error.set('Impossible de charger les utilisateurs BINOV. Réessayez.'),
      });
  }
  find(id: string): BinovUser | undefined {
    return this.records().find((item) => item.id === id);
  }
  issues(user: BinovUser, command: BinovUserCommand): readonly string[] {
    return userCommandIssues(user, this.records(), command, this.currentUser());
  }
  create(input: BinovUserInput): Observable<BinovUser> {
    return this.repository.create(input).pipe(tap((user) => this.upsert(user)));
  }
  update(
    id: string,
    input: Pick<BinovUserInput, 'name' | 'email'>,
    revision: number,
  ): Observable<BinovUser> {
    return this.repository.update(id, input, revision).pipe(tap((user) => this.upsert(user)));
  }
  execute(id: string, command: BinovUserCommand): Observable<BinovUser> {
    return this.repository.execute(id, command).pipe(tap((user) => this.upsert(user)));
  }
  private upsert(user: BinovUser): void {
    this.records.update((records) => [...records.filter((item) => item.id !== user.id), user]);
  }
}
