import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ReportBuilderComponent } from './report-builder.component';
import { ReportHistoryComponent } from './report-history.component';
import { ReportingDashboardComponent } from './reporting-dashboard.component';
import { ReportingStore } from './reporting.store';
type View = 'dashboard' | 'generate' | 'history';
@Component({
  selector: 'binov-reporting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    NzButtonModule,
    PageHeaderComponent,
    ReportingDashboardComponent,
    ReportBuilderComponent,
    ReportHistoryComponent,
  ],
  templateUrl: './reporting.component.html',
  styleUrls: ['./reporting.scss'],
})
export class ReportingComponent {
  readonly store = inject(ReportingStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly view = signal<View>('dashboard');
  private readonly builder = viewChild(ReportBuilderComponent);
  readonly tabs: readonly { id: View; label: string }[] = [
    { id: 'dashboard', label: 'Tableau de bord' },
    { id: 'generate', label: 'Générer un rapport' },
    { id: 'history', label: 'Historique' },
  ];
  constructor() {
    const release = this.store.context.registerProjectChangeGuard(() => this.confirmDiscard());
    this.destroyRef.onDestroy(release);
    effect(() => {
      this.store.key();
      untracked(() => this.view.set('dashboard'));
    });
  }
  hasUnsavedChanges(): boolean {
    return this.builder()?.hasUnsavedChanges() ?? false;
  }
  private confirmDiscard(): boolean {
    return (
      !this.hasUnsavedChanges() ||
      globalThis.confirm('Quitter cette saisie sans enregistrer les modifications ?')
    );
  }
  show(view: View): void {
    if (view !== this.view() && !this.confirmDiscard()) return;
    this.view.set(view);
  }
  chooseProject(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (!this.store.context.selectProject(select.value))
      select.value = this.store.context.activeProject()?.id ?? '';
  }
}
