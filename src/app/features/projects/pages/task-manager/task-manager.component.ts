/**
 * ══════════════════════════════════════════════════════════════════
 * TASK MANAGER PAGE
 *
 * Projects → Task Manager workspace.
 *
 *   ┌───────────────┬──────────────────────────────────────────┐
 *   │ Workspace     │ Toolbar (views · search · filters)       │
 *   │ sidebar       ├──────────────────────────────────────────┤
 *   │ + Co-Worker   │ Board / List / Calendar / Planner        │
 *   │   Agent panel │                                          │
 *   └───────────────┴──────────────────────────────────────────┘
 *        + floating agent chat & toasts (portalled to <body>)
 *
 * The Co-Worker Agent reads the same TaskBoardService signals the
 * views render, so anything it applies shows up immediately.
 * ══════════════════════════════════════════════════════════════════
 */
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  CalendarDays,
  Calendar,
  Layers,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { LucideIconType } from '../../../../core/models/module.model';
import { WorkspaceSidebarComponent } from '../../components/workspace-sidebar.component';
import { PRIORITY_CLASS, STATUS_CLASS, STATUS_ICON } from '../../models/task-ui.const';
import {
  STATUS_COLUMNS,
  STATUS_LABELS,
  Task,
  TaskPriority,
  TaskStatus,
  TaskViewMode,
  WorkspaceSection,
} from '../../models/task.model';
import { CoWorkerAgentService } from '../../services/co-worker-agent.service';
import { TaskBoardService } from '../../services/task-board.service';
import { BoardViewComponent } from './views/board-view.component';
import { CalendarViewComponent } from './views/calendar-view.component';
import { ListViewComponent } from './views/list-view.component';
import { PlannerViewComponent } from './views/planner-view.component';
import { TaskDetailModalComponent } from './task-detail-modal.component';


interface ViewOption {
  id: TaskViewMode;
  label: string;
  icon: LucideIconType;
}

const PRIORITIES: readonly TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

@Component({
  selector: 'app-task-manager',
  standalone: true,
  imports: [
    FormsModule,
    LucideAngularModule,
    WorkspaceSidebarComponent,
    BoardViewComponent,
    ListViewComponent,
    CalendarViewComponent,
    PlannerViewComponent,
    TaskDetailModalComponent,
  ],
  templateUrl: './task-manager.component.html',
  styleUrl: './task-manager.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskManagerComponent implements OnInit, OnDestroy {
  readonly board = inject(TaskBoardService);
  readonly agent = inject(CoWorkerAgentService);
  private readonly pageHeader = inject(PageHeaderService);

  // ── View state ─────────────────────────────────────────────────
  readonly viewMode = signal<TaskViewMode>('board');
  readonly activeSection = signal<WorkspaceSection>('my-tasks');
  readonly sidebarOpen = signal<boolean>(false);
  readonly chatOpen = signal<boolean>(false);
  readonly selectedTaskId = signal<string | null>(null);
  readonly detailModalOpen = signal<boolean>(false);

  searchTerm = '';

  // ── Icons ──────────────────────────────────────────────────────
  readonly SearchIcon = Search;
  readonly SparklesIcon = Sparkles;
  readonly XIcon = X;
  readonly PlusIcon = Plus;
  readonly LayersIcon = Layers;

  readonly views: readonly ViewOption[] = [
    { id: 'board', label: 'Board', icon: LayoutGrid },
    { id: 'list', label: 'List', icon: List },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'planner', label: 'Planner', icon: CalendarDays },
  ];

  readonly statuses = STATUS_COLUMNS;
  readonly priorities = PRIORITIES;

  // ── Derived ────────────────────────────────────────────────────
  readonly selectedTask = computed<Task | null>(() => {
    const id = this.selectedTaskId();
    if (!id) return null;
    return this.board.taskById(id) ?? null;
  });

  readonly activeProjectName = computed<string | null>(() => {
    const projectId = this.board.projectFilter();
    return projectId ? (this.board.projectById(projectId)?.name ?? null) : null;
  });

  /** Team workload rows for the "Team" section */
  readonly teamLoad = computed(() =>
    this.board.members().map(member => {
      const open = this.board.workloadByMember()[member.id] ?? 0;
      return {
        member,
        open,
        percent: Math.min(100, Math.round((open / member.capacity) * 100)),
      };
    })
  );

  /** Per-project health rows for the "Reports" section */
  readonly projectReport = computed(() =>
    this.board.projects().map(project => ({
      project,
      health: this.agent.health()[project.id],
    }))
  );

  // ══════════════════════════════════════════════════════════════
  //  LIFECYCLE
  // ══════════════════════════════════════════════════════════════

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Task Manager',
      description: 'Manage your tasks and priorities',
      badge: { label: 'Agent Ready', variant: 'info' },
      buttons: [
        {
          label: 'New Task',
          icon: Plus,
          variant: 'primary',
          action: () => this.createTask('todo'),
        },
      ],
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
    this.board.clearHighlights();
    this.agent.reset();
  }

  // ══════════════════════════════════════════════════════════════
  //  TOOLBAR
  // ══════════════════════════════════════════════════════════════

  setView(view: TaskViewMode): void {
    this.viewMode.set(view);
  }

  onSearch(value: string): void {
    this.searchTerm = value;
    this.board.setSearch(value);
  }

  clearSearch(): void {
    this.onSearch('');
  }

  clearProjectFilter(): void {
    this.board.setProjectFilter(null);
  }

  clearAllFilters(): void {
    this.searchTerm = '';
    this.board.clearFilters();
  }

  // ══════════════════════════════════════════════════════════════
  //  TASKS
  // ══════════════════════════════════════════════════════════════

  createTask(status: TaskStatus): void {
    const projectId = this.board.projectFilter() ?? this.board.projects()[0]?.id;
    if (!projectId) return;

    const draft = this.board.createDraftTask(projectId);
    if (status !== 'todo') this.board.moveTask(draft.id, status);
    this.selectedTaskId.set(draft.id);
    this.detailModalOpen.set(true);
    this.agent.notify(`${draft.id} created in ${STATUS_LABELS[status]}.`, 'success');
  }

  selectTask(task: Task): void {
    this.selectedTaskId.set(task.id);
    this.detailModalOpen.set(true);
  }

  closeDetail(): void {
    this.selectedTaskId.set(null);
    this.detailModalOpen.set(false);
  }

  updateTitle(taskId: string, value: string): void {
    const trimmed = value.trim();
    if (!trimmed) return;
    this.board.renameTask(taskId, trimmed);
  }

  setStatus(taskId: string, status: TaskStatus): void {
    this.board.moveTask(taskId, status);
  }

  setPriority(taskId: string, priority: TaskPriority): void {
    this.board.setPriority(taskId, priority);
  }

  setAssignee(taskId: string, memberId: string): void {
    this.board.assignTask(taskId, memberId === '' ? null : memberId);
  }

  deleteTask(taskId: string): void {
    this.board.deleteTask(taskId);
    if (this.selectedTaskId() === taskId) {
      this.selectedTaskId.set(null);
      this.detailModalOpen.set(false);
    }
    this.agent.notify(`${taskId} deleted.`, 'warning');
  }

  // ══════════════════════════════════════════════════════════════
  //  MODAL HANDLERS
  // ══════════════════════════════════════════════════════════════

  onModalTitleChange(event: { taskId: string; value: string }): void {
    this.updateTitle(event.taskId, event.value);
  }

  onModalDescriptionChange(event: { taskId: string; value: string }): void {
    this.board.updateDescription(event.taskId, event.value);
  }

  onModalStatusChange(event: { taskId: string; status: TaskStatus }): void {
    this.setStatus(event.taskId, event.status);
  }

  onModalPriorityChange(event: { taskId: string; priority: TaskPriority }): void {
    this.setPriority(event.taskId, event.priority);
  }

  onModalDueDateChange(event: { taskId: string; dueDate: string }): void {
    this.board.setDueDate(event.taskId, event.dueDate);
  }

  onModalAssigneeChange(event: { taskId: string; memberId: string | null }): void {
    this.board.assignTask(event.taskId, event.memberId);
  }

  // ══════════════════════════════════════════════════════════════
  //  AGENT
  // ══════════════════════════════════════════════════════════════

  openChat(): void {
    this.chatOpen.set(true);
  }

  askAgent(prompt: string): void {
    this.agent.ask(prompt);
    this.chatOpen.set(true);
  }

  // ══════════════════════════════════════════════════════════════
  //  PRESENTATION HELPERS
  // ══════════════════════════════════════════════════════════════

  statusLabel(status: TaskStatus): string {
    return STATUS_LABELS[status];
  }

  statusClass(status: TaskStatus): string {
    return STATUS_CLASS[status];
  }

  statusIcon(status: TaskStatus): LucideIconType {
    return STATUS_ICON[status];
  }

  priorityClass(priority: TaskPriority): string {
    return PRIORITY_CLASS[priority];
  }
}
