import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ApiError } from '../../../../../core/models/api-response';
import { DisplayDatePipe } from '../../../../../shared/pipes/display-date.pipe';
import type { PortfolioRecord } from '../../project.model';
import { ProjectStore } from '../../project.store';
import type { ApiTeamMember } from '../project-details.model';
import { ProjectDetailsService } from '../project-details.service';

/** Onglet « Équipe et partenaires » : membres affectés au projet par le backend. */
@Component({
  selector: 'binov-project-team-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzButtonModule, NzInputModule, DisplayDatePipe],
  templateUrl: './project-team-tab.component.html',
  styleUrl: '../project-tab.scss',
})
export class ProjectTeamTabComponent {
  readonly project = input.required<PortfolioRecord>();

  readonly store = inject(ProjectStore);
  private readonly details = inject(ProjectDetailsService);

  readonly members = signal<readonly ApiTeamMember[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly canManage = computed(() => this.store.admin.can('module.M01.update'));

  readonly activeMembers = computed(() => this.members().filter((member) => member.active));

  /** Personnes proposées : celles que le rôle de l'utilisateur permet de lister. */
  readonly candidates = computed(() => {
    const assigned = new Set(this.activeMembers().map((member) => member.userId));
    return this.store.admin
      .projectPeople()
      .filter((person) => person.status === 'active' && !assigned.has(person.id));
  });

  readonly form = new FormGroup({
    userId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    roleLabel: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(100)] }),
    startDate: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const projectId = this.project().id;
      untracked(() => this.load(projectId));
    });
  }

  load(projectId = this.project().id): void {
    this.loading.set(true);
    this.error.set('');

    this.details.getTeam(projectId).subscribe({
      next: (members) => {
        this.members.set(members);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  assign(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    this.details.assignTeamMember(this.project().id, this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset();
        this.success.set('Le membre a été ajouté à l’équipe.');
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  remove(member: ApiTeamMember): void {
    if (!globalThis.confirm(`Retirer ${fullName(member)} de l’équipe ?`)) return;

    this.error.set('');
    this.details.removeTeamMember(this.project().id, member.id).subscribe({
      next: () => {
        this.success.set('Le membre a été retiré de l’équipe ; son affectation reste historisée.');
        this.load();
      },
      error: (error: unknown) => this.error.set(ApiError.from(error).message),
    });
  }

  name(member: ApiTeamMember): string {
    return fullName(member);
  }

  initial(member: ApiTeamMember): string {
    return (member.firstName || member.userEmail).slice(0, 1).toUpperCase();
  }
}

function fullName(member: ApiTeamMember): string {
  return `${member.firstName} ${member.lastName}`.trim() || member.userEmail;
}
