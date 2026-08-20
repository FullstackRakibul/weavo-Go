/**
 * ══════════════════════════════════════════════════════════════════
 * WORKSPACE SIDEBAR
 *
 * Left rail of the Task Manager: workspace sections, the project
 * list (doubles as the board's project filter), the Co-Worker Agent
 * panel and a compact workload sparkline.
 * ══════════════════════════════════════════════════════════════════
 */
import { ChangeDetectionStrategy, Component, computed, inject, model, output } from '@angular/core';
import {
  LucideAngularModule,
  BarChart3,
  CheckSquare,
  Folder,
  Plus,
  Users,
} from 'lucide-angular';
import { LucideIconType } from '../../../core/models/module.model';
import { toIsoDate } from '../models/date.util';
import { WorkspaceSection } from '../models/task.model';
import { TaskBoardService } from '../services/task-board.service';
import { AgentSidebarComponent } from './agent/agent-sidebar.component';

interface SectionLink {
  id: WorkspaceSection;
  label: string;
  icon: LucideIconType;
}

interface DayLoad {
  key: string;
  label: string;
  count: number;
  height: number;
}

@Component({
  selector: 'app-workspace-sidebar',
  standalone: true,
  imports: [LucideAngularModule, AgentSidebarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-full flex-col gap-1 overflow-y-auto p-3">
      <!-- Workspace -->
      <h3 class="mb-2 px-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        Workspace
      </h3>
      @for (link of sections; track link.id) {
        @let isActive = activeSection() === link.id;
        <button
          type="button"
          (click)="activeSection.set(link.id)"
          class="mb-0.5 flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-xs font-medium transition-colors"
          [class]="
            isActive
              ? 'bg-muted text-foreground'
              : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
          "
          [attr.aria-current]="isActive ? 'page' : null"
        >
          <span class="flex items-center gap-2.5">
            <lucide-icon [img]="link.icon" [size]="14" aria-hidden="true"></lucide-icon>
            <span>{{ link.label }}</span>
          </span>
          @if (link.id === 'my-tasks') {
            <span class="rounded bg-muted-foreground/10 px-1.5 py-0.5 text-[10px] text-muted-foreground">
              {{ board.openTaskCount() }}
            </span>
          }
        </button>
      }

      <!-- Co-Worker Agent (sits directly under the workspace sections) -->
      <app-agent-sidebar (openChat)="openChat.emit()" />

      <!-- Projects -->
      <h3
        class="mb-2 mt-5 px-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground"
      >
        Projects
      </h3>
      <div class="space-y-0.5">
        @for (project of board.projects(); track project.id) {
          @let isSelected = board.projectFilter() === project.id;
          <button
            type="button"
            (click)="toggleProjectFilter(project.id)"
            class="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-1.5 text-left text-xs transition-colors"
            [class]="
              isSelected
                ? 'bg-muted text-foreground'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
            "
            [attr.aria-pressed]="isSelected"
          >
            <span class="h-2 w-2 shrink-0 rounded-full" [class]="project.color"></span>
            <span class="min-w-0 flex-1 truncate">{{ project.name }}</span>
            <span class="shrink-0 text-[10px] text-muted-foreground/70">
              {{ board.tasksOfProject(project.id).length }}
            </span>
          </button>
        }
        <button
          type="button"
          (click)="addProject.emit()"
          class="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-left text-xs text-muted-foreground/70 transition-colors hover:text-foreground"
        >
          <lucide-icon [img]="PlusIcon" [size]="12" aria-hidden="true"></lucide-icon>
          <span>Add Project</span>
        </button>
      </div>

      <!-- Upcoming workload -->
      <div class="mt-auto rounded-lg border border-border bg-card p-3 shadow-sm">
        <p class="mb-2 text-xs font-medium text-foreground">Next 7 Days</p>
        <div class="mb-2 flex h-12 items-end gap-1" aria-hidden="true">
          @for (day of upcomingLoad(); track day.key) {
            <div class="relative flex-1 rounded-t-sm bg-primary/15" [title]="day.label">
              <div
                class="absolute bottom-0 left-0 right-0 rounded-t-sm bg-primary transition-all duration-500"
                [style.height.%]="day.height"
              ></div>
            </div>
          }
        </div>
        <div class="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>{{ board.openTaskCount() }} open</span>
          <span
            [class]="
              board.overdueTasks().length > 0
                ? 'font-medium text-rose-600 dark:text-rose-400'
                : 'font-medium text-emerald-600 dark:text-emerald-400'
            "
          >
            {{ board.overdueTasks().length }} overdue
          </span>
        </div>
      </div>
    </div>
  `,
  styles: [':host { display: block; height: 100%; }'],
})
export class WorkspaceSidebarComponent {
  readonly board = inject(TaskBoardService);

  readonly activeSection = model<WorkspaceSection>('my-tasks');
  readonly openChat = output<void>();
  readonly addProject = output<void>();

  readonly PlusIcon = Plus;

  readonly sections: readonly SectionLink[] = [
    { id: 'my-tasks', label: 'My Tasks', icon: CheckSquare },
    { id: 'projects', label: 'Projects', icon: Folder },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  /** Tasks due on each of the next seven days, normalised to bar heights */
  readonly upcomingLoad = computed<DayLoad[]>(() => {
    const tasks = this.board.tasks();
    const days: DayLoad[] = [];

    for (let offset = 0; offset < 7; offset += 1) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + offset);
      const key = toIsoDate(date);
      const count = tasks.filter(task => task.dueDate === key && task.status !== 'done').length;
      days.push({
        key,
        label: `${date.toLocaleDateString('en-GB', { weekday: 'short' })}: ${count} due`,
        count,
        height: 0,
      });
    }

    const peak = Math.max(1, ...days.map(day => day.count));
    return days.map(day => ({ ...day, height: Math.round((day.count / peak) * 100) }));
  });

  toggleProjectFilter(projectId: string): void {
    this.board.setProjectFilter(this.board.projectFilter() === projectId ? null : projectId);
  }
}
