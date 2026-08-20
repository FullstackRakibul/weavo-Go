/**
 * ══════════════════════════════════════════════════════════════════
 * CALENDAR VIEW
 *
 * Month grid — every filtered task is placed on its due date.
 * ══════════════════════════════════════════════════════════════════
 */
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { LucideAngularModule, ChevronLeft, ChevronRight } from 'lucide-angular';
import { toIsoDate } from '../../../models/date.util';
import { PRIORITY_DOT } from '../../../models/task-ui.const';
import { Task } from '../../../models/task.model';
import { TaskBoardService } from '../../../services/task-board.service';

interface CalendarCell {
  key: string;
  dayNumber: number;
  inMonth: boolean;
  isToday: boolean;
  tasks: Task[];
}

const WEEKDAYS: readonly string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

@Component({
  selector: 'app-calendar-view',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-full flex-col">
      <!-- Month navigation -->
      <header
        class="flex shrink-0 items-center justify-between border-b border-border px-3 py-2"
      >
        <h3 class="text-xs font-semibold text-foreground">{{ monthLabel() }}</h3>
        <div class="flex items-center gap-1">
          <button
            type="button"
            (click)="shiftMonth(-1)"
            class="cursor-pointer rounded-md border border-border p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Previous month"
          >
            <lucide-icon [img]="ChevronLeftIcon" [size]="13" aria-hidden="true"></lucide-icon>
          </button>
          <button
            type="button"
            (click)="today()"
            class="cursor-pointer rounded-md border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Today
          </button>
          <button
            type="button"
            (click)="shiftMonth(1)"
            class="cursor-pointer rounded-md border border-border p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Next month"
          >
            <lucide-icon [img]="ChevronRightIcon" [size]="13" aria-hidden="true"></lucide-icon>
          </button>
        </div>
      </header>

      <!-- Weekday header -->
      <div
        class="grid shrink-0 grid-cols-7 border-b border-border bg-muted/20 py-2 text-center text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
      >
        @for (day of weekdays; track day) {
          <span>{{ day }}</span>
        }
      </div>

      <!-- Month grid -->
      <div class="grid flex-1 grid-cols-7 divide-x divide-y divide-border/40 overflow-auto">
        @for (cell of cells(); track cell.key) {
          <div
            class="flex min-h-[5rem] flex-col gap-1 p-1.5 transition-colors hover:bg-muted/20"
            [class]="cell.inMonth ? 'bg-background' : 'bg-muted/10'"
          >
            <span
              class="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-medium"
              [class]="
                cell.isToday
                  ? 'bg-primary text-primary-foreground'
                  : cell.inMonth
                    ? 'text-muted-foreground'
                    : 'text-muted-foreground/40'
              "
            >
              {{ cell.dayNumber }}
            </span>

            <div class="flex flex-1 flex-col gap-1 overflow-y-auto">
              @for (task of cell.tasks; track task.id) {
                <button
                  type="button"
                  (click)="selectTask.emit(task)"
                  class="flex cursor-pointer items-center gap-1.5 truncate rounded-sm border px-1.5 py-1 text-left text-[9px] shadow-sm transition-colors"
                  [class]="
                    task.status === 'done'
                      ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-border bg-card text-foreground hover:border-primary/40'
                  "
                  [title]="task.id + ': ' + task.title"
                >
                  <span class="h-1.5 w-1.5 shrink-0 rounded-full" [class]="dot(task)"></span>
                  <span class="truncate font-medium">{{ task.title }}</span>
                </button>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [':host { display: block; height: 100%; }'],
})
export class CalendarViewComponent {
  readonly board = inject(TaskBoardService);

  readonly selectTask = output<Task>();

  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly weekdays = WEEKDAYS;

  /** First day of the month currently displayed */
  private readonly anchor = signal<Date>(startOfMonth(new Date()));

  readonly monthLabel = computed(() =>
    this.anchor().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  );

  readonly cells = computed<CalendarCell[]>(() => {
    const anchor = this.anchor();
    const todayKey = this.board.todayIso();
    const tasks = this.board.filteredTasks();

    const gridStart = new Date(anchor);
    gridStart.setDate(1 - anchor.getDay());

    const cells: CalendarCell[] = [];
    for (let index = 0; index < 42; index += 1) {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      const key = toIsoDate(date);
      cells.push({
        key,
        dayNumber: date.getDate(),
        inMonth: date.getMonth() === anchor.getMonth(),
        isToday: key === todayKey,
        tasks: tasks.filter(task => task.dueDate === key),
      });
    }
    return cells;
  });

  shiftMonth(delta: number): void {
    this.anchor.update(current => {
      const next = new Date(current);
      next.setMonth(next.getMonth() + delta);
      return startOfMonth(next);
    });
  }

  today(): void {
    this.anchor.set(startOfMonth(new Date()));
  }

  dot(task: Task): string {
    return PRIORITY_DOT[task.priority];
  }
}

function startOfMonth(date: Date): Date {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  first.setHours(0, 0, 0, 0);
  return first;
}

