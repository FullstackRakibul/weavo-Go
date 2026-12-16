/**
 * Pure helpers for the sidebar's Quick Access list.
 * Kept free of Angular so they can be unit tested directly.
 */
/**
 * Shortcuts the user can add: every default and extra shortcut that is not
 * already in the list. Including the defaults means a removed default can be
 * added back. Duplicate ids keep their first occurrence.
 */
export function availableQuickActions<T extends { id: string }>(
  current: readonly T[],
  defaults: readonly T[],
  extras: readonly T[],
): T[] {
  const taken = new Set(current.map((item) => item.id));
  const result: T[] = [];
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

/**
 * Rebuild the user's saved shortcut list from saved ids. Unknown ids and
 * duplicates are dropped, fixed shortcuts that are missing are put back at
 * the front, and anything that is not an array of ids gives the defaults.
 */
export function restoreQuickActions<T extends { id: string }>(
  saved: unknown,
  catalog: readonly T[],
  defaults: readonly T[],
  fixedIds: readonly string[],
): T[] {
  if (!Array.isArray(saved) || !saved.every((id) => typeof id === 'string')) return [...defaults];

  const byId = new Map<string, T>();
  for (const item of catalog) if (!byId.has(item.id)) byId.set(item.id, item);

  const ids = [...new Set(saved as string[])].filter((id) => byId.has(id));
  const missingFixed = fixedIds.filter((id) => byId.has(id) && !ids.includes(id));
  return [...missingFixed, ...ids].map((id) => byId.get(id)!);
}
