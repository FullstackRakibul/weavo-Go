/**
 * Tab identity: a tab IS its route path. The path is also the tab id, so two
 * ways of opening the same page (sidebar, Quick Access, search) end up on one tab.
 * Pure functions, kept free of Angular so they can be unit tested directly.
 */
import { ModuleId, Tab } from '../models/module.model';

/** Home's path, and therefore its id. */
export const HOME_TAB_ID = '/';

/** Id used for Home before tabs were keyed by path; still found in old saved tabs. */
export const LEGACY_HOME_TAB_ID = 'tab-home';

/**
 * Canonical form of a route path: leading "/", no query string or fragment,
 * no trailing "/", and no empty segments. "" and "/" are Home.
 */
export function normalizePath(raw: string): string {
  const withoutHash = raw.replace(/^#/, '');
  const pathOnly = withoutHash.split(/[?#]/, 1)[0];
  const segments = pathOnly.split('/').filter(Boolean);
  return '/' + segments.join('/');
}

/**
 * The path a tab opens: its own `path` when given, otherwise
 * `/<moduleId>/<id>` for a module page or `/<id>` for a page outside modules.
 */
export function tabPathFor(tab: { id?: string; path?: string; moduleId: ModuleId | null }): string {
  if (tab.path) return normalizePath(tab.path);
  if (!tab.id || tab.id === LEGACY_HOME_TAB_ID) return HOME_TAB_ID;
  return normalizePath(tab.moduleId ? `/${tab.moduleId}/${tab.id}` : `/${tab.id}`);
}

/**
 * The tab that owns a URL: the tab whose path equals the URL's path, otherwise
 * the tab with the longest path that is a parent of it (ends at a "/").
 * Home only matches "/" itself, never as a parent.
 */
export function findTabForUrl<T extends { id: string }>(tabs: readonly T[], url: string): T | undefined {
  const path = normalizePath(url);
  let best: T | undefined;
  for (const tab of tabs) {
    if (tab.id === path) return tab;
    if (tab.id !== HOME_TAB_ID && path.startsWith(tab.id + '/') && tab.id.length > (best?.id.length ?? 0)) {
      best = tab;
    }
  }
  return best;
}

/** Pages that moved: old path → where the page lives now. Applied to saved tabs. */
const MOVED_PAGES: Readonly<Record<string, { path: string; moduleId: ModuleId }>> = {
  '/todo': { path: '/projects/task-manager', moduleId: 'projects' },
};

/** A tab as it was saved in localStorage, from any earlier version. */
export interface SavedTab {
  id?: string;
  title?: string;
  description?: string;
  breadcrumbs?: string[];
  moduleId?: ModuleId | null;
  path?: string;
}

/**
 * Rebuild saved tabs with path ids. Ids come from the saved path (or from the
 * old id + module when no path was saved); later duplicates of a path are
 * dropped; Home is left to the caller, which always puts it first.
 * Also maps the saved active id onto the new ids.
 */
export function migrateSavedTabs(
  saved: unknown,
  savedActiveId: string | null,
): { tabs: Tab[]; activeId: string | null } {
  if (!Array.isArray(saved)) return { tabs: [], activeId: null };

  const tabs: Tab[] = [];
  const seen = new Set<string>([HOME_TAB_ID]);
  const idMap = new Map<string, string>([[LEGACY_HOME_TAB_ID, HOME_TAB_ID], [HOME_TAB_ID, HOME_TAB_ID]]);

  for (const entry of saved as SavedTab[]) {
    if (!entry || typeof entry !== 'object' || typeof entry.title !== 'string') continue;
    const savedPath = tabPathFor({ id: entry.id, path: entry.path, moduleId: entry.moduleId ?? null });
    const moved = MOVED_PAGES[savedPath];
    const path = moved?.path ?? savedPath;
    const moduleId = moved?.moduleId ?? entry.moduleId ?? null;
    if (entry.id) idMap.set(entry.id, path);
    idMap.set(savedPath, path);
    idMap.set(path, path);
    if (seen.has(path)) continue;
    seen.add(path);
    tabs.push({
      id: path,
      path,
      title: entry.title,
      description: entry.description,
      breadcrumbs: entry.breadcrumbs,
      moduleId,
    });
  }

  const activeId = savedActiveId ? (idMap.get(savedActiveId) ?? null) : null;
  return { tabs, activeId };
}
