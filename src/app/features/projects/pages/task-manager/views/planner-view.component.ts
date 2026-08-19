/**
 * ══════════════════════════════════════════════════════════════════
 * PLANNER VIEW
 *
 * Single-day timeline (08:00 → 20:00). Tasks due on the selected day
 * are laid out by start time and duration.
 * ══════════════════════════════════════════════════════════════════
 */
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { LucideAngularModule, ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-angular';
import { toIsoDate } from '../../../models/date.util';
import { Task, TaskStatus } from '../../../models/task.model';
import { TaskBoardService } from '../../../services/task-board.service';

/** Pixel height of one hour row (matches `h-24`) */
const HOUR_HEIGHT = 96;
const FIRST_HOUR = 8;
const LAST_HOUR = 20;

interface PlannerBlock {
  task: Task;
  top: number;
  height: number;
  label: string;
}

@Component({
  selector: 'app-planner-view',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-full flex-col">
      <!-- Day navigation -->
      <header class="flex shrink-0 items-center justify-between border-b border-border px-3 py-2">
        <h3 class="text-xs font-semibold text-foreground">{{ dayLabel() }}</h3>
        <div class="flex items-center gap-1">
          <button
            type="button"
            (click)="shiftDay(-1)"
            class="cursor-pointer rounded-md border border-border p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Previous day"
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
            (click)="shiftDay(1)"
            class="cursor-pointer rounded-md border border-border p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Next day"
          >
            <lucide-icon [img]="ChevronRightIcon" [size]="13" aria-hidden="true"></lucide-icon>
          </button>
        </div>
      </header>

      <div class="flex flex-1 overflow-y-auto">
        <!-- Hour gutter -->
        <div class="w-14 shrink-0 border-r border-border/60 bg-muted/10 sm:w-16">
          @for (hour of hours; track hour) {
            <div
              class="relative h-24 border-b border-border/30 p-1 text-right font-mono text-[10px] text-muted-foreground sm:p-2"
            >
              <span class="relative -top-2">{{ hour }}:00</span>
            </div>
          }
        </div>

        <!-- Day column -->
        <div class="relative flex-1">
          @for (hour of hours; track hour) {
            <div class="group h-24 border-b border-dashed border-border/30">
              <button
                type="button"
                (click)="addTask.emit('todo')"
                class="m-2 cursor-pointer rounded p-1 text-primary opacity-100 transition-opacity hover:bg-primary/10 sm:opacity-0 sm:group-hover:opacity-100"
                [attr.aria-label]="'Add a task at ' + hour + ':00'"
              >
                <lucide-icon [img]="PlusIcon" [size]="12" aria-hidden="true"></lucide-icon>
              </button>
            </div>
          }

          @for (block of blocks(); track block.task.id) {
            <button
              type="button"
              (click)="selectTask.emit(block.task)"
              class="absolute left-2 right-2 flex cursor-pointer flex-col justify-center overflow-hidden rounded-md border-l-4 px-2 py-1 text-left shadow-sm transition-shadow hover:shadow-md sm:left-4 sm:right-4"
              [class]="blockClass(block.task)"
              [style.top.px]="block.top"
              [style.height.px]="block.height"
            >
              <span class="truncate text-xs font-semibold">{{ block.task.title }}</span>
              <span class="flex items-center gap-1 text-[10px] opacity-80">
                <lucide-icon [img]="ClockIcon" [size]="10" aria-hidden="true"></lucide-icon>
                {{ block.label }}
              </span>
            </button>
          }

          @if (blocks().length === 0) {
            <p
              class="pointer-events-none absolute inset-x-0 top-8 text-center text-[11px] text-muted-foreground/60"
            >
              Nothing scheduled for this day.
            </p>
          }
        </div>
      </div>
    </div>
  `,
  styles: [':host { display: block; height: 100%; }'],
})
export class PlannerViewComponent {
  readonly board = inject(TaskBoardService);

  readonly selectTask = output<Task>();
  readonly addTask = output<TaskStatus>();

  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly ClockIcon = Clock;
  readonly PlusIcon = Plus;

  readonly hours: readonly number[] = Array.from(
    { length: LAST_HOUR - FIRST_HOUR + 1 },
    (_, index) => FIRST_HOUR + index
  );

  private readonly dayOffset = signal<number>(0);

  readonly selectedDay = computed<string>(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + this.dayOffset());
    return toIsoDate(date);
  });

  readonly dayLabel = computed<string>(() => {
    const date = new Date(`${this.selectedDay()}T00:00:00`);
    const prefix = this.dayOffset() === 0 ? 'Today, ' : '';
    return (
      prefix +
      date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    );
  });

  readonly blocks = computed<PlannerBlock[]>(() => {
    const day = this.selectedDay();
    return this.board
      .filteredTasks()
      .filter(task => task.dueDate === day && !!task.startTime && !!task.durationMinutes)
      .map(task => {
        const [hour, minute] = (task.startTime ?? '08:00').split(':').map(Number);
        const duration = task.durationMinutes ?? 60;
        const clampedHour = Math.min(Math.max(hour, FIRST_HOUR), LAST_HOUR);
        return {
          task,
          top: (clampedHour - FIRST_HOUR) * HOUR_HEIGHT + (minute / 60) * HOUR_HEIGHT,
          height: Math.max(32, (duration / 60) * HOUR_HEIGHT),
          label: `${task.startTime} · ${duration}m`,
        };
      });
  });

  shiftDay(delta: number): void {
    this.dayOffset.update(current => current + delta);
  }

  today(): void {
    this.dayOffset.set(0);
  }

  blockClass(task: Task): string {
    if (task.status === 'done') {
      return 'border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300';
    }
    if (task.priority === 'urgent') {
      return 'border-rose-500 bg-rose-500/10 text-rose-800 dark:text-rose-300';
    }
    return 'border-blue-500 bg-blue-500/10 text-blue-900 dark:text-blue-200';
  }
}
