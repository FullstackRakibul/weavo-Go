/**
 * ══════════════════════════════════════════════════════════════════
 * BOARD VIEW (Kanban)
 *
 * Four status columns fed by TaskBoardService.tasksByStatus().
 * Drag & drop uses the native HTML5 drag events — no extra library.
 * ══════════════════════════════════════════════════════════════════
 */
import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { LucideAngularModule, Plus } from 'lucide-angular';
import { STATUS_LABELS, Task, TaskStatus } from '../../../models/task.model';
import { TaskBoardService } from '../../../services/task-board.service';
import { CoWorkerAgentService } from '../../../services/co-worker-agent.service';
import { TaskCardComponent } from './task-card.component';

@Component({
  selector: 'app-board-view',
  standalone: true,
  imports: [LucideAngularModule, TaskCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full overflow-x-auto overflow-y-hidden">
      <div class="flex h-full min-w-max gap-3 p-3">
        @for (column of board.columns; track column.id) {
          @let items = board.tasksByStatus()[column.id];
          <section
            class="flex h-full w-[17rem] flex-col rounded-xl border transition-colors sm:w-[19rem]"
            [class]="
              dragOverColumn() === column.id
                ? 'border-primary/40 bg-primary/5'
                : 'border-transparent bg-muted/20'
            "
            (dragover)="onDragOver($event, column.id)"
            (dragleave)="onDragLeave(column.id)"
            (drop)="onDrop($event, column.id)"
            [attr.aria-label]="column.label + ' column'"
          >
            <header class="flex shrink-0 items-center justify-between p-3">
              <div class="flex items-center gap-2">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-foreground">
                  {{ column.label }}
                </h3>
                <span
                  class="rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  {{ items.length }}
                </span>
              </div>
              <button
                type="button"
                (click)="addTask.emit(column.id)"
                class="cursor-pointer rounded-md border border-transparent p-1.5 text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-primary"
                [attr.aria-label]="'Add task to ' + column.label"
              >
                <lucide-icon [img]="PlusIcon" [size]="14" aria-hidden="true"></lucide-icon>
              </button>
            </header>

            <div class="flex-1 space-y-2 overflow-y-auto px-2 pb-3">
              @for (task of items; track task.id) {
                <app-task-card
                  [task]="task"
                  (dragStart)="draggedTaskId.set($event)"
                  (select)="selectTask.emit($event)"
                />
              } @empty {
                <p
                  class="rounded-lg border border-dashed border-border/60 px-3 py-6 text-center text-[11px] text-muted-foreground/60"
                >
                  Drop a task here
                </p>
              }
            </div>
          </section>
        }
      </div>
    </div>
  `,
  styles: [':host { display: block; height: 100%; }'],
})
export class BoardViewComponent {
  readonly board = inject(TaskBoardService);
  private readonly agent = inject(CoWorkerAgentService);

  readonly selectTask = output<Task>();
  readonly addTask = output<TaskStatus>();

  readonly PlusIcon = Plus;

  readonly draggedTaskId = signal<string | null>(null);
  readonly dragOverColumn = signal<TaskStatus | null>(null);

  onDragOver(event: DragEvent, status: TaskStatus): void {
    event.preventDefault();
    this.dragOverColumn.set(status);
  }

  onDragLeave(status: TaskStatus): void {
    if (this.dragOverColumn() === status) this.dragOverColumn.set(null);
  }

  onDrop(event: DragEvent, status: TaskStatus): void {
    event.preventDefault();
    this.dragOverColumn.set(null);
    const taskId = this.draggedTaskId();
    if (!taskId) return;

    const task = this.board.taskById(taskId);
    this.draggedTaskId.set(null);
    if (!task || task.status === status) return;

    this.board.moveTask(taskId, status);
    this.agent.notify(`${taskId} moved to ${STATUS_LABELS[status]}.`, 'info');
  }
}
