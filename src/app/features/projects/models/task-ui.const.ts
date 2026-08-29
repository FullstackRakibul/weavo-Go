/**
 * ══════════════════════════════════════════════════════════════════
 * TASK UI CONSTANTS
 *
 * Shared presentation tokens for the Task Manager views — kept out
 * of the components so board / list / calendar / planner stay
 * visually identical.
 * ══════════════════════════════════════════════════════════════════
 */
import { AlertCircle, CheckCircle2, Circle, Clock } from 'lucide-angular';
import { LucideIconType } from '../../../core/models/module.model';
import { TaskPriority, TaskStatus } from './task.model';

/** Badge styling per priority */
export const PRIORITY_CLASS: Readonly<Record<TaskPriority, string>> = {
  low: 'border-slate-500/20 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  medium: 'border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400',
  high: 'border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  urgent: 'border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400',
};

/** Dot colour per priority (calendar / planner) */
export const PRIORITY_DOT: Readonly<Record<TaskPriority, string>> = {
  low: 'bg-slate-400',
  medium: 'bg-blue-500',
  high: 'bg-amber-500',
  urgent: 'bg-rose-500',
};



/** Text colour per status */
export const STATUS_CLASS: Readonly<Record<TaskStatus, string>> = {
  'todo': 'text-muted-foreground',
  'in-progress': 'text-blue-600 dark:text-blue-400',
  'review': 'text-violet-600 dark:text-violet-400',
  'done': 'text-emerald-600 dark:text-emerald-400',
};

export const STATUS_ICON: Readonly<Record<TaskStatus, LucideIconType>> = {
  'todo': Circle,
  'in-progress': Clock,
  'review': AlertCircle,
  'done': CheckCircle2,
};

/** `2026-08-19` → `19 Aug` */
export function formatDueDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}
