import type { DataGridTone } from './data-grid.model';

/** Outlined badge classes (DEPARTMENT column). */
export const BADGE_TONE: Readonly<Record<DataGridTone, string>> = {
  blue: 'text-blue-600 border-blue-200 bg-blue-50 dark:text-blue-400 dark:border-blue-900 dark:bg-blue-950/40',
  orange:
    'text-orange-600 border-orange-200 bg-orange-50 dark:text-orange-400 dark:border-orange-900 dark:bg-orange-950/40',
  purple:
    'text-purple-600 border-purple-200 bg-purple-50 dark:text-purple-400 dark:border-purple-900 dark:bg-purple-950/40',
  green:
    'text-emerald-600 border-emerald-200 bg-emerald-50 dark:text-emerald-400 dark:border-emerald-900 dark:bg-emerald-950/40',
  red: 'text-rose-600 border-rose-200 bg-rose-50 dark:text-rose-400 dark:border-rose-900 dark:bg-rose-950/40',
  slate:
    'text-slate-600 border-slate-200 bg-slate-50 dark:text-slate-400 dark:border-slate-800 dark:bg-slate-900/40',
  amber:
    'text-amber-600 border-amber-200 bg-amber-50 dark:text-amber-400 dark:border-amber-900 dark:bg-amber-950/40',
  indigo:
    'text-indigo-600 border-indigo-200 bg-indigo-50 dark:text-indigo-400 dark:border-indigo-900 dark:bg-indigo-950/40',
};

/** Solid pill classes (STATUS column) — no border, tinted background. */
export const PILL_TONE: Readonly<Record<DataGridTone, string>> = {
  blue: 'text-blue-700 bg-blue-100 dark:text-blue-300 dark:bg-blue-950/60',
  orange: 'text-orange-700 bg-orange-100 dark:text-orange-300 dark:bg-orange-950/60',
  purple: 'text-purple-700 bg-purple-100 dark:text-purple-300 dark:bg-purple-950/60',
  green: 'text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/60',
  red: 'text-rose-700 bg-rose-100 dark:text-rose-300 dark:bg-rose-950/60',
  slate: 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800/60',
  amber: 'text-amber-700 bg-amber-100 dark:text-amber-300 dark:bg-amber-950/60',
  indigo: 'text-indigo-700 bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-950/60',
};

/** Status dot classes (SHIFT column). */
export const DOT_TONE: Readonly<Record<DataGridTone, string>> = {
  blue: 'bg-blue-500',
  orange: 'bg-orange-500',
  purple: 'bg-purple-500',
  green: 'bg-emerald-500',
  red: 'bg-rose-500',
  slate: 'bg-slate-900 dark:bg-slate-300',
  amber: 'bg-amber-500',
  indigo: 'bg-indigo-500',
};

/** Deterministic avatar tint so the same person always gets the same colour. */
const AVATAR_TINTS = [
  'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
];

export function avatarTint(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TINTS[hash % AVATAR_TINTS.length];
}

/** First letters of the first two words, e.g. "Sarah Jenkins" → "SA". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
