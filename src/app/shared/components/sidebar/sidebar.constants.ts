/**
 * ──────────────────────────────────────────────────────────────────
 * SIDEBAR CONSTANTS
 * Quick actions, settings & UI-specific configuration.
 *
 * Module registry (MODULES) is now centralized in core/models/module.model.ts
 * Module navigation is centralized in core/models/module.models.NavigationItem.ts
 * ──────────────────────────────────────────────────────────────────
 */
import {
  Calendar,
  ShieldCheck,
  TrendingUp,
  CheckSquare,
  Send,
  Receipt,
  UserCircle,
  MessageSquare,
  UserPlus,
  ShoppingCart,
  BookOpen,
} from 'lucide-angular';
import { NavItem } from '../../../core/models/module.model';
import { moduleNavigation } from '../../../core/models/module.models.NavigationItem';
import { MODULES } from '../../../core/models/module.model';

// ── Re-export for backward compatibility ─────────────────────────
// MODULES is now defined in core/models/module.model.ts
export { MODULES };


// ── Quick Actions ────────────────────────────────────────────────
export const DEFAULT_QUICK_ACTIONS: NavItem[] = [
  {
    id: 'hcm/attendance',
    label: 'Dashboard',
    description: 'Monitor daily attendance logs and shift timings',
    icon: Calendar,
  },
  {
    id: 'approvals',
    label: 'Approvals',
    description: 'Review and approve pending requests',
    icon: ShieldCheck,
    badge: '4',
  },
  {
    id: 'performance',
    label: 'Performance',
    description: 'Track KPIs and employee efficiency metrics',
    icon: TrendingUp,
  },
  {
    id: 'todo',
    label: 'To-Do',
    description: 'Manage your tasks and priorities',
    icon: CheckSquare,
    badge: '12',
  },
];

export const FIXED_QUICK_ACTION_IDS = ['attendance', 'approvals'];

export const ALL_AVAILABLE_ACTIONS: NavItem[] = [
  { id: 'leaves', label: 'Apply Leave', description: 'Apply for leave', icon: Send },
  { id: 'payslips', label: 'Payslips', description: 'View salary slips', icon: Receipt },
  { id: 'directory', label: 'Directory', description: 'Employee search', icon: UserCircle },
  { id: 'ticket', label: 'IT Support', description: 'Raise a ticket', icon: MessageSquare },
  { id: 'visitors', label: 'Visitor Pass', description: 'Create visitor pass', icon: UserPlus },
  { id: 'expenses', label: 'Expenses', description: 'Claim expenses', icon: Receipt },
  {
    id: 'requisitions',
    label: 'Purchase Reqs',
    description: 'Raise purchase request',
    icon: ShoppingCart,
  },
  { id: 'help', label: 'Help Center', description: 'Access documentation', icon: BookOpen },
];

// ── Module Navigation Trees ──────────────────────────────────────
// NOTE: moduleNavigation is now imported from module.models.NavigationItem
// This keeps the navigation system centralized and modular — each module
// can be added or removed independently without affecting the rest of the system.
//
// To manage module navigation:
//   1. Edit src/app/core/models/module.models.NavigationItem.ts
//   2. Add/remove modules in the moduleNavigation registry
//   3. Changes automatically propagate here via import
