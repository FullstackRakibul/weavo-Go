/**
 * Pure helpers for the tab strip and the tab list.
 * Kept free of Angular so they can be unit tested directly.
 */
import { ModuleId, Tab } from '../../../core/models/module.model';

export type TabSegment =
  | { kind: 'tab'; tab: Tab }
  | { kind: 'group'; moduleId: ModuleId; tabs: Tab[] };

/**
 * Build the strip: tabs with the same module stand together in one group,
 * placed where that module's first tab is. Tabs without a module stay loose.
 */
export function buildTabSegments(tabs: readonly Tab[]): TabSegment[] {
  const segments: TabSegment[] = [];
  const groups = new Map<ModuleId, Tab[]>();
  for (const tab of tabs) {
    if (!tab.moduleId) {
      segments.push({ kind: 'tab', tab });
      continue;
    }
    const group = groups.get(tab.moduleId);
    if (group) {
      group.push(tab);
    } else {
      const created = [tab];
      groups.set(tab.moduleId, created);
      segments.push({ kind: 'group', moduleId: tab.moduleId, tabs: created });
    }
  }
  return segments;
}

export interface TabListSection {
  /** null for tabs without a module; they come first. */
  moduleId: ModuleId | null;
  title: string;
  tabs: Tab[];
}

/**
 * Sections of the tab list: loose tabs first, then one per module in strip order.
 * A query matches tab titles and module names; a module-name match keeps all
 * of that module's tabs.
 */
export function buildTabListSections(
  tabs: readonly Tab[],
  moduleName: (id: ModuleId) => string,
  rawQuery: string,
): TabListSection[] {
  const query = rawQuery.trim().toLowerCase();
  const loose: Tab[] = [];
  const sections: TabListSection[] = [];

  for (const segment of buildTabSegments(tabs)) {
    if (segment.kind === 'tab') {
      if (!query || segment.tab.title.toLowerCase().includes(query)) loose.push(segment.tab);
      continue;
    }
    const title = moduleName(segment.moduleId);
    const matched =
      !query || title.toLowerCase().includes(query)
        ? segment.tabs
        : segment.tabs.filter((t) => t.title.toLowerCase().includes(query));
    if (matched.length) sections.push({ moduleId: segment.moduleId, title, tabs: matched });
  }

  return loose.length ? [{ moduleId: null, title: '', tabs: loose }, ...sections] : sections;
}
