/**
 * Central type definitions for the Module & Navigation system.
 * All module-related interfaces live here — consumed by the
 * ModuleRegistryService and every component that renders modules.
 */

// ── Module Identifiers ───────────────────────────────────────────
export type ModuleId =
  | 'hcm'
  | 'merchandising'
  | 'sample_development'
  | 'production'
  | 'inventory'
  | 'supply_chain'
  | 'quality'
  | 'finance'
  | 'ie'
  | 'sales'
  | 'compliance'
  | 'administration'
  | 'projects'
  | 'mis'
  | 'office_docs';

// ── Module Definition ────────────────────────────────────────────
export interface Module {
  /** Unique identifier matching the ModuleId union */
  id: ModuleId;
  /** Full display name (e.g. "HUMAN CAPITAL MANAGEMENT") */
  name: string;
  /** Short label (e.g. "HCM") */
  label: string;
  /** Brief description shown in launcher / sidebar */
  description: string;
  /** Lucide icon reference */
  icon: LucideIconType;
  /** Base route path — defaults to `/<id>` */
  routePath: string;
  /** Sorting order for display (lower = first) */
  order: number;
  /** Whether the module is enabled (can be toggled for permissions) */
  enabled: boolean;
  /** TailwindCSS gradient class for the module badge */
  gradient: string;
  /** Optional required permissions to access this module */
  permissions?: string[];
}

// ── Navigation Item ──────────────────────────────────────────────
export interface NavItem {
  id: string;
  label: string;
  description?: string;
  icon: LucideIconType;
  children?: NavItem[];
  badge?: string;
  color?: string;
  /** Optional route fragment appended to the module's base route */
  route?: string;
}

// ── Tab ──────────────────────────────────────────────────────────
export interface Tab {
  id: string;
  title: string;
  description?: string;
  icon?: LucideIconType;
  breadcrumbs?: string[];
  breadcrumbIcons?: LucideIconType[];
  moduleId: ModuleId | null;
  path?: string;
}

// ── Utility Type ─────────────────────────────────────────────────
/**
 * Lucide icon references are opaque objects; we alias `any` here
 * to avoid leaking lucide internals everywhere while keeping the
 * type explicit in intent.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type LucideIconType = any;
