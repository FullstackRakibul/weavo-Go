import type { DataGridTone } from './data-grid.model';

/**
 * Badge and pill tones.
 *
 * Tonal: a tinted surface with deep same-hue text and a matching hairline ring.
 * Surfaces use the `100` step rather than `50` — at `50` the chip barely
 * separates from the row background, which makes small uppercase text read as
 * faint even when its contrast ratio is nominally fine. Text sits at `800`,
 * giving 6.4:1 or better on every tone (AAA on most) at 11px.
 */

/** DEPARTMENT column — tinted surface + ring. */
export const BADGE_TONE: Readonly<Record<DataGridTone, string>> = {
  blue: 'bg-blue-100 text-blue-800 ring-blue-700/25 dark:bg-blue-500/15 dark:text-blue-200 dark:ring-blue-400/30',
  orange:
    'bg-orange-100 text-orange-800 ring-orange-700/25 dark:bg-orange-500/15 dark:text-orange-200 dark:ring-orange-400/30',
  purple:
    'bg-purple-100 text-purple-800 ring-purple-700/25 dark:bg-purple-500/15 dark:text-purple-200 dark:ring-purple-400/30',
  green:
    'bg-emerald-100 text-emerald-800 ring-emerald-700/25 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-400/30',
  red: 'bg-rose-100 text-rose-800 ring-rose-700/25 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-400/30',
  slate:
    'bg-slate-200 text-slate-800 ring-slate-700/25 dark:bg-slate-400/15 dark:text-slate-200 dark:ring-slate-400/30',
  amber:
    'bg-amber-100 text-amber-900 ring-amber-700/25 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-400/30',
  indigo:
    'bg-indigo-100 text-indigo-800 ring-indigo-700/25 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/30',
};

/**
 * STATUS column — same family with a stronger ring, so a status pill still
 * reads as the more assertive element without resorting to a solid fill.
 */
export const PILL_TONE: Readonly<Record<DataGridTone, string>> = {
  blue: 'bg-blue-100 text-blue-800 ring-blue-700/35 dark:bg-blue-500/20 dark:text-blue-200 dark:ring-blue-400/35',
  orange:
    'bg-orange-100 text-orange-800 ring-orange-700/35 dark:bg-orange-500/20 dark:text-orange-200 dark:ring-orange-400/35',
  purple:
    'bg-purple-100 text-purple-800 ring-purple-700/35 dark:bg-purple-500/20 dark:text-purple-200 dark:ring-purple-400/35',
  green:
    'bg-emerald-100 text-emerald-800 ring-emerald-700/35 dark:bg-emerald-500/20 dark:text-emerald-200 dark:ring-emerald-400/35',
  red: 'bg-rose-100 text-rose-800 ring-rose-700/35 dark:bg-rose-500/20 dark:text-rose-200 dark:ring-rose-400/35',
  slate:
    'bg-slate-200 text-slate-800 ring-slate-700/35 dark:bg-slate-400/20 dark:text-slate-200 dark:ring-slate-400/35',
  amber:
    'bg-amber-100 text-amber-900 ring-amber-700/35 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/35',
  indigo:
    'bg-indigo-100 text-indigo-800 ring-indigo-700/35 dark:bg-indigo-500/20 dark:text-indigo-200 dark:ring-indigo-400/35',
};

/** SHIFT column — the dot carries the colour, so it stays fully saturated. */
export const DOT_TONE: Readonly<Record<DataGridTone, string>> = {
  blue: 'bg-blue-500',
  orange: 'bg-orange-500',
  purple: 'bg-purple-500',
  green: 'bg-emerald-500',
  red: 'bg-rose-500',
  slate: 'bg-slate-500 dark:bg-slate-400',
  amber: 'bg-amber-500',
  indigo: 'bg-indigo-500',
};

/** Deterministic avatar tint so the same person always gets the same colour. */
const AVATAR_TINTS = [
  'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-200',
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200',
  'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-200',
  'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200',
  'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200',
  'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200',
];

export function avatarTint(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TINTS[hash % AVATAR_TINTS.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
