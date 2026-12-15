import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { of, switchMap, type Observable } from 'rxjs';
import { ApiError } from '../../../../core/models/api-response';
import {
  formatAnswer,
  isFileAnswer,
  isGpsAnswer,
  isVisible,
  sectionsOf,
  type AnswerValue,
  type Answers,
  type Question,
} from '../collection-api.model';
import { CollectionApiService } from '../collection-api.service';

/**
 * Affiche un formulaire de collecte : en saisie (réponses modifiables), en lecture
 * (réponses enregistrées) ou en aperçu pour le concepteur. Les questions conditionnelles
 * n'apparaissent que lorsque leur condition est remplie, comme sur le terrain.
 */
@Component({
  selector: 'binov-form-renderer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  templateUrl: './form-renderer.component.html',
  styleUrl: './form-renderer.scss',
})
export class FormRendererComponent {
  readonly questions = input.required<readonly Question[]>();
  readonly readonly = input(false);
  /** Questions obligatoires à signaler (après une tentative de soumission). */
  readonly highlight = input<readonly string[]>([]);
  /** Collecte à laquelle rattacher les photos et fichiers, si elle existe déjà. */
  readonly submissionId = input<string | null>(null);
  /**
   * Crée la collecte au besoin avant le premier fichier : une pièce jointe sans collecte
   * ne serait lisible que par son auteur, pas par le superviseur.
   */
  readonly prepare = input<(() => Observable<string>) | null>(null);

  readonly answers = model<Answers>({});

  private readonly api = inject(CollectionApiService);

  readonly uploading = signal<string | null>(null);
  readonly locating = signal<string | null>(null);
  readonly error = signal('');

  readonly sections = computed(() => {
    const answers = this.answers();
    return sectionsOf(this.questions().filter((question) => isVisible(question, answers)));
  });

  readonly formatAnswer = formatAnswer;
  readonly isFileAnswer = isFileAnswer;
  readonly isGpsAnswer = isGpsAnswer;

  value(question: Question): AnswerValue | null {
    return this.answers()[question.questionId] ?? null;
  }

  text(question: Question): string {
    const value = this.value(question);
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  isChecked(question: Question, option: string): boolean {
    const value = this.value(question);
    return Array.isArray(value) ? value.includes(option) : value === option;
  }

  gps(question: Question, axis: 'latitude' | 'longitude'): string {
    const value = this.value(question);
    return isGpsAnswer(value) ? String(value[axis]) : '';
  }

  // Saisie ----------------------------------------------------------------------------------

  setText(question: Question, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    if (question.type === 'NUMBER') {
      this.set(question, raw === '' ? null : Number(raw));
      return;
    }
    this.set(question, raw);
  }

  setBoolean(question: Question, value: boolean): void {
    this.set(question, this.value(question) === value ? null : value);
  }

  pick(question: Question, option: string): void {
    if (question.type === 'CHOICE') {
      this.set(question, this.value(question) === option ? null : option);
      return;
    }
    const current = this.value(question);
    const list = Array.isArray(current) ? current : [];
    const next = list.includes(option) ? list.filter((item) => item !== option) : [...list, option];
    this.set(question, next);
  }

  setGps(question: Question, axis: 'latitude' | 'longitude', event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const current = this.value(question);
    const base = isGpsAnswer(current) ? current : { latitude: 0, longitude: 0 };
    this.set(question, raw === '' ? null : { ...base, [axis]: Number(raw) });
  }

  locate(question: Question): void {
    if (!navigator.geolocation) {
      this.error.set('Ce navigateur ne donne pas accès à la position.');
      return;
    }
    this.locating.set(question.questionId);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.locating.set(null);
        this.set(question, {
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
      },
      () => {
        this.locating.set(null);
        this.error.set('Position indisponible : autorisez la localisation ou saisissez-la.');
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  upload(question: Question, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.uploading.set(question.questionId);
    this.error.set('');
    const prepare = this.prepare();
    const id = this.submissionId();
    const submissionId$ = id || !prepare ? of(id) : prepare();

    submissionId$
      .pipe(switchMap((submissionId) => this.api.uploadAttachment(file, submissionId)))
      .subscribe({
        next: (answer) => {
          this.uploading.set(null);
          this.set(question, answer);
        },
        error: (error: unknown) => {
          this.uploading.set(null);
          this.error.set(`« ${file.name} » : ${ApiError.from(error).message}`);
        },
      });
  }

  /** Les pièces jointes sont protégées : on les télécharge avec la session en cours. */
  open(question: Question): void {
    const value = this.value(question);
    if (!isFileAnswer(value)) return;

    const tab = window.open('', '_blank');
    this.api.downloadAttachment(value.attachmentId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        if (tab) tab.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: (error: unknown) => {
        tab?.close();
        this.error.set(ApiError.from(error).message);
      },
    });
  }

  clear(question: Question): void {
    this.set(question, null);
  }

  private set(question: Question, value: AnswerValue | null): void {
    this.answers.update((answers) => ({ ...answers, [question.questionId]: value }));
  }
}
