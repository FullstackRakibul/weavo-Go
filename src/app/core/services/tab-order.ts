import { Tab } from '../models/module.model';

/**
 * Insert a new tab after the last tab of the same module, so a module's tabs
 * stay together and closing one moves to a neighbour in the same group.
 * Tabs without a module, or of a module with no open tab, go at the end.
 */
export function insertTabByModule(tabs: readonly Tab[], tab: Tab): Tab[] {
  const lastOfModule = tab.moduleId ? tabs.map((t) => t.moduleId).lastIndexOf(tab.moduleId) : -1;
  if (lastOfModule < 0) return [...tabs, tab];
  return [...tabs.slice(0, lastOfModule + 1), tab, ...tabs.slice(lastOfModule + 1)];
}
