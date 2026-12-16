/**
 * Pure helpers for the sidebar's Quick Access list.
 * Kept free of Angular so they can be unit tested directly.
 */
import { NavItem } from '../../../core/models/module.model';

/**
 * Shortcuts the user can add: every default and extra shortcut that is not
 * already in the list. Including the defaults means a removed default can be
 * added back. Duplicate ids keep their first occurrence.
 */
export function availableQuickActions(
  current: readonly NavItem[],
  defaults: readonly NavItem[],
  extras: readonly NavItem[],
): NavItem[] {
  const taken = new Set(current.map((item) => item.id));
  const result: NavItem[] = [];
  for (const item of [...defaults, ...extras]) {
    if (taken.has(item.id)) continue;
    taken.add(item.id);
    result.push(item);
  }
  return result;
}

/**
 * Move one item to another index. Returns the same array when either index is
 * out of range or both are equal, so callers can skip a needless update.
 */
export function moveItem<T>(items: readonly T[], from: number, to: number): readonly T[] {
  const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < items.length;
  if (!inRange(from) || !inRange(to) || from === to) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
