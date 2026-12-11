import { ChangeDetectionStrategy, Component, input } from '@angular/core';

const paths = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  building:
    'M4 21V5l8-3 8 3v16 M2 21h20 M8 7h1 M15 7h1 M8 11h1 M15 11h1 M8 15h1 M15 15h1 M10 21v-3h4v3',
  key: 'M14 10a4 4 0 1 0-4 4 M11 13l-8 8H1v-3l8-8 M16 6h.01',
  layers: 'm12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  server: 'M4 3h16v7H4z M4 14h16v7H4z M7 6.5h.01 M7 17.5h.01 M11 6.5h6 M11 17.5h6',
  mail: 'M3 5h18v14H3z m0 0 9 7 9-7',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2',
  settings:
    'm9 3-1 3-3 1-2 4 2 2 1 3 4 2 2-2 3-1 2-4-2-2-1-3-4-2-1 1 M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  chevron: 'm9 5 7 7-7 7',
  down: 'm6 9 6 6 6-6',
  arrow: 'M4 12h16 m-6-6 6 6-6 6',
  arrowUp: 'M7 17 17 7 M7 7h10v10',
  menu: 'M3 6h18 M3 12h18 M3 18h18',
  collapse: 'M3 4h18v16H3z M9 4v16 m7-11-3 3 3 3',
  close: 'm6 6 12 12 M6 18 18 6',
  shield: 'm12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6z m-4 10 3 3 5-6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  eyeOff:
    'm3 3 18 18 M10 5a12 12 0 0 1 12 7 17 17 0 0 1-3 4 M6 6a18 18 0 0 0-4 6s4 7 10 7c2 0 4-1 6-2 M9 9a4 4 0 0 0 6 6',
  lock: 'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4',
  refresh: 'M20 7v5h-5 M4 17v-5h5 M5 8a8 8 0 0 1 13-3l2 3 M4 16l2 3a8 8 0 0 0 13-3',
  calendar: 'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4',
  check: 'm5 12 4 4L19 6',
  alert: 'm12 3 10 18H2z M12 9v5 M12 17h.01',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 11v6 M12 7h.01',
  logout: 'M9 3H3v18h6 M9 12h12 m-4-4 4 4-4 4',
  user: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-2a8 6 0 0 1 16 0v2',
  plus: 'M12 5v14 M5 12h14',
  folder: 'M3 7V4h6l3 3h9v13H3z M3 10h18',
  network: 'M9 2h6v5H9z M2 17h6v5H2z M16 17h6v5h-6z M12 7v5 M5 17v-5h14v5',
  target:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10 M12 10v4 M10 12h4',
  checklist: 'M9 5h12 M9 12h12 M9 19h12 M2 5l2 2 3-4 M2 12l2 2 3-4 M2 19l2 2 3-4',
  clipboard: 'M8 5H4v17h16V5h-4 M8 2h8v5H8z M8 12h8 M8 17h5',
  chart: 'M3 3v18h19 M7 16v-4 M12 16V8 M17 16V4',
  compass: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 m4 6-2 6-6 2 2-6z',
  users:
    'M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M2 21v-3a7 5 0 0 1 14 0v3 M17 3a4 4 0 0 1 0 8 M19 14a5 5 0 0 1 3 4v3',
  files: 'M7 2h9l5 5v13H7z M16 2v6h5 M3 6v16h14 M11 12h6 M11 16h6',
  ledger: 'M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z M5 19a2 2 0 0 1 2-2h12 M9 7h6 M9 11h6',
} as const;
export type IconName = keyof typeof paths;
@Component({
  selector: 'binov-icon',
  standalone: true,
  template:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="paths[name()]" /></svg>',
  styles: [
    ':host { display:inline-flex; width:1.2em; height:1.2em; flex-shrink:0; vertical-align:middle; } svg { width:100%; height:100%; }',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  readonly name = input<IconName>('grid');
  protected readonly paths = paths;
}
