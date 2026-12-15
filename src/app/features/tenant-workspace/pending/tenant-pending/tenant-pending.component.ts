import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { TenantWorkspaceContext } from '../../../../core/services/tenant-workspace-context';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

@Component({
  selector: 'binov-tenant-pending',
  standalone: true,
  imports: [RouterLink, NzButtonModule, IconComponent],
  template: `<a class="back-link" routerLink="/tenant-workspace">Retour à la vue d’ensemble</a>
    <section>
      <span class="module-icon"><binov-icon [name]="module()?.icon ?? 'compass'" /></span>
      <p class="organization">{{ context.organization()?.name }}</p>
      <h1>{{ title() }}</h1>
      <p>{{ description() }}</p>
      <a nz-button routerLink="/tenant-workspace">Revenir à mon espace</a>
    </section>`,
  styles: [
    ':host{display:block}.back-link{font-size:12px}section{max-width:640px;margin:65px auto;padding:45px 30px;text-align:center}.module-icon{display:grid;place-items:center;width:58px;height:58px;margin:0 auto 24px;border:1px solid #dfe7f2;border-radius:12px;background:white;color:#6486b4;font-size:27px}.organization{font-size:11px;color:#8596ac;margin-bottom:12px}h1{font-size:26px;line-height:1.4;letter-spacing:-.5px;color:#2b4465}p{font-size:13px;line-height:1.9;color:var(--binov-text-secondary);margin:16px auto 26px;max-width:440px}',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TenantPendingComponent {
  readonly context = inject(TenantWorkspaceContext);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly data = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly module = computed(() =>
    this.context.accessibleModules().find((module) => module.code === this.params().get('code')),
  );
  readonly title = computed(() =>
    this.params().get('code')
      ? (this.module()?.name ?? 'Module non accessible')
      : String(this.data()['breadcrumb'] ?? 'Espace en préparation'),
  );
  readonly description = computed(() =>
    this.data()['denied']
      ? 'Vos permissions ne permettent pas de consulter cette page dans l’organisation active.'
      : this.params().get('code') && !this.module()
        ? 'Ce module n’est pas disponible dans le contexte de votre organisation.'
        : 'Cette fonctionnalité sera disponible prochainement dans votre espace de travail.',
  );
}
