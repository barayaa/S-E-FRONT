import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { FinanceStore } from '../finance.store';
@Component({
  selector: 'binov-finance-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, PageHeaderComponent],
  templateUrl: './finance-shell.component.html',
  styleUrl: './finance-shell.scss',
})
export class FinanceShellComponent {
  readonly store = inject(FinanceStore);
  readonly tabs = [
    { label: 'Vue d’ensemble', path: '/tenant-workspace/finances', exact: true },
    { label: 'Lignes budgétaires', path: '/tenant-workspace/finances/lignes', exact: false },
    { label: 'Engagements', path: '/tenant-workspace/finances/engagements', exact: false },
    { label: 'Dépenses', path: '/tenant-workspace/finances/depenses', exact: false },
    {
      label: 'Bailleurs et décaissements',
      path: '/tenant-workspace/finances/bailleurs',
      exact: false,
    },
    { label: 'États', path: '/tenant-workspace/finances/etats', exact: false },
  ] as const;
  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.store.context.selectProject(select.value))
      select.value = this.store.context.activeProject()?.id ?? '';
  }
}
