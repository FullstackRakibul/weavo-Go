/**
 * ══════════════════════════════════════════════════════════════════
 * TASK CARD
 *
 * Board card. Agent-highlighted tasks get a primary ring so the
 * result of a command like "What is urgent?" is visible instantly.
 * ══════════════════════════════════════════════════════════════════
 */
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { LucideAngularModule, Clock, Paperclip, Sparkles, User } from 'lucide-angular';
import { PRIORITY_CLASS, formatDueDate } from '../../../models/task-ui.const';
import { Task } from '../../../models/task.model';
import { TaskBoardService } from '../../../services/task-board.service';

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let item = task();
    @let member = board.memberById(item.assigneeId);
    @let project = board.projectById(item.projectId);

    <article
      draggable="true"
      (dragstart)="dragStart.emit(item.id)"
      (click)="select.emit(item)"
      class="group cursor-pointer rounded-lg border bg-card p-3 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
      [class]="
        highlighted()
          ? 'border-primary ring-2 ring-primary/30'
          : 'border-border'
      "
      [attr.aria-label]="item.id + ': ' + item.title"
    >
      <header class="mb-2 flex items-start justify-between gap-2">
        <span class="rounded bg-muted/60 px-1 py-px font-mono text-[9px] text-muted-foreground">
          {{ item.id }}
        </span>
        @if (highlighted()) {
          <lucide-icon
            [img]="SparklesIcon"
            [size]="12"
            class="text-primary"
            aria-label="Highlighted by the co-worker agent"
          ></lucide-icon>
        }
      </header>

      <h4 class="mb-2 line-clamp-2 text-sm font-medium leading-snug text-foreground">
        {{ item.title }}
      </h4>

      <div class="mb-3 flex flex-wrap items-center gap-1.5">
        <span
          class="rounded-sm border px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider"
          [class]="priorityClass()"
        >
          {{ item.priority }}
        </span>
        @if (project) {
          <span
            class="rounded-sm border border-border bg-muted/20 px-1.5 py-0.5 text-[10px] text-muted-foreground"
          >
            {{ project.name }}
          </span>
        }
      </div>

      <footer
        class="flex items-center justify-between border-t border-dashed border-border/60 pt-2"
      >
        <div class="flex min-w-0 items-center gap-2">
          @if (member) {
            <span
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[8px] font-semibold"
              [class]="member.accent"
              [title]="member.name"
            >
              {{ member.initials }}
            </span>
          } @else {
            <span
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground/60"
              title="Unassigned"
            >
              <lucide-icon [img]="UserIcon" [size]="10" aria-hidden="true"></lucide-icon>
            </span>
          }
          <span
            class="flex items-center gap-1 text-[10px]"
            [class]="overdue() ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-muted-foreground'"
          >
            <lucide-icon [img]="ClockIcon" [size]="11" aria-hidden="true"></lucide-icon>
            {{ due() }}
          </span>
        </div>

        @if (item.attachments > 0) {
          <span class="flex items-center gap-0.5 text-[10px] text-muted-foreground/70">
            <lucide-icon [img]="PaperclipIcon" [size]="11" aria-hidden="true"></lucide-icon>
            {{ item.attachments }}
          </span>
        }
      </footer>
    </article>
  `,
  styles: [':host { display: block; }'],
})
export class TaskCardComponent {
  readonly board = inject(TaskBoardService);

  readonly task = input.required<Task>();

  readonly select = output<Task>();
  readonly dragStart = output<string>();

  readonly ClockIcon = Clock;
  readonly PaperclipIcon = Paperclip;
  readonly UserIcon = User;
  readonly SparklesIcon = Sparkles;

  readonly priorityClass = computed(() => PRIORITY_CLASS[this.task().priority]);
  readonly due = computed(() => formatDueDate(this.task().dueDate));
  readonly overdue = computed(() => this.board.isOverdue(this.task()));
  readonly highlighted = computed(() => this.board.highlightedTaskIds().includes(this.task().id));
}
