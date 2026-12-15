import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  NgZone,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Notifications flottantes pour toute l'application.
 *
 * Les écrans affichent leurs retours (« La mesure est enregistrée… », erreurs du serveur) dans des
 * bandeaux `role="status"` / `role="alert"`. Plutôt que de modifier chaque écran, ce composant
 * repère ces bandeaux, les masque (voir styles globaux) et rejoue leur texte en notification
 * en haut à droite. Ajouter la classe `keep-inline` à un bandeau pour le garder dans la page.
 */
export const TOAST_SOURCES = [
  '.feedback.success',
  '.feedback.error',
  '.notice-box.is-success',
  '.notice-box.is-error',
  '.notice.success',
  '.notice.error',
]
  .map((selector) => `${selector}[role]:not(.keep-inline)`)
  .join(', ');

interface Toast {
  readonly id: number;
  readonly kind: 'success' | 'error';
  readonly text: string;
}

@Component({
  selector: 'binov-toast-host',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toasts(); track toast.id) {
        <div class="toast" [class.error]="toast.kind === 'error'" role="status">
          <span class="toast-icon">{{ toast.kind === 'error' ? '!' : '✓' }}</span>
          <div class="toast-body">
            <strong>{{ toast.kind === 'error' ? 'Action impossible' : 'C’est fait' }}</strong>
            <p>{{ toast.text }}</p>
          </div>
          <button type="button" aria-label="Fermer" (click)="close(toast.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-stack {
      position: fixed;
      top: 18px;
      right: 18px;
      z-index: 2000;
      display: grid;
      gap: 10px;
      width: min(380px, calc(100vw - 36px));
      pointer-events: none;
    }
    .toast {
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 12px;
      align-items: start;
      padding: 14px 14px 14px 16px;
      border: 1px solid #d1fadf;
      border-left: 4px solid #16a34a;
      border-radius: 12px;
      background: #fff;
      box-shadow:
        0 12px 32px -12px #0f1f3859,
        0 2px 6px #0f1f3814;
      pointer-events: auto;
      animation: toast-in 0.22s ease-out;
    }
    .toast.error {
      border-color: #fecaca;
      border-left-color: #dc2626;
    }
    .toast-icon {
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #16a34a;
      font-size: 13px;
      font-weight: 800;
      color: #fff;
    }
    .error .toast-icon {
      background: #dc2626;
    }
    strong {
      font-size: 13.5px;
      color: #0f1f38;
    }
    p {
      margin: 2px 0 0;
      font-size: 13px;
      line-height: 1.4;
      color: #475569;
    }
    button {
      border: 0;
      background: none;
      font-size: 18px;
      line-height: 1;
      color: #94a3b8;
      cursor: pointer;
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(-8px);
      }
    }
  `,
})
export class ToastHostComponent {
  readonly toasts = signal<readonly Toast[]>([]);
  private readonly seen = new WeakMap<Element, string>();
  private nextId = 1;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const zone = inject(NgZone);
    const observer = new MutationObserver(() => zone.run(() => this.scan()));
    zone.runOutsideAngular(() =>
      observer.observe(document.body, { childList: true, subtree: true, characterData: true }),
    );
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  close(id: number): void {
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }

  private scan(): void {
    document.querySelectorAll(TOAST_SOURCES).forEach((element) => {
      const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (!text || this.seen.get(element) === text) return;
      this.seen.set(element, text);
      const kind = /success/.test(element.className) ? 'success' : 'error';
      this.push(kind, text);
    });
  }

  private push(kind: Toast['kind'], text: string): void {
    if (this.toasts().some((toast) => toast.text === text)) return;
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-3), { id, kind, text }]);
    setTimeout(() => this.close(id), kind === 'error' ? 8000 : 4500);
  }
}
