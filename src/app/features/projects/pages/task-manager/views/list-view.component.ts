/**
 * ══════════════════════════════════════════════════════════════════
 * LIST VIEW
 *
 * Dense table of the filtered tasks — status, priority, project,
 * assignee and due date. Agent-highlighted rows are tinted.
 * ══════════════════════════════════════════════════════════════════
 */
import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { LucideAngularModule, Trash2 } from 'lucide-angular';
import {
  PRIORITY_CLASS,
  STATUS_CLASS,
  STATUS_ICON,
  formatDueDate,
} from '../../../models/task-ui.const';
import { STATUS_LABELS, Task, TaskPriority, TaskStatus } from '../../../models/task.model';
import { LucideIconType } from '../../../../../core/models/module.model';
import { TaskBoardService } from '../../../services/task-board.service';

@Component({
  selector: 'app-list-view',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full overflow-auto p-3">
      <table class="w-full min-w-[46rem] border-collapse text-left">
        <thead
          class="sticky top-0 z-10 border-b border-border bg-muted/40 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
        >
          <tr>
            <th scope="col" class="px-4 py-3">Task</th>
            <th scope="col" class="w-32 px-4 py-3">Status</th>
            <th scope="col" class="hidden w-28 px-4 py-3 sm:table-cell">Priority</th>
            <th scope="col" class="hidden w-36 px-4 py-3 md:table-cell">Project</th>
            <th scope="col" class="hidden w-40 px-4 py-3 lg:table-cell">Assignee</th>
            <th scope="col" class="hidden w-28 px-4 py-3 sm:table-cell">Due Date</th>
            <th scope="col" class="w-12 px-4 py-3"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border/60">
          @for (task of board.filteredTasks(); track task.id) {
            @let member = board.memberById(task.assigneeId);
            @let project = board.projectById(task.projectId);
            <tr
              class="group cursor-pointer transition-colors hover:bg-muted/30"
              [class]="board.highlightedTaskIds().includes(task.id) ? 'bg-primary/5' : ''"
              (click)="selectTask.emit(task)"
            >
              <td class="px-4 py-3">
                <div class="flex flex-col">
                  <span class="text-sm font-medium text-foreground">{{ task.title }}</span>
                  <span class="mt-0.5 font-mono text-[10px] text-muted-foreground">
                    {{ task.id }}
                  </span>
                </div>
              </td>
              <td class="px-4 py-3">
                <span class="flex items-center gap-1.5" [class]="statusClass(task.status)">
                  <lucide-icon
                    [img]="statusIcon(task.status)"
                    [size]="13"
                    aria-hidden="true"
                  ></lucide-icon>
                  <span class="text-[11px] font-medium">{{ statusLabel(task.status) }}</span>
                </span>
              </td>
              <td class="hidden px-4 py-3 sm:table-cell">
                <span
                  class="rounded-sm border px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider"
                  [class]="priorityClass(task.priority)"
                >
                  {{ task.priority }}
                </span>
              </td>
              <td class="hidden px-4 py-3 md:table-cell">
                @if (project) {
                  <span
                    class="rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                  >
                    {{ project.name }}
                  </span>
                }
              </td>
              <td class="hidden px-4 py-3 lg:table-cell">
                @if (member) {
                  <span class="flex items-center gap-2">
                    <span
                      class="flex h-5 w-5 items-center justify-center rounded-full border text-[8px] font-semibold"
                      [class]="member.accent"
                    >
                      {{ member.initials }}
                    </span>
                    <span class="text-xs text-muted-foreground">{{ member.name }}</span>
                  </span>
                } @else {
                  <span class="text-[11px] text-muted-foreground/50">Unassigned</span>
                }
              </td>
              <td class="hidden px-4 py-3 sm:table-cell">
                <span
                  class="font-mono text-[11px]"
                  [class]="
                    board.isOverdue(task)
                      ? 'font-medium text-rose-600 dark:text-rose-400'
                      : 'text-muted-foreground'
                  "
                >
                  {{ due(task.dueDate) }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  type="button"
                  (click)="onDelete($event, task.id)"
                  class="cursor-pointer rounded p-1.5 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
                  [attr.aria-label]="'Delete ' + task.id"
                >
                  <lucide-icon [img]="Trash2Icon" [size]="14" aria-hidden="true"></lucide-icon>
                </button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="7" class="px-4 py-12 text-center text-xs text-muted-foreground">
                No tasks match the current filters.
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [':host { display: block; height: 100%; }'],
})
export class ListViewComponent {
  readonly board = inject(TaskBoardService);

  readonly selectTask = output<Task>();
  readonly deleteTask = output<string>();

  readonly Trash2Icon = Trash2;

  statusClass(status: TaskStatus): string {
    return STATUS_CLASS[status];
  }

  statusIcon(status: TaskStatus): LucideIconType {
    return STATUS_ICON[status];
  }

  statusLabel(status: TaskStatus): string {
    return STATUS_LABELS[status];
  }

  priorityClass(priority: TaskPriority): string {
    return PRIORITY_CLASS[priority];
  }

  due(iso: string): string {
    return formatDueDate(iso);
  }

  onDelete(event: Event, taskId: string): void {
    event.stopPropagation();
    this.deleteTask.emit(taskId);
  }
}
