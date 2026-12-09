import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { StructureNode } from '../projects/project-structure';
import type { ExecutionActivity } from './execution.model';
const DAY = 86_400_000;
const day = (value: string): number => Date.parse(`${value}T00:00:00Z`) / DAY;
interface GanttRow {
  readonly activity: ExecutionActivity;
  readonly planned: { left: number; width: number };
  readonly initial: { left: number; width: number } | null;
  readonly actual: { left: number; width: number } | null;
  readonly late: boolean;
  readonly marks: readonly { left: number; title: string; done: boolean }[];
}
@Component({
  selector: 'binov-execution-gantt',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div
    class="gantt-scroll"
    role="region"
    aria-label="Diagramme de Gantt des activités"
    tabindex="0"
  >
    <div class="gantt">
      <div class="gantt-head">
        <span class="label">Activité</span>
        <div class="axis">
          @for (month of months(); track month.label) {
            <span [style.left.%]="month.left">{{ month.label }}</span>
          }
        </div>
      </div>
      @for (row of rows(); track row.activity.id) {
        <button type="button" class="gantt-row" (click)="selectActivity.emit(row.activity)">
          <span class="label"
            ><small
              >{{ row.activity.code }}
              @if (codeOf(row.activity)) {
                · {{ codeOf(row.activity) }}
              }</small
            ><strong>{{ row.activity.name }}</strong></span
          >
          <span class="track">
            @if (row.initial) {
              <i
                class="bar initial"
                [style.left.%]="row.initial.left"
                [style.width.%]="row.initial.width"
                title="Planning initial"
              ></i>
            }
            <i
              class="bar planned"
              [class.late]="row.late"
              [style.left.%]="row.planned.left"
              [style.width.%]="row.planned.width"
              [attr.title]="'Période prévue · ' + row.activity.progress + ' % déclaré'"
              ><b [style.width.%]="row.activity.progress"></b
            ></i>
            @if (row.actual) {
              <i
                class="bar actual"
                [style.left.%]="row.actual.left"
                [style.width.%]="row.actual.width"
                title="Période réelle"
              ></i>
            }
            @for (mark of row.marks; track $index) {
              <i
                class="mark"
                [class.done]="mark.done"
                [style.left.%]="mark.left"
                [attr.title]="mark.title"
              ></i>
            }
            @if (today() !== null) {
              <i class="today" [style.left.%]="today()"></i>
            }
          </span>
        </button>
      }
      <ul class="legend" aria-label="Légende">
        <li><i class="swatch planned"></i>Période prévue (remplissage : avancement déclaré)</li>
        <li><i class="swatch initial"></i>Planning initial</li>
        <li><i class="swatch actual"></i>Période réelle</li>
        <li><i class="swatch mark"></i>Jalon / livrable</li>
        <li><i class="swatch today"></i>Aujourd’hui</li>
      </ul>
    </div>
  </div>`,
  styleUrl: './execution-gantt.scss',
})
export class ExecutionGanttComponent {
  readonly activities = input.required<readonly ExecutionActivity[]>();
  readonly structure = input<readonly StructureNode[]>([]);
  readonly selectActivity = output<ExecutionActivity>();
  codeOf(activity: ExecutionActivity): string {
    return this.structure().find((node) => node.id === activity.structureId)?.code ?? '';
  }
  private readonly span = computed(() => {
    const items = this.activities();
    if (!items.length) return null;
    const starts = items.flatMap((item) =>
      [item.startDate, item.initialStart, item.actualStart].filter(Boolean).map(day),
    );
    const ends = items.flatMap((item) =>
      [item.endDate, item.initialEnd, item.actualEnd].filter(Boolean).map(day),
    );
    const first = new Date(Math.min(...starts) * DAY);
    const start = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1) / DAY;
    const last = new Date(Math.max(...ends) * DAY);
    const end = Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 1) / DAY;
    return { start, length: Math.max(1, end - start) };
  });
  private place(from: string, to: string): { left: number; width: number } {
    const span = this.span();
    if (!span) return { left: 0, width: 0 };
    const left = ((day(from) - span.start) / span.length) * 100;
    return { left, width: Math.max(0.6, ((day(to) + 1 - day(from)) / span.length) * 100) };
  }
  readonly rows = computed<readonly GanttRow[]>(() =>
    [...this.activities()]
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.code.localeCompare(b.code))
      .map((activity) => {
        const today = new Date().toISOString().slice(0, 10);
        const moved =
          activity.initialStart !== activity.startDate || activity.initialEnd !== activity.endDate;
        return {
          activity,
          planned: this.place(activity.startDate, activity.endDate),
          initial: moved ? this.place(activity.initialStart, activity.initialEnd) : null,
          actual: activity.actualStart
            ? this.place(
                activity.actualStart,
                activity.actualEnd || (today > activity.actualStart ? today : activity.actualStart),
              )
            : null,
          late: activity.status !== 'completed' && activity.endDate < today,
          marks: activity.milestones.map((item) => ({
            left: this.place(item.dueDate, item.dueDate).left,
            title: `${item.title} · ${item.dueDate}`,
            done: !!item.doneDate,
          })),
        };
      }),
  );
  readonly months = computed(() => {
    const span = this.span();
    if (!span) return [];
    const out: { label: string; left: number }[] = [];
    const cursor = new Date(span.start * DAY);
    const formatter = new Intl.DateTimeFormat('fr', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
    const total = span.length > 900 ? 3 : span.length > 400 ? 2 : 1;
    for (let index = 0; cursor.getTime() / DAY < span.start + span.length; index++) {
      if (index % total === 0)
        out.push({
          label: formatter.format(cursor),
          left: ((cursor.getTime() / DAY - span.start) / span.length) * 100,
        });
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return out;
  });
  readonly today = computed(() => {
    const span = this.span();
    if (!span) return null;
    const value = ((day(new Date().toISOString().slice(0, 10)) - span.start) / span.length) * 100;
    return value >= 0 && value <= 100 ? value : null;
  });
}
