import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { ApiError } from '../../../../core/models/api-response';
import { OrganizationSettingsService } from './organization-settings.service';
import { TenantAdministrationStore } from '../tenant-administration.store';

@Component({
  selector: 'binov-tenant-settings',
  standalone: true,
  imports: [
    DisplayDatePipe,
    RouterLink,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
  ],
  templateUrl: './tenant-settings.component.html',
  styleUrl: '../tenant-administration.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TenantSettingsComponent {
  readonly store = inject(TenantAdministrationStore);
  private readonly settings = inject(OrganizationSettingsService);
  readonly saving = signal(false);
  readonly tab = signal('general');
  readonly error = signal('');
  readonly success = signal('');
  readonly form = new FormGroup({
    logoDataUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(300000)],
    }),
    displayName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(160)],
    }),
    primaryColor: new FormControl('#1f5fd6', {
      nonNullable: true,
      validators: [Validators.pattern(/^#[0-9a-f]{6}$/i)],
    }),
    timezone: new FormControl('Africa/Niamey', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    dateFormat: new FormControl<'dd/MM/yyyy' | 'yyyy-MM-dd'>('dd/MM/yyyy', { nonNullable: true }),
    digest: new FormControl(true, { nonNullable: true }),
  });
  readonly organization = this.store.context.organization;
  private hydrated = '';
  private destroyed = false;
  private readonly destroyRef = inject(DestroyRef);
  constructor() {
    this.destroyRef.onDestroy(() => (this.destroyed = true));
    effect(() => {
      const settings = this.store.settings();
      const id = this.store.tenantId();
      if (settings && this.hydrated !== id) {
        this.hydrated = id;
        this.form.reset(settings);
        this.error.set('');
        this.success.set('');
        this.tab.set('general');
      }
    });
  }
  uploadLogo(event: Event): void {
    if (!this.store.can('settings.manage')) return;
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 200 * 1024) {
      this.error.set('Choisissez une image PNG, JPEG ou WebP de 200 Ko maximum.');
      return;
    }
    const tenantId = this.store.tenantId();
    const reader = new FileReader();
    reader.onload = () => {
      if (this.destroyed || tenantId !== this.store.tenantId() || typeof reader.result !== 'string')
        return;
      this.form.controls.logoDataUrl.setValue(reader.result);
      this.form.markAsDirty();
      this.error.set('');
    };
    reader.onerror = () => {
      if (!this.destroyed && tenantId === this.store.tenantId())
        this.error.set('Lecture du logo impossible.');
    };
    reader.readAsDataURL(file);
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }
  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    this.settings.save(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.success.set('Paramètres enregistrés.');
        // Recharge le contexte : nom affiché, couleur et format de date à jour partout.
        this.store.refreshCurrent();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }
}
