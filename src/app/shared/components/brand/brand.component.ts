import { ChangeDetectionStrategy, Component, input } from '@angular/core';
@Component({
  selector: 'binov-brand',
  standalone: true,
  template: `<span class="mark" aria-hidden="true"
      ><svg viewBox="0 0 32 32" fill="none">
        <path d="M7 5h10c6 0 9 7 4 11 6 4 2 11-4 11H7V5Z" stroke="currentColor" stroke-width="3" />
        <path
          d="M13 11h4M13 21h4"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
        /></svg
    ></span>
    @if (!compact()) {
      <span class="wordmark"
        >BINOV<span>{{ subtitle() }}</span></span
      >
    }`,
  styles: [
    ':host { display:inline-flex; align-items:center; gap:11px; color:var(--brand-ink, var(--binov-institutional)); } .mark { width:36px; height:36px; display:grid; place-items:center; background:var(--binov-primary); border-radius:6px; color:white; } svg{width:29px;height:29px} .wordmark{font-size:20px;font-weight:700;letter-spacing:.06em;line-height:1.1} .wordmark span{display:block;font-size:10.5px;letter-spacing:.1em;font-weight:500;margin-top:5px;color:var(--brand-muted, var(--binov-text-secondary))}',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandComponent {
  readonly compact = input(false);
  readonly subtitle = input('SUIVI & ÉVALUATION');
}
