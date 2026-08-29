/**
 * ══════════════════════════════════════════════════════════════════
 * TASK BOARD SERVICE
 *
 * Signal-based state store for the Projects → Task Manager workspace.
 * Owns tasks, projects, team members, the active filters and the set
 * of agent-highlighted tasks.
 *
 * Currently seeded from `mocks/task-manager.mock.ts` — swap `load()`
 * for an HttpService call when the Projects API is available.
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, computed, signal } from '@angular/core';
import {
  PRIORITY_RANK,
  Project,
  STATUS_COLUMNS,
  Task,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from '../models/task.model';
import { MOCK_PROJECTS, MOCK_TASKS, MOCK_TEAM } from '../mocks/task-manager.mock';
import { toIsoDate } from '../models/date.util';

@Injectable({ providedIn: 'root' })
export class TaskBoardService {
  // ── Private state ──────────────────────────────────────────────
  private readonly _tasks = signal<Task[]>([...MOCK_TASKS]);
  private readonly _projects = signal<Project[]>([...MOCK_PROJECTS]);
  private readonly _members = signal<TeamMember[]>([...MOCK_TEAM]);
  private readonly _search = signal<string>('');
  private readonly _projectFilter = signal<string | null>(null);
  private readonly _priorityFilter = signal<TaskPriority | null>(null);
  private readonly _highlightedTaskIds = signal<readonly string[]>([]);

  // ── Public readonly views ──────────────────────────────────────
  readonly tasks = this._tasks.asReadonly();
  readonly projects = this._projects.asReadonly();
  readonly members = this._members.asReadonly();
  readonly search = this._search.asReadonly();
  readonly projectFilter = this._projectFilter.asReadonly();
  readonly priorityFilter = this._priorityFilter.asReadonly();
  readonly highlightedTaskIds = this._highlightedTaskIds.asReadonly();

  // ── Derived state ──────────────────────────────────────────────
  readonly hasActiveFilter = computed(
    () => this._search().length > 0 || this._projectFilter() !== null || this._priorityFilter() !== null
  );

  /** Tasks after search + project + priority filters */
  readonly filteredTasks = computed<Task[]>(() => {
    const query = this._search().trim().toLowerCase();
    const projectId = this._projectFilter();
    const priority = this._priorityFilter();
    const projectNames = new Map(this._projects().map(p => [p.id, p.name.toLowerCase()]));

    return this._tasks().filter(task => {
      if (projectId && task.projectId !== projectId) return false;
      if (priority && task.priority !== priority) return false;
      if (!query) return true;
      const projectName = projectNames.get(task.projectId) ?? '';
      return (
        task.title.toLowerCase().includes(query) ||
        task.id.toLowerCase().includes(query) ||
        projectName.includes(query) ||
        task.tags.some(tag => tag.toLowerCase().includes(query))
      );
    });
  });

  /** Filtered tasks grouped per board column */
  readonly tasksByStatus = computed<Record<TaskStatus, Task[]>>(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      'todo': [],
      'in-progress': [],
      'review': [],
      'done': [],
    };
    for (const task of this.filteredTasks()) {
      grouped[task.status].push(task);
    }
    return grouped;
  });

  readonly openTaskCount = computed(() => this._tasks().filter(t => t.status !== 'done').length);

  /** Every task past its due date and not yet done */
  readonly overdueTasks = computed<Task[]>(() => {
    const today = this.todayIso();
    return this._tasks().filter(task => task.status !== 'done' && task.dueDate < today);
  });

  /** Open task count per member id — the basis of workload/capacity metrics */
  readonly workloadByMember = computed<Record<string, number>>(() => {
    const workload: Record<string, number> = {};
    for (const member of this._members()) workload[member.id] = 0;
    for (const task of this._tasks()) {
      if (task.status === 'done' || !task.assigneeId) continue;
      workload[task.assigneeId] = (workload[task.assigneeId] ?? 0) + 1;
    }
    return workload;
  });

  readonly columns = STATUS_COLUMNS;

  // ══════════════════════════════════════════════════════════════
  //  LOOKUPS
  // ══════════════════════════════════════════════════════════════

  taskById(taskId: string): Task | undefined {
    return this._tasks().find(task => task.id.toLowerCase() === taskId.toLowerCase());
  }

  projectById(projectId: string): Project | undefined {
    return this._projects().find(project => project.id === projectId);
  }

  memberById(memberId: string | null): TeamMember | undefined {
    if (!memberId) return undefined;
    return this._members().find(member => member.id === memberId);
  }

  /** Match a project by (partial) name — used by the agent command parser */
  projectByName(name: string): Project | undefined {
    const needle = name.trim().toLowerCase();
    if (!needle) return undefined;
    return this._projects().find(
      project =>
        project.name.toLowerCase() === needle || project.name.toLowerCase().includes(needle)
    );
  }

  /** Match a member by full name, first name or initials */
  memberByName(name: string): TeamMember | undefined {
    const needle = name.trim().toLowerCase();
    if (!needle) return undefined;
    return this._members().find(member => {
      const full = member.name.toLowerCase();
      const first = full.split(' ')[0];
      return full === needle || first === needle || full.includes(needle) ||
        member.initials.toLowerCase() === needle;
    });
  }

  tasksOfProject(projectId: string): Task[] {
    return this._tasks().filter(task => task.projectId === projectId);
  }

  membersOfProject(projectId: string): TeamMember[] {
    const project = this.projectById(projectId);
    if (!project) return [];
    return this._members().filter(member => project.memberIds.includes(member.id));
  }

  isOverdue(task: Task): boolean {
    return task.status !== 'done' && task.dueDate < this.todayIso();
  }

  /** Highest-priority, soonest-due open task of a project */
  nextBestTask(projectId: string): Task | undefined {
    return this.tasksOfProject(projectId)
      .filter(task => task.status !== 'done')
      .sort(
        (a, b) =>
          PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
          a.dueDate.localeCompare(b.dueDate)
      )[0];
  }

  todayIso(): string {
    return toIsoDate(new Date());
  }

  // ══════════════════════════════════════════════════════════════
  //  MUTATIONS
  // ══════════════════════════════════════════════════════════════

  moveTask(taskId: string, status: TaskStatus): void {
    this.patchTask(taskId, task => ({ ...task, status }));
  }

  assignTask(taskId: string, memberId: string | null): void {
    this.patchTask(taskId, task => ({ ...task, assigneeId: memberId }));
  }

  setPriority(taskId: string, priority: TaskPriority): void {
    this.patchTask(taskId, task => ({ ...task, priority }));
  }

  renameTask(taskId: string, title: string): void {
    this.patchTask(taskId, task => ({ ...task, title }));
  }

  updateDescription(taskId: string, description: string): void {
    this.patchTask(taskId, task => ({ ...task, description }));
  }

  setDueDate(taskId: string, dueDate: string): void {
    this.patchTask(taskId, task => ({ ...task, dueDate }));
  }

  addTask(task: Task): void {
    this._tasks.update(tasks => [...tasks, task]);
  }

  deleteTask(taskId: string): void {
    this._tasks.update(tasks => tasks.filter(task => task.id !== taskId));
  }

  /** Create a draft task in the To Do column — used by the "New Task" header button */
  createDraftTask(projectId: string): Task {
    const draft: Task = {
      id: `T-${Math.floor(Math.random() * 900 + 100)}`,
      title: 'Untitled task',
      description: '',
      status: 'todo',
      priority: 'medium',
      dueDate: this.todayIso(),
      startTime: '09:00',
      durationMinutes: 60,
      projectId,
      assigneeId: null,
      tags: [],
      attachments: 0,
    };
    this.addTask(draft);
    return draft;
  }

  // ── Filters ────────────────────────────────────────────────────
  setSearch(value: string): void {
    this._search.set(value);
  }

  setProjectFilter(projectId: string | null): void {
    this._projectFilter.set(projectId);
  }

  setPriorityFilter(priority: TaskPriority | null): void {
    this._priorityFilter.set(priority);
  }

  clearFilters(): void {
    this._search.set('');
    this._projectFilter.set(null);
    this._priorityFilter.set(null);
    this._highlightedTaskIds.set([]);
  }

  // ── Agent highlighting ─────────────────────────────────────────
  highlightTasks(taskIds: readonly string[]): void {
    this._highlightedTaskIds.set([...taskIds]);
  }

  isHighlighted(taskId: string): boolean {
    return this._highlightedTaskIds().includes(taskId);
  }

  clearHighlights(): void {
    this._highlightedTaskIds.set([]);
  }

  /** Restore pristine mock state — used on workspace teardown */
  reset(): void {
    this._tasks.set([...MOCK_TASKS]);
    this._projects.set([...MOCK_PROJECTS]);
    this._members.set([...MOCK_TEAM]);
    this.clearFilters();
  }

  // ══════════════════════════════════════════════════════════════
  //  PRIVATE
  // ══════════════════════════════════════════════════════════════
  private patchTask(taskId: string, patch: (task: Task) => Task): void {
    this._tasks.update(tasks =>
      tasks.map(task => (task.id.toLowerCase() === taskId.toLowerCase() ? patch(task) : task))
    );
  }
}
