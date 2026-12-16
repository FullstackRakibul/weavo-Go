/**
 * ──────────────────────────────────────────────────────────────────
 * SIDEBAR CONSTANTS
 * Quick actions, settings & UI-specific configuration.
 *
 * Module registry (MODULES) is now centralized in core/models/module.model.ts
 * Module navigation is centralized in core/models/module.models.NavigationItem.ts
 * ──────────────────────────────────────────────────────────────────
 */
import { QuickAction } from '../../../core/models/quick-action.model';
import { MODULES } from '../../../core/models/module.model';
import { MOCK_QUICK_ACTIONS, MOCK_AVAILABLE_ACTIONS } from '../../mocks/quick-actions.mock';

// ── Re-export for backward compatibility ─────────────────────────
// MODULES is now defined in core/models/module.model.ts
export { MODULES };


// ── Quick Actions ────────────────────────────────────────────────
// Static mock data lives in shared/mocks/quick-actions.mock.ts
export const DEFAULT_QUICK_ACTIONS: QuickAction[] = MOCK_QUICK_ACTIONS;

/** Shortcut ids that cannot be removed (ids from MOCK_QUICK_ACTIONS). */
export const FIXED_QUICK_ACTION_IDS: readonly string[] = ['hcm/attendance', 'approvals'];

export const ALL_AVAILABLE_ACTIONS: QuickAction[] = MOCK_AVAILABLE_ACTIONS;

/** Paths of shortcuts that have no page yet; they show the placeholder. */
export const UNDER_DEVELOPMENT_PATHS: ReadonlySet<string> = new Set(
  [...DEFAULT_QUICK_ACTIONS, ...ALL_AVAILABLE_ACTIONS].filter((a) => a.underDevelopment).map((a) => a.path),
);

/** localStorage key for the user's shortcut ids, in their order. */
export const QUICK_ACCESS_STORAGE_KEY = 'weavo_quick_access';

// ── Module Navigation Trees ──────────────────────────────────────
// NOTE: moduleNavigation is now imported from module.models.NavigationItem
// This keeps the navigation system centralized and modular — each module
// can be added or removed independently without affecting the rest of the system.
//
// To manage module navigation:
//   1. Edit src/app/core/models/module.models.NavigationItem.ts
//   2. Add/remove modules in the moduleNavigation registry
//   3. Changes automatically propagate here via import
