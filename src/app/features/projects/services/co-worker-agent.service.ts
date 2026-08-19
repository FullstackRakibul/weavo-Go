/**
 * ══════════════════════════════════════════════════════════════════
 * PROJECT CO-WORKER AGENT SERVICE
 *
 * Client-side (mock) intelligence layer for the Task Manager.
 * It reads board state from TaskBoardService and produces:
 *   • project health metrics + natural language summaries
 *   • actionable suggestions (delegate / focus / escalate / unblock)
 *   • a command parser for the floating "Quick Ask" chat
 *   • toast notifications confirming applied actions
 *
 * No backend is involved — every reply is derived deterministically
 * from the current signals, so the panel stays in sync with the board.
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, computed, inject, signal } from '@angular/core';
import {
  AgentAction,
  AgentCommandResult,
  AgentMessage,
  AgentSuggestion,
  AgentToast,
  AgentToastTone,
  ProjectHealth,
  ProjectRisk,
  ProjectSummary,
} from '../models/agent.model';
import { PRIORITY_RANK, STATUS_LABELS, Task, TaskPriority, TaskStatus, TeamMember } from '../models/task.model';
import { TaskBoardService } from './task-board.service';

/** How long an agent toast stays on screen (ms) */
const TOAST_TTL = 4200;

@Injectable({ providedIn: 'root' })
export class CoWorkerAgentService {
  private readonly board = inject(TaskBoardService);

  // ── Private state ──────────────────────────────────────────────
  private readonly _summaries = signal<Record<string, ProjectSummary>>({});
  private readonly _suggestions = signal<Record<string, AgentSuggestion[]>>({});
  private readonly _messages = signal<AgentMessage[]>([
    {
      id: 'msg-welcome',
      role: 'agent',
      text: 'Hi — I am your project co-worker. Ask me things like "What is urgent?", "Show me tasks for Finance" or "Assign T-102 to Sarah".',
      at: nowLabel(),
      suggestions: [],
    },
  ]);
  private readonly _toasts = signal<AgentToast[]>([]);
  private readonly _thinking = signal<boolean>(false);
  private sequence = 0;

  // ── Public readonly views ──────────────────────────────────────
  readonly summaries = this._summaries.asReadonly();
  readonly suggestions = this._suggestions.asReadonly();
  readonly messages = this._messages.asReadonly();
  readonly toasts = this._toasts.asReadonly();
  readonly thinking = this._thinking.asReadonly();

  /** Health snapshot per project id — recomputed whenever the board changes */
  readonly health = computed<Record<string, ProjectHealth>>(() => {
    const today = this.board.todayIso();
    const workload = this.board.workloadByMember();
    const snapshot: Record<string, ProjectHealth> = {};

    for (const project of this.board.projects()) {
      const tasks = this.board.tasks().filter(task => task.projectId === project.id);
      const completed = tasks.filter(task => task.status === 'done').length;
      const overdue = tasks.filter(task => task.status !== 'done' && task.dueDate < today).length;
      const total = tasks.length;
      const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

      const members = this.board.members().filter(member => project.memberIds.includes(member.id));
      const capacityTotal = members.reduce((sum, member) => sum + member.capacity, 0);
      const loadTotal = members.reduce((sum, member) => sum + (workload[member.id] ?? 0), 0);
      const capacity = capacityTotal === 0 ? 0 : Math.min(100, Math.round((loadTotal / capacityTotal) * 100));

      snapshot[project.id] = {
        projectId: project.id,
        total,
        completed,
        overdue,
        progress,
        capacity,
        risk: riskOf(overdue, capacity),
      };
    }
    return snapshot;
  });

  /** Total unresolved risk signals — drives the agent bubble badge */
  readonly attentionCount = computed(
    () => this.board.overdueTasks().length + this.board.tasks().filter(t => t.priority === 'urgent' && t.status !== 'done').length
  );

  // ══════════════════════════════════════════════════════════════
  //  SUMMARIES
  // ══════════════════════════════════════════════════════════════

  /** Build (and cache) a natural-language summary for one project */
  getProjectSummary(projectId: string): ProjectSummary {
    const summary = this.buildSummary(projectId);
    this._summaries.update(current => ({ ...current, [projectId]: summary }));
    return summary;
  }

  clearSummary(projectId: string): void {
    this._summaries.update(current => {
      const next = { ...current };
      delete next[projectId];
      return next;
    });
  }

  private buildSummary(projectId: string): ProjectSummary {
    const project = this.board.projectById(projectId);
    const health = this.health()[projectId];
    if (!project || !health) {
      return { projectId, headline: 'Project not found.', bullets: [], generatedAt: nowLabel() };
    }

    const open = health.total - health.completed;
    const next = this.board.nextBestTask(projectId);
    const unassigned = this.board
      .tasksOfProject(projectId)
      .filter(task => task.status !== 'done' && !task.assigneeId).length;

    const headline =
      health.risk === 'critical'
        ? `${project.name} needs attention — ${health.overdue} task(s) overdue and the team is at ${health.capacity}% capacity.`
        : health.risk === 'at-risk'
          ? `${project.name} is slipping — ${health.overdue} overdue item(s) against ${open} open task(s).`
          : `${project.name} is on track — ${health.progress}% complete with no overdue work.`;

    const bullets: string[] = [
      `${health.completed} of ${health.total} tasks complete (${health.progress}%).`,
      `${open} task(s) still open, ${unassigned} of them unassigned.`,
      `Team capacity at ${health.capacity}% across ${project.memberIds.length} member(s).`,
    ];
    if (next) {
      bullets.push(`Next best action: ${next.id} — ${next.title} (due ${formatDay(next.dueDate)}).`);
    }

    return { projectId, headline, bullets, generatedAt: nowLabel() };
  }

  // ══════════════════════════════════════════════════════════════
  //  SUGGESTIONS
  // ══════════════════════════════════════════════════════════════

  /** Generate (and cache) suggestions for one project */
  getTaskSuggestions(projectId: string): AgentSuggestion[] {
    const generated = this.buildSuggestions(projectId);
    this._suggestions.update(current => ({ ...current, [projectId]: generated }));
    return generated;
  }

  dismissSuggestion(suggestionId: string): void {
    this._suggestions.update(current => {
      const next: Record<string, AgentSuggestion[]> = {};
      for (const [projectId, list] of Object.entries(current)) {
        next[projectId] = list.filter(suggestion => suggestion.id !== suggestionId);
      }
      return next;
    });
    this._messages.update(messages =>
      messages.map(message => ({
        ...message,
        suggestions: message.suggestions.filter(suggestion => suggestion.id !== suggestionId),
      }))
    );
  }

  clearSuggestions(projectId: string): void {
    this._suggestions.update(current => {
      const next = { ...current };
      delete next[projectId];
      return next;
    });
  }

  private buildSuggestions(projectId: string): AgentSuggestion[] {
    const project = this.board.projectById(projectId);
    if (!project) return [];

    const openTasks = this.board.tasksOfProject(projectId).filter(task => task.status !== 'done');
    const suggestions: AgentSuggestion[] = [];

    // 1. Delegate — an unassigned open task goes to the best-fit member
    const unassigned = [...openTasks]
      .filter(task => !task.assigneeId)
      .sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || a.dueDate.localeCompare(b.dueDate))[0];
    if (unassigned) {
      const candidate = this.bestMemberFor(unassigned);
      if (candidate) {
        suggestions.push({
          id: this.nextId('sug'),
          kind: 'delegate',
          projectId,
          taskId: unassigned.id,
          title: `Delegate ${unassigned.id} to ${candidate.name}`,
          rationale: `${candidate.name} (${candidate.role}) carries ${this.board.workloadByMember()[candidate.id] ?? 0}/${candidate.capacity} open tasks and covers ${project.name}.`,
          actionLabel: 'Assign',
          action: { type: 'assign', taskId: unassigned.id, memberId: candidate.id },
        });
      }
    }

    // 2. Escalate — overdue work that is not yet flagged urgent
    const overdue = openTasks
      .filter(task => this.board.isOverdue(task) && task.priority !== 'urgent')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
    if (overdue) {
      suggestions.push({
        id: this.nextId('sug'),
        kind: 'escalate',
        projectId,
        taskId: overdue.id,
        title: `Escalate ${overdue.id} to urgent`,
        rationale: `Due ${formatDay(overdue.dueDate)} and still in ${STATUS_LABELS[overdue.status]} — raising priority keeps it visible.`,
        actionLabel: 'Raise priority',
        action: { type: 'priority', taskId: overdue.id, priority: 'urgent' },
      });
    }

    // 3. Unblock — a review item that is due or past due can be closed out
    const stuckReview = openTasks
      .filter(task => task.status === 'review' && task.dueDate <= this.board.todayIso())
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
    if (stuckReview) {
      suggestions.push({
        id: this.nextId('sug'),
        kind: 'unblock',
        projectId,
        taskId: stuckReview.id,
        title: `Close out ${stuckReview.id}`,
        rationale: `Sitting in Review since ${formatDay(stuckReview.dueDate)} — sign it off to unblock the column.`,
        actionLabel: 'Mark done',
        action: { type: 'status', taskId: stuckReview.id, status: 'done' },
      });
    }

    // 4. Focus — always give the user a next best task to start on
    const next = this.board.nextBestTask(projectId);
    if (next && !suggestions.some(suggestion => suggestion.taskId === next.id)) {
      suggestions.push({
        id: this.nextId('sug'),
        kind: 'focus',
        projectId,
        taskId: next.id,
        title: `Focus on ${next.id} next`,
        rationale: `${capitalize(next.priority)} priority, due ${formatDay(next.dueDate)} — highest ranked open item in ${project.name}.`,
        actionLabel: next.status === 'todo' ? 'Start now' : 'Highlight',
        action:
          next.status === 'todo'
            ? { type: 'status', taskId: next.id, status: 'in-progress' }
            : { type: 'focus', taskId: next.id },
      });
    }

    return suggestions;
  }

  /** Lowest relative workload inside the project, expertise first */
  private bestMemberFor(task: Task): TeamMember | undefined {
    const project = this.board.projectById(task.projectId);
    const pool = project ? this.board.membersOfProject(project.id) : [];
    const candidates = pool.length > 0 ? pool : this.board.members();
    const workload = this.board.workloadByMember();

    return [...candidates].sort((a, b) => {
      const expertiseA = project && a.expertise.includes(project.name) ? 0 : 1;
      const expertiseB = project && b.expertise.includes(project.name) ? 0 : 1;
      if (expertiseA !== expertiseB) return expertiseA - expertiseB;
      return (workload[a.id] ?? 0) / a.capacity - (workload[b.id] ?? 0) / b.capacity;
    })[0];
  }

  // ══════════════════════════════════════════════════════════════
  //  ACTIONS
  // ══════════════════════════════════════════════════════════════

  /** Apply a suggestion to the board, notify, and retire the suggestion */
  applySuggestion(suggestion: AgentSuggestion): void {
    const message = this.applyAction(suggestion.action);
    this.dismissSuggestion(suggestion.id);
    this.notify(message, 'success');
  }

  /** Execute an agent action and return a human-readable confirmation */
  applyAction(action: AgentAction): string {
    switch (action.type) {
      case 'assign': {
        const member = this.board.memberById(action.memberId);
        this.board.assignTask(action.taskId, action.memberId);
        return `${action.taskId} assigned to ${member?.name ?? 'the team'}.`;
      }
      case 'status': {
        this.board.moveTask(action.taskId, action.status);
        return `${action.taskId} moved to ${STATUS_LABELS[action.status]}.`;
      }
      case 'priority': {
        this.board.setPriority(action.taskId, action.priority);
        return `${action.taskId} priority set to ${capitalize(action.priority)}.`;
      }
      case 'focus': {
        this.board.highlightTasks([action.taskId]);
        return `${action.taskId} highlighted on the board.`;
      }
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  CHAT / COMMANDS
  // ══════════════════════════════════════════════════════════════

  /** Push a user command into the transcript and answer it */
  ask(input: string): AgentCommandResult {
    const text = input.trim();
    if (!text) {
      return { reply: '', tone: 'info', suggestions: [], applied: false };
    }

    this.pushMessage('user', text, []);
    this._thinking.set(true);
    const result = this.parseCommand(text);
    this._thinking.set(false);
    this.pushMessage('agent', result.reply, result.suggestions);
    this.notify(result.reply, result.tone);
    return result;
  }

  /**
   * Mock command parser — deliberately simple string matching.
   * Recognised intents: filter by project, assign, move, prioritise,
   * urgent/overdue triage, project summary, suggestions, clear filters.
   */
  parseCommand(input: string): AgentCommandResult {
    const text = input.trim().toLowerCase();

    // ── Clear filters ────────────────────────────────────────────
    if (/^(clear|reset)\b.*(filter|view|board)/.test(text) || text === 'clear' || text === 'reset') {
      this.board.clearFilters();
      return { reply: 'Filters cleared — showing every task again.', tone: 'info', suggestions: [], applied: true };
    }

    // ── Assign: "assign T-102 to Sarah" ──────────────────────────
    const assign = /assign\s+(t-?\s?\d+)\s+to\s+([a-z .]+)/.exec(text);
    if (assign) {
      const task = this.board.taskById(normalizeTaskId(assign[1]));
      const member = this.board.memberByName(assign[2]);
      if (!task) return this.miss(`I could not find task ${normalizeTaskId(assign[1])}.`);
      if (!member) return this.miss(`I could not find a team member called "${assign[2].trim()}".`);
      const reply = this.applyAction({ type: 'assign', taskId: task.id, memberId: member.id });
      this.board.highlightTasks([task.id]);
      return { reply, tone: 'success', suggestions: [], applied: true };
    }

    // ── Move: "move T-101 to in progress" ────────────────────────
    const move = /(?:move|set|push)\s+(t-?\s?\d+)\s+to\s+(to ?do|in[ -]progress|review|done)/.exec(text);
    if (move) {
      const task = this.board.taskById(normalizeTaskId(move[1]));
      if (!task) return this.miss(`I could not find task ${normalizeTaskId(move[1])}.`);
      const status = normalizeStatus(move[2]);
      const reply = this.applyAction({ type: 'status', taskId: task.id, status });
      this.board.highlightTasks([task.id]);
      return { reply, tone: 'success', suggestions: [], applied: true };
    }

    // ── Priority: "mark T-105 as urgent" ─────────────────────────
    const priority = /(?:mark|flag|set)\s+(t-?\s?\d+)\s+(?:as\s+|to\s+)?(urgent|high|medium|low)/.exec(text);
    if (priority) {
      const task = this.board.taskById(normalizeTaskId(priority[1]));
      if (!task) return this.miss(`I could not find task ${normalizeTaskId(priority[1])}.`);
      const reply = this.applyAction({
        type: 'priority',
        taskId: task.id,
        priority: priority[2] as TaskPriority,
      });
      this.board.highlightTasks([task.id]);
      return { reply, tone: 'success', suggestions: [], applied: true };
    }

    // ── Urgent triage ────────────────────────────────────────────
    if (/urgent|critical|on fire/.test(text)) {
      const urgent = this.board
        .tasks()
        .filter(task => task.priority === 'urgent' && task.status !== 'done');
      this.board.highlightTasks(urgent.map(task => task.id));
      if (urgent.length === 0) {
        return { reply: 'Nothing is urgent right now — the board is calm.', tone: 'info', suggestions: [], applied: false };
      }
      return {
        reply: `${urgent.length} urgent task(s) highlighted: ${urgent.map(task => task.id).join(', ')}.`,
        tone: 'warning',
        suggestions: urgent.slice(0, 2).flatMap(task => this.suggestionsForTask(task)),
        applied: true,
      };
    }

    // ── Overdue triage ───────────────────────────────────────────
    if (/overdue|late|behind|slipping/.test(text)) {
      const overdue = this.board.overdueTasks();
      this.board.highlightTasks(overdue.map(task => task.id));
      if (overdue.length === 0) {
        return { reply: 'No overdue tasks — every deadline is still ahead.', tone: 'success', suggestions: [], applied: false };
      }
      return {
        reply: `${overdue.length} overdue task(s) highlighted: ${overdue.map(task => task.id).join(', ')}.`,
        tone: 'warning',
        suggestions: overdue.slice(0, 2).flatMap(task => this.suggestionsForTask(task)),
        applied: true,
      };
    }

    // ── Project summary: "status of Finance" / "summarize Design" ─
    const summarize = /(?:summar\w+|status|health|how is)\s*(?:of|for|the)?\s*([a-z ]+?)(?:\s+project)?$/.exec(text);
    if (summarize) {
      const project = this.board.projectByName(summarize[1]);
      if (project) {
        const summary = this.getProjectSummary(project.id);
        return {
          reply: `${summary.headline} ${summary.bullets.join(' ')}`,
          tone: this.health()[project.id].risk === 'healthy' ? 'success' : 'warning',
          suggestions: this.getTaskSuggestions(project.id).slice(0, 2),
          applied: false,
        };
      }
    }

    // ── Filter by project: "show me tasks for Finance" ───────────
    const filterFor = /(?:show|filter|open|list)\s*(?:me)?\s*(?:the)?\s*(?:tasks?|work|items?)?\s*(?:for|in|of|on)\s+([a-z ]+)/.exec(text);
    const filterNamed = /(?:show|filter|list)\s*(?:me)?\s*(?:the)?\s*([a-z ]+?)\s+(?:tasks?|work|items?)/.exec(text);
    const projectName = filterFor?.[1] ?? filterNamed?.[1];
    if (projectName) {
      const project = this.board.projectByName(projectName);
      if (!project) return this.miss(`I could not find a project called "${projectName.trim()}".`);
      this.board.setProjectFilter(project.id);
      this.board.clearHighlights();
      const count = this.board.filteredTasks().length;
      return {
        reply: `Filtered the board to ${project.name} — ${count} task(s) in view.`,
        tone: 'info',
        suggestions: this.getTaskSuggestions(project.id).slice(0, 1),
        applied: true,
      };
    }

    // ── Suggestions: "what should I work on" ─────────────────────
    if (/suggest|recommend|what should|next|priorit/.test(text)) {
      const top = this.topSuggestions(3);
      return {
        reply:
          top.length > 0
            ? `Here is what I would tackle next — ${top.length} suggestion(s) ready to apply.`
            : 'Everything is assigned and on schedule. Nothing to recommend right now.',
        tone: 'info',
        suggestions: top,
        applied: false,
      };
    }

    // ── Fallback / help ──────────────────────────────────────────
    return {
      reply:
        'I can filter, assign and re-prioritise for you. Try: "Show me tasks for Finance", "Assign T-102 to Sarah", "Move T-101 to done", "What is urgent?" or "Summarize Compliance".',
      tone: 'info',
      suggestions: [],
      applied: false,
    };
  }

  /** Highest-value suggestions across every project */
  topSuggestions(limit: number): AgentSuggestion[] {
    const ranked: AgentSuggestion[] = [];
    for (const project of this.board.projects()) {
      ranked.push(...this.buildSuggestions(project.id));
    }
    const weight: Record<AgentSuggestion['kind'], number> = {
      escalate: 0,
      unblock: 1,
      delegate: 2,
      focus: 3,
    };
    return ranked.sort((a, b) => weight[a.kind] - weight[b.kind]).slice(0, limit);
  }

  private suggestionsForTask(task: Task): AgentSuggestion[] {
    return this.buildSuggestions(task.projectId).filter(suggestion => suggestion.taskId === task.id);
  }

  private miss(reply: string): AgentCommandResult {
    return { reply, tone: 'warning', suggestions: [], applied: false };
  }

  private pushMessage(role: AgentMessage['role'], text: string, suggestions: AgentSuggestion[]): void {
    this._messages.update(messages => [
      ...messages,
      { id: this.nextId('msg'), role, text, at: nowLabel(), suggestions },
    ]);
  }

  // ══════════════════════════════════════════════════════════════
  //  TOASTS
  // ══════════════════════════════════════════════════════════════

  notify(text: string, tone: AgentToastTone = 'info'): void {
    const toast: AgentToast = { id: this.nextId('toast'), text, tone };
    this._toasts.update(toasts => [...toasts, toast]);
    setTimeout(() => this.dismissToast(toast.id), TOAST_TTL);
  }

  dismissToast(toastId: string): void {
    this._toasts.update(toasts => toasts.filter(toast => toast.id !== toastId));
  }

  // ══════════════════════════════════════════════════════════════
  //  LIFECYCLE
  // ══════════════════════════════════════════════════════════════

  reset(): void {
    this._summaries.set({});
    this._suggestions.set({});
    this._toasts.set([]);
    this._thinking.set(false);
  }

  private nextId(prefix: string): string {
    this.sequence += 1;
    return `${prefix}-${this.sequence}`;
  }
}

// ══════════════════════════════════════════════════════════════════
//  PURE HELPERS
// ══════════════════════════════════════════════════════════════════

function riskOf(overdue: number, capacity: number): ProjectRisk {
  if (overdue >= 2 || capacity >= 90) return 'critical';
  if (overdue >= 1 || capacity >= 70) return 'at-risk';
  return 'healthy';
}

function normalizeTaskId(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return `T-${digits}`;
}

function normalizeStatus(raw: string): TaskStatus {
  const value = raw.replace(/\s+/g, '-');
  if (value === 'to-do' || value === 'todo') return 'todo';
  if (value === 'in-progress') return 'in-progress';
  if (value === 'review') return 'review';
  return 'done';
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDay(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function nowLabel(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
