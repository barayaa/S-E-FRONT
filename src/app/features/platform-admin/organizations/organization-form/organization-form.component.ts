import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { GENERAL_FIELDS, CONTACT_FIELDS } from '../organization.fields';
import { OrganizationStore } from '../organization.store';
import {
  OrganizationInformation,
  OrganizationType,
  ORGANIZATION_TYPES,
} from '../organization.model';

export const trimmedRequired = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value.trim() ? null : { required: true };
export const websiteValidator = (control: AbstractControl<string>): ValidationErrors | null => {
  if (!control.value.trim()) return null;
  try {
    const url = new URL(control.value);
    return ['http:', 'https:'].includes(url.protocol) &&
      url.hostname.includes('.') &&
      !url.username &&
      !url.password
      ? null
      : { website: true };
  } catch {
    return { website: true };
  }
};
const text = (required = false, max = 160): FormControl<string> =>
  new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(max), ...(required ? [trimmedRequired] : [])],
  });
const email = (required = false): FormControl<string> =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.email,
      Validators.maxLength(254),
      ...(required ? [trimmedRequired] : []),
    ],
  });
const phone = (): FormControl<string> =>
  new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(30),
      Validators.pattern(/^(?=(?:\D*\d){7,20}\D*$)[+\d\s().-]+$/),
    ],
  });
@Component({
  selector: 'binov-organization-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NzButtonModule,
    NzInputModule,
    PageHeaderComponent,
    LoadingStateComponent,
    EmptyStateComponent,
    IconComponent,
  ],
  templateUrl: './organization-form.component.html',
  styleUrl: './organization-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationFormComponent {
  readonly store = inject(OrganizationStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly id = computed(() => this.params().get('id'));
  readonly editing = computed(() => this.id() !== null);
  readonly organization = computed(() => this.store.find(this.id() ?? ''));
  readonly types = ORGANIZATION_TYPES;
  readonly generalFields = GENERAL_FIELDS;
  readonly contactFields = CONTACT_FIELDS;
  readonly saving = signal(false);
  readonly error = signal('');
  readonly savedId = signal('');
  readonly form = new FormGroup({
    name: text(true),
    acronym: text(false, 30),
    type: new FormControl<OrganizationType | ''>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    country: text(true, 100),
    city: text(false, 100),
    address: text(false, 300),
    email: email(true),
    phone: phone(),
    website: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(250), websiteValidator],
    }),
    contactName: text(true, 120),
    contactRole: text(false, 120),
    contactEmail: email(true),
    contactPhone: phone(),
  });
  private hydratedId = '';
  constructor() {
    this.store.load();
    effect(() => {
      const organization = this.organization();
      if (organization && organization.id !== this.hydratedId) {
        this.form.reset(organization);
        this.hydratedId = organization.id;
      }
    });
  }
  invalid(key: keyof OrganizationInformation): boolean {
    const control = this.form.controls[key];
    return control.touched && control.invalid;
  }
  validationMessage(key: keyof OrganizationInformation): string {
    const control = this.form.controls[key];
    if (control.hasError('required')) return 'Ce champ est obligatoire.';
    if (control.hasError('email')) return 'Saisissez une adresse électronique valide.';
    if (control.hasError('website'))
      return 'Utilisez une adresse http:// ou https:// valide, sans identifiants.';
    if (control.hasError('pattern'))
      return 'Saisissez un numéro de 7 à 20 chiffres ; espaces, + et tirets autorisés.';
    return `La valeur saisie est trop longue (maximum ${control.errors?.['maxlength']?.requiredLength ?? ''} caractères).`;
  }
  submit(): void {
    if (
      this.saving() ||
      this.savedId() ||
      this.store.loading() ||
      (this.editing() && !this.organization())
    )
      return;
    if (this.organization()?.status === 'archived') return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    if (!raw.type) return;
    const information: OrganizationInformation = {
      ...raw,
      type: raw.type,
      name: raw.name.trim(),
      acronym: raw.acronym.trim(),
      country: raw.country.trim(),
      city: raw.city.trim(),
      address: raw.address.trim(),
      email: raw.email.trim(),
      phone: raw.phone.trim(),
      website: raw.website.trim(),
      contactName: raw.contactName.trim(),
      contactRole: raw.contactRole.trim(),
      contactEmail: raw.contactEmail.trim(),
      contactPhone: raw.contactPhone.trim(),
    };
    this.error.set('');
    this.saving.set(true);
    const request = this.editing()
      ? this.store.update(this.id() ?? '', information)
      : this.store.create(information);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (organization) => {
          this.savedId.set(organization.id);
          this.form.markAsPristine();
          const opening =
            !this.editing() || this.route.snapshot.queryParamMap.get('ouverture') === '1';
          void this.router
            .navigate(
              opening
                ? ['/platform-admin/organisations', organization.id, 'ouverture']
                : ['/platform-admin/organisations', organization.id],
              {
                queryParams: { notice: this.editing() ? 'updated' : 'created' },
              },
            )
            .then((success) => {
              if (!success)
                this.error.set(
                  'Informations enregistrées. Utilisez le lien ci-dessous pour ouvrir la fiche.',
                );
            })
            .catch(() =>
              this.error.set(
                'Informations enregistrées. La navigation a échoué ; ouvrez la fiche ci-dessous.',
              ),
            );
        },
        error: () =>
          this.error.set(
            'L’enregistrement a échoué. Vos saisies sont conservées ; vous pouvez réessayer.',
          ),
      });
  }
}
