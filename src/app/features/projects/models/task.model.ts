/**
 * ══════════════════════════════════════════════════════════════════
 * TASK MANAGER MODELS
 *
 * Types for the Projects module Task Manager workspace.
 * Consumed by TaskBoardService (state) and CoWorkerAgentService
 * (mock intelligence layer).
 * ══════════════════════════════════════════════════════════════════
 */

// ── Enumerations ─────────────────────────────────────────────────
export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

/** Task Manager view switcher options */
export type TaskViewMode = 'board' | 'list' | 'calendar' | 'planner';

/** Left workspace navigation sections */
export type WorkspaceSection = 'my-tasks' | 'projects' | 'team' | 'reports';

// ── Team ─────────────────────────────────────────────────────────
export interface TeamMember {
  id: string;
  name: string;
  /** Two-letter avatar fallback (no external images) */
  initials: string;
  role: string;
  /** Domains this member is strongest in — drives assignee suggestions */
  expertise: string[];
  /** Maximum concurrent open tasks before the member is considered overloaded */
  capacity: number;
  /** Tailwind classes for the avatar chip */
  accent: string;
}

// ── Project ──────────────────────────────────────────────────────
export interface Project {
  id: string;
  name: string;
  /** Tailwind background class used for the project dot / progress bar */
  color: string;
  /** Members allocated to this project */
  memberIds: string[];
}

// ── Task ─────────────────────────────────────────────────────────
export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** ISO date — `YYYY-MM-DD` */
  dueDate: string;
  /** 24h clock — `HH:mm` (planner view) */
  startTime?: string;
  /** Planner block length in minutes */
  durationMinutes?: number;
  projectId: string;
  assigneeId: string | null;
  tags: string[];
  attachments: number;
}

// ── Column definition (board view) ───────────────────────────────
export interface StatusColumn {
  id: TaskStatus;
  label: string;
}

export const STATUS_COLUMNS: readonly StatusColumn[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
] as const;

export const STATUS_LABELS: Readonly<Record<TaskStatus, string>> = {
  'todo': 'To Do',
  'in-progress': 'In Progress',
  'review': 'Review',
  'done': 'Done',
};

export const PRIORITY_RANK: Readonly<Record<TaskPriority, number>> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};
