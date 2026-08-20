/**
 * ──────────────────────────────────────────────────────────────────
 * SIDEBAR CONSTANTS
 * Quick actions, settings & UI-specific configuration.
 *
 * Module registry (MODULES) is now centralized in core/models/module.model.ts
 * Module navigation is centralized in core/models/module.models.NavigationItem.ts
 * ──────────────────────────────────────────────────────────────────
 */
import { NavItem } from '../../../core/models/module.model';
import { MODULES } from '../../../core/models/module.model';
import { MOCK_QUICK_ACTIONS, MOCK_AVAILABLE_ACTIONS } from '../../mocks/quick-actions.mock';

// ── Re-export for backward compatibility ─────────────────────────
// MODULES is now defined in core/models/module.model.ts
export { MODULES };


// ── Quick Actions ────────────────────────────────────────────────
// Static mock data lives in shared/mocks/quick-actions.mock.ts
export const DEFAULT_QUICK_ACTIONS: NavItem[] = MOCK_QUICK_ACTIONS;

export const FIXED_QUICK_ACTION_IDS = ['attendance', 'approvals'];

export const ALL_AVAILABLE_ACTIONS: NavItem[] = MOCK_AVAILABLE_ACTIONS;

// ── Module Navigation Trees ──────────────────────────────────────
// NOTE: moduleNavigation is now imported from module.models.NavigationItem
// This keeps the navigation system centralized and modular — each module
// can be added or removed independently without affecting the rest of the system.
//
// To manage module navigation:
//   1. Edit src/app/core/models/module.models.NavigationItem.ts
//   2. Add/remove modules in the moduleNavigation registry
//   3. Changes automatically propagate here via import
