/**
 * Central type definitions for the Module & Navigation system.
 * All module-related interfaces live here — consumed by the
 * ModuleRegistryService and every component that renders modules.
 */

import {
  Users,
  Shirt,
  Scissors,
  Factory,
  Package,
  Truck,
  ClipboardCheck,
  DollarSign,
  Timer,
  Ship,
  ShieldCheck,
  Settings,
  BarChart3,
  Target,
  FileText,
  Mail,
} from 'lucide-angular';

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
  | 'office_docs'
  | 'mail_console';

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

// ═══════════════════════════════════════════════════════════════════
// CENTRALIZED MODULE REGISTRY
// ═══════════════════════════════════════════════════════════════════
/**
 * Single source of truth for all modules in the system.
 * Each module is self-contained and can be enabled/disabled independently.
 *
 * To add a new module:
 *   1. Add its ModuleId to the ModuleId union type above
 *   2. Create a module entry below
 *   3. Add its navigation to module.models.NavigationItem.ts
 *
 * To remove a module:
 *   1. Delete its entry below
 *   2. Remove from ModuleId union
 *   3. Delete its navigation from module.models.NavigationItem.ts
 */
export const MODULES: Module[] = [
  {
    id: 'hcm',
    name: 'HUMAN CAPITAL MANAGEMENT',
    label: 'HCM',
    description: 'HR, Payroll & Attendance',
    icon: Users,
    routePath: '/hcm',
    order: 1,
    enabled: true,
    gradient: 'bg-gradient-to-br from-blue-500 to-blue-700',
  },
  {
    id: 'merchandising',
    name: 'MERCHANDISING',
    label: 'Merchandising',
    description: 'T&A, Costing & Orders',
    icon: Shirt,
    routePath: '/merchandising',
    order: 2,
    enabled: true,
    gradient: 'bg-gradient-to-br from-purple-500 to-purple-700',
  },
  {
    id: 'sample_development',
    name: 'SAMPLE DEVELOPMENT',
    label: 'Sample Development',
    description: 'Design, Tech Packs & Samples',
    icon: Scissors,
    routePath: '/sample_development',
    order: 3,
    enabled: true,
    gradient: 'bg-gradient-to-br from-pink-500 to-pink-700',
  },
  {
    id: 'production',
    name: 'APPAREL PRODUCTION',
    label: 'Production',
    description: 'Cutting, Sewing, Finishing',
    icon: Factory,
    routePath: '/production',
    order: 4,
    enabled: true,
    gradient: 'bg-gradient-to-br from-orange-500 to-orange-700',
  },
  {
    id: 'inventory',
    name: 'INVENTORY & STORE',
    label: 'Inventory',
    description: 'Fabrics, Trims & Accessories',
    icon: Package,
    routePath: '/inventory',
    order: 5,
    enabled: true,
    gradient: 'bg-gradient-to-br from-emerald-500 to-emerald-700',
  },
  {
    id: 'supply_chain',
    name: 'SUPPLY CHAIN',
    label: 'Supply Chain',
    description: 'Sourcing & Procurement',
    icon: Truck,
    routePath: '/supply_chain',
    order: 6,
    enabled: true,
    gradient: 'bg-gradient-to-br from-cyan-500 to-cyan-700',
  },
  {
    id: 'quality',
    name: 'QUALITY CONTROL',
    label: 'Quality',
    description: 'Inspections & Audits',
    icon: ClipboardCheck,
    routePath: '/quality',
    order: 7,
    enabled: true,
    gradient: 'bg-gradient-to-br from-red-500 to-red-700',
  },
  {
    id: 'finance',
    name: 'FINANCE & ACCOUNTING',
    label: 'Finance',
    description: 'GL, AP, AR & Budgeting',
    icon: DollarSign,
    routePath: '/finance',
    order: 8,
    enabled: true,
    gradient: 'bg-gradient-to-br from-green-500 to-green-700',
  },
  {
    id: 'ie',
    name: 'INDUSTRIAL ENGINEERING',
    label: 'IE',
    description: 'Time Study & Line Balancing',
    icon: Timer,
    routePath: '/ie',
    order: 9,
    enabled: true,
    gradient: 'bg-gradient-to-br from-amber-500 to-amber-700',
  },
  {
    id: 'sales',
    name: 'COMMERCIAL & SHIPPING',
    label: 'Commercial',
    description: 'Export, Import & Documentation',
    icon: Ship,
    routePath: '/sales',
    order: 10,
    enabled: true,
    gradient: 'bg-gradient-to-br from-indigo-500 to-indigo-700',
  },
  {
    id: 'compliance',
    name: 'COMPLIANCE',
    label: 'Compliance',
    description: 'Social & Technical Audits',
    icon: ShieldCheck,
    routePath: '/compliance',
    order: 11,
    enabled: true,
    gradient: 'bg-gradient-to-br from-teal-500 to-teal-700',
  },
  {
    id: 'mis',
    name: 'MANAGEMENT COCKPIT',
    label: 'MIS',
    description: 'Executive Dashboards & Reports',
    icon: BarChart3,
    routePath: '/mis',
    order: 12,
    enabled: true,
    gradient: 'bg-gradient-to-br from-violet-500 to-violet-700',
  },
  {
    id: 'projects',
    name: 'PROJECTS',
    label: 'Projects',
    description: 'Project Tracking & Planning',
    icon: Target,
    routePath: '/projects',
    order: 13,
    enabled: true,
    gradient: 'bg-gradient-to-br from-rose-500 to-rose-700',
  },
  {
    id: 'office_docs',
    name: 'OFFICE DOCUMENTS',
    label: 'Office Docs',
    description: 'Document Management & Sharing',
    icon: FileText,
    routePath: '/office_docs',
    order: 14,
    enabled: true,
    gradient: 'bg-gradient-to-br from-sky-500 to-sky-700',
  },
  {
    id: 'administration',
    name: 'ADMINISTRATION',
    label: 'Administration',
    description: 'System Settings & User Management',
    icon: Settings,
    routePath: '/administration',
    order: 15,
    enabled: true,
    gradient: 'bg-gradient-to-br from-slate-500 to-slate-700',
  },
  {
    id: 'mail_console',
    name: 'MAIL CONSOLE',
    label: 'Mail Console',
    description: 'Mail Clients, Templates & Mailing API',
    icon: Mail,
    routePath: '/mail_console',
    order: 16,
    enabled: true,
    gradient: 'bg-gradient-to-br from-fuchsia-500 to-fuchsia-700',
  },
];
