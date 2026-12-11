import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, of, switchMap, timer } from 'rxjs';
import { ApiClient } from './api-client';

/** Notification de workflow, telle que le serveur la renvoie. */
export interface InboxNotification {
  readonly id: string;
  readonly type: string;
  readonly title: string;
  readonly body: string | null;
  readonly link: string | null;
  readonly entityType: string | null;
  readonly entityId: string | null;
  readonly actorName: string | null;
  readonly createdAt: string;
  readonly readAt: string | null;
}

interface Inbox {
  readonly unreadCount: number;
  readonly items: InboxNotification[];
}

interface UnreadCount {
  readonly unreadCount: number;
}

/** Relecture du compteur : une minute suffit pour un circuit de validation. */
const POLL_MS = 60_000;

/**
 * Boîte de réception de l'utilisateur connecté (`/notifications`) : chacun ne voit que
 * les siennes. Le compteur est relu toutes les minutes tant que l'espace est ouvert ;
 * la liste est chargée à l'ouverture de la cloche ou de la page.
 */
@Injectable({ providedIn: 'root' })
export class NotificationInboxService {
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);

  readonly unreadCount = signal(0);
  readonly items = signal<readonly InboxNotification[]>([]);
  readonly loading = signal(false);
  readonly unread = computed(() => this.items().filter((item) => !item.readAt));

  /** Démarre la relecture du compteur ; arrêtée avec le composant appelant. */
  watch(destroyRef: DestroyRef): void {
    timer(0, POLL_MS)
      .pipe(
        switchMap(() =>
          this.api.get<UnreadCount>('/notifications/unread-count').pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((result) => {
        if (result) this.unreadCount.set(result.unreadCount);
      });
  }

  load(): void {
    this.loading.set(true);
    this.api.get<Inbox>('/notifications').subscribe({
      next: (inbox) => {
        this.items.set(inbox.items);
        this.unreadCount.set(inbox.unreadCount);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Marque comme lue puis ouvre l'objet concerné. */
  open(item: InboxNotification): void {
    if (!item.readAt) this.markRead(item);
    if (item.link) void this.router.navigateByUrl(item.link);
  }

  markRead(item: InboxNotification): void {
    if (item.readAt) return;
    this.api.post<UnreadCount>(`/notifications/${item.id}/read`).subscribe((result) => {
      this.unreadCount.set(result.unreadCount);
      this.replace(item.id, new Date().toISOString());
    });
  }

  markAllRead(): void {
    this.api.post<UnreadCount>('/notifications/read-all').subscribe(() => {
      const now = new Date().toISOString();
      this.unreadCount.set(0);
      this.items.update((items) => items.map((item) => ({ ...item, readAt: item.readAt ?? now })));
    });
  }

  private replace(id: string, readAt: string): void {
    this.items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, readAt } : item)),
    );
  }
}
