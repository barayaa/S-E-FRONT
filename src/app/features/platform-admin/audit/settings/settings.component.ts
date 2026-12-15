import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { BinovUserStore } from '../../users/binov-user.store';
import { EMAIL_PATTERN } from '../../users/binov-user.rules';
import { roleName } from '../../users/binov-user.model';
import { EnvironmentsOverviewComponent } from '../environments/environments.component';
import {
  DATE_FORMATS,
  PlatformSettingsStore,
  TIME_ZONES,
  type PlatformSettings,
  type UserPreferences,
} from '../platform-settings.store';

const integer = (min: number, max: number) => [
  Validators.required,
  Validators.min(min),
  Validators.max(max),
  Validators.pattern(/^\d+$/),
];
@Component({
  selector: 'binov-central-settings',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    EnvironmentsOverviewComponent,
  ],
  templateUrl: './settings.component.html',
  styleUrls: ['../../users/users.shared.scss', './settings.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CentralSettingsComponent {
  readonly store = inject(PlatformSettingsStore);
  readonly users = inject(BinovUserStore);
  readonly timeZones = TIME_ZONES;
  readonly dateFormats = DATE_FORMATS;
  readonly roleName = roleName;
  readonly message = signal('');
  readonly error = signal('');
  readonly platform = new FormGroup({
    productName: new FormControl(this.store.settings().productName, {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(60)],
    }),
    timeZone: new FormControl(this.store.settings().timeZone, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    dateFormat: new FormControl<PlatformSettings['dateFormat']>(this.store.settings().dateFormat, {
      nonNullable: true,
    }),
    language: new FormControl({ value: 'fr' as const, disabled: true }, { nonNullable: true }),
    invitationValidityDays: new FormControl(this.store.settings().invitationValidityDays, {
      nonNullable: true,
      validators: integer(1, 90),
    }),
    licenseAlertDays: new FormControl(this.store.settings().licenseAlertDays, {
      nonNullable: true,
      validators: integer(1, 365),
    }),
  });
  readonly profile = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(160),
        Validators.pattern(EMAIL_PATTERN),
      ],
    }),
  });
  readonly preferences = new FormGroup({
    pageSize: new FormControl<UserPreferences['pageSize']>(this.store.preferences().pageSize, {
      nonNullable: true,
    }),
    showInfoAlerts: new FormControl(this.store.preferences().showInfoAlerts, { nonNullable: true }),
  });
  readonly current = computed(() => this.users.currentUser());
  private profileFor = '';
  constructor() {
    this.users.load();
    effect(() => {
      const user = this.current();
      if (user && this.profileFor !== `${user.id}:${user.revision}` && !this.profile.dirty) {
        this.profileFor = `${user.id}:${user.revision}`;
        this.profile.reset({ name: user.name, email: user.email });
      }
    });
  }
  hasUnsavedChanges(): boolean {
    return this.platform.dirty || this.profile.dirty || this.preferences.dirty;
  }
  invalid(group: FormGroup, name: string): boolean {
    const control = group.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }
  savePlatform(): void {
    this.platform.markAllAsTouched();
    if (this.platform.invalid) return;
    const value = this.platform.getRawValue();
    this.store.save({
      ...value,
      productName: value.productName.trim(),
      invitationValidityDays: Number(value.invitationValidityDays),
      licenseAlertDays: Number(value.licenseAlertDays),
    });
    this.platform.markAsPristine();
    this.notify('Paramètres enregistrés.');
  }
  savePreferences(): void {
    this.store.savePreferences(this.preferences.getRawValue());
    this.preferences.markAsPristine();
    this.notify('Préférences enregistrées.');
  }
  saveProfile(): void {
    const user = this.current();
    this.profile.markAllAsTouched();
    if (!user || this.profile.invalid) return;
    this.users.update(user.id, this.profile.getRawValue(), user.revision).subscribe({
      next: () => {
        this.profile.markAsPristine();
        this.notify('Profil enregistré.');
      },
      error: (cause: unknown) => {
        this.message.set('');
        this.error.set(cause instanceof Error ? cause.message : 'Enregistrement impossible.');
      },
    });
  }
  private notify(text: string): void {
    this.error.set('');
    this.message.set(text);
  }
}
