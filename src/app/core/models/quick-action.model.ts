import { ModuleId, NavItem } from './module.model';

/** A Quick Access shortcut: a nav item plus the page it opens. */
export interface QuickAction extends NavItem {
  /** Route path the shortcut opens; also the id of its tab. */
  path: string;
  /** Module that owns the page, so its tab joins that module's group; null for standalone pages. */
  moduleId: ModuleId | null;
  /** No page yet: app.routes.ts gives the path the "Under Development" placeholder. */
  underDevelopment?: boolean;
}
