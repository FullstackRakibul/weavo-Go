/**
 * ══════════════════════════════════════════════════════════════════
 * CENTRALIZED MODULE NAVIGATION REGISTRY
 *
 * This file is the single source of truth for all module navigation.
 * Each module's navigation is self-contained and can be added/removed
 * without affecting the rest of the system (microservice pattern).
 *
 * Structure:
 *   - Each module has its own navigation definition below
 *   - All definitions are collected in the moduleNavigation registry
 *   - If a module is removed, simply delete its section
 * ══════════════════════════════════════════════════════════════════
 */

import { NavItem, ModuleId } from './module.model';
import {
  BookOpen,
  Users,
  UserCircle,
  TrendingUp,
  UserPlus,
  UserMinus,
  DollarSign,
  Wallet,
  FileText,
  Receipt,
  Clock,
  ClipboardList,
  Calendar,
  FileCheck,
  ShoppingCart,
  Calculator,
  Layers,
  Tag,
  Package,
  Palette,
  Ruler,
  Scissors,
  CheckSquare,
  BarChart3,
  Factory,
  Activity,
  Box,
  Boxes,
  ArrowRightLeft,
  PackagePlus,
  PackageMinus,
  FileInput,
  Truck,
  MapPin,
  ClipboardCheck,
  BadgeCheck,
  AlertTriangle,
  FileSpreadsheet,
  ShieldCheck,
  Database,
  Scale,
  CreditCard,
  Timer,
  Target,
  BarChart2,
  Award,
  Ship,
  Anchor,
  Globe,
  Settings,
  PieChart,
  Copy,
  BuildingIcon,
  FactoryIcon,
  LayoutDashboard,
  Cpu,
  HardDrive,
  Map,
} from 'lucide-angular';

// ═══════════════════════════════════════════════════════════════════
// HCM MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const hcmNavigation: NavItem[] = [
  {
    id: 'hcm-overview',
    label: 'Overview & Features',
    description: 'Key features and module capabilities',
    icon: BookOpen,
  },
  {
    id: 'workforce',
    label: 'Workforce',
    icon: Users,
    children: [
      {
        id: 'employees',
        label: 'Employee Database',
        description: 'Centralized employee records and history',
        icon: UserCircle,
      },
      {
        id: 'performance',
        label: 'Performance',
        description: 'Track KPIs and employee efficiency metrics',
        icon: TrendingUp,
      },
      {
        id: 'onboarding',
        label: 'Onboarding',
        description: 'New hire processing and documentation',
        icon: UserPlus,
      },
      {
        id: 'exit-mgmt',
        label: 'Exit Management',
        description: 'Resignation and clearance workflow',
        icon: UserMinus,
      },
    ],
  },
  {
    id: 'payroll',
    label: 'Payroll & Benefits',
    icon: DollarSign,
    children: [
      {
        id: 'salary',
        label: 'Salary Processing',
        description: 'Monthly salary calculation and disbursement',
        icon: Wallet,
      },
      {
        id: 'loans',
        label: 'Loans & Advances',
        description: 'Employee loan requests and tracking',
        icon: FileText,
      },
      {
        id: 'tax',
        label: 'Taxation',
        description: 'Tax deductions and reporting',
        icon: Receipt,
      },
    ],
  },
  {
    id: 'attendance-leave',
    label: 'Time & Attendance',
    icon: Clock,
    children: [
      {
        id: 'attendance',
        label: 'Daily Attendance',
        description: 'Daily punch records and exceptions',
        icon: ClipboardList,
      },
      {
        id: 'shifts',
        label: 'Shift Roster',
        description: 'Shift scheduling and planning',
        icon: Calendar,
      },
      {
        id: 'leaves',
        label: 'Leave Management',
        description: 'Leave applications and balances',
        icon: FileCheck,
      },
    ],
  }
];

// ═══════════════════════════════════════════════════════════════════
// MERCHANDISING MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const merchandisingNavigation: NavItem[] = [
  {
    id: 'merch-overview',
    label: 'Overview & Features',
    description: 'Merchandising module capabilities',
    icon: BookOpen,
  },
  {
    id: 'orders',
    label: 'Order Management',
    icon: ShoppingCart,
    children: [
      {
        id: 'buyer-orders',
        label: 'Buyer Orders',
        description: 'Purchase order tracking',
        icon: FileText,
      },
      {
        id: 'order-costing',
        label: 'Order Costing',
        description: 'Cost breakdown and analysis',
        icon: Calculator,
      },
      {
        id: 'tna',
        label: 'Time & Action',
        description: 'T&A calendar and milestone tracking',
        icon: Calendar,
      },
    ],
  },
  {
    id: 'bom',
    label: 'Bill of Materials',
    icon: ClipboardList,
    children: [
      {
        id: 'fabric-bom',
        label: 'Fabric BOM',
        description: 'Fabric consumption and booking',
        icon: Layers,
      },
      {
        id: 'trims-bom',
        label: 'Trims BOM',
        description: 'Trims and accessories booking',
        icon: Tag,
      },
      {
        id: 'packing-bom',
        label: 'Packing BOM',
        description: 'Packing materials and specs',
        icon: Package,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// SAMPLE DEVELOPMENT MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const sampleDevelopmentNavigation: NavItem[] = [
  {
    id: 'sample-overview',
    label: 'Overview & Features',
    description: 'Sample development capabilities',
    icon: BookOpen,
  },
  {
    id: 'design',
    label: 'Design Studio',
    icon: Palette,
    children: [
      {
        id: 'tech-pack',
        label: 'Tech Pack',
        description: 'Technical specifications and details',
        icon: FileText,
      },
      {
        id: 'patterns',
        label: 'Patterns',
        description: 'Pattern making and grading',
        icon: Ruler,
      },
      {
        id: 'colorways',
        label: 'Colorways',
        description: 'Color management and approvals',
        icon: Palette,
      },
    ],
  },
  {
    id: 'samples',
    label: 'Sample Tracking',
    icon: Scissors,
    children: [
      {
        id: 'proto',
        label: 'Proto Samples',
        description: 'Prototype sample tracking',
        icon: Layers,
      },
      {
        id: 'fit',
        label: 'Fit Samples',
        description: 'Fit and sizing samples',
        icon: Ruler,
      },
      {
        id: 'pp-sample',
        label: 'PP Samples',
        description: 'Pre-production sample tracking',
        icon: CheckSquare,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// PRODUCTION MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const productionNavigation: NavItem[] = [
  {
    id: 'prod-overview',
    label: 'Overview & Features',
    description: 'Production module capabilities',
    icon: BookOpen,
  },
  {
    id: 'planning',
    label: 'Production Planning',
    icon: Calendar,
    children: [
      {
        id: 'capacity',
        label: 'Capacity Planning',
        description: 'Line capacity and allocation',
        icon: BarChart3,
      },
      {
        id: 'scheduling',
        label: 'Scheduling',
        description: 'Production schedule management',
        icon: Calendar,
      },
      {
        id: 'work-order',
        label: 'Work Orders',
        description: 'Work order creation and tracking',
        icon: FileText,
      },
    ],
  },
  {
    id: 'shop-floor',
    label: 'Shop Floor',
    icon: Factory,
    children: [
      {
        id: 'cutting',
        label: 'Cutting',
        description: 'Cutting room operations and tracking',
        icon: Scissors,
      },
      {
        id: 'sewing',
        label: 'Sewing',
        description: 'Sewing line management and output',
        icon: Activity,
      },
      {
        id: 'finishing',
        label: 'Finishing',
        description: 'Finishing, packing, and dispatch',
        icon: Package,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// INVENTORY MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const inventoryNavigation: NavItem[] = [
  {
    id: 'inv-overview',
    label: 'Overview & Features',
    description: 'Inventory module capabilities',
    icon: BookOpen,
  },
  {
    id: 'stock',
    label: 'Stock Management',
    icon: Package,
    children: [
      {
        id: 'fabric-stock',
        label: 'Fabric Store',
        description: 'Fabric inventory and movements',
        icon: Layers,
      },
      {
        id: 'trims-stock',
        label: 'Trims Store',
        description: 'Trims and accessories inventory',
        icon: Boxes,
      },
      {
        id: 'finished-goods',
        label: 'Finished Goods',
        description: 'Finished goods warehouse',
        icon: Box,
      },
    ],
  },
  {
    id: 'movements',
    label: 'Stock Movements',
    icon: ArrowRightLeft,
    children: [
      {
        id: 'grn',
        label: 'Goods Receipt',
        description: 'Goods receipt notes',
        icon: PackagePlus,
      },
      {
        id: 'issue',
        label: 'Issues',
        description: 'Material issue and consumption',
        icon: PackageMinus,
      },
      {
        id: 'transfer',
        label: 'Transfers',
        description: 'Inter-store transfers',
        icon: ArrowRightLeft,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// SUPPLY CHAIN MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const supplyChainNavigation: NavItem[] = [
  {
    id: 'sc-overview',
    label: 'Overview & Features',
    description: 'Supply chain capabilities',
    icon: BookOpen,
  },
  {
    id: 'procurement',
    label: 'Procurement',
    icon: ShoppingCart,
    children: [
      {
        id: 'purchase-req',
        label: 'Purchase Requisitions',
        description: 'Material requests and approvals',
        icon: FileInput,
      },
      {
        id: 'purchase-order',
        label: 'Purchase Orders',
        description: 'PO creation and tracking',
        icon: FileText,
      },
      {
        id: 'vendor-mgmt',
        label: 'Vendor Management',
        description: 'Supplier database and ratings',
        icon: Users,
      },
    ],
  },
  {
    id: 'logistics',
    label: 'Logistics',
    icon: Truck,
    children: [
      {
        id: 'shipment-track',
        label: 'Shipment Tracking',
        description: 'Inbound/outbound shipment tracking',
        icon: MapPin,
      },
      {
        id: 'delivery',
        label: 'Delivery Schedule',
        description: 'Delivery planning and ETAs',
        icon: Calendar,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// QUALITY MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const qualityNavigation: NavItem[] = [
  {
    id: 'qc-overview',
    label: 'Overview & Features',
    description: 'Quality control capabilities',
    icon: BookOpen,
  },
  {
    id: 'inspections',
    label: 'Inspections',
    icon: ClipboardCheck,
    children: [
      {
        id: 'fabric-insp',
        label: 'Fabric Inspection',
        description: '4-point inspection system',
        icon: Layers,
      },
      {
        id: 'inline-insp',
        label: 'Inline Inspection',
        description: 'In-process quality checks',
        icon: Activity,
      },
      {
        id: 'final-insp',
        label: 'Final Inspection',
        description: 'AQL-based final inspection',
        icon: BadgeCheck,
      },
    ],
  },
  {
    id: 'compliance-qc',
    label: 'Compliance & Audits',
    icon: ShieldCheck,
    children: [
      {
        id: 'test-reports',
        label: 'Test Reports',
        description: 'Lab test results and tracking',
        icon: FileSpreadsheet,
      },
      {
        id: 'defect-track',
        label: 'Defect Tracking',
        description: 'Defect analysis and trending',
        icon: AlertTriangle,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// FINANCE MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const financeNavigation: NavItem[] = [
  {
    id: 'fin-overview',
    label: 'Overview & Features',
    description: 'Finance module capabilities',
    icon: BookOpen,
  },
  {
    id: 'general-ledger',
    label: 'General Ledger',
    icon: BookOpen,
    children: [
      {
        id: 'chart-accounts',
        label: 'Chart of Accounts',
        description: 'Account structure and setup',
        icon: Database,
      },
      {
        id: 'journal',
        label: 'Journal Entries',
        description: 'Manual and auto journal entries',
        icon: FileText,
      },
      {
        id: 'trial-balance',
        label: 'Trial Balance',
        description: 'Period-end trial balance',
        icon: Scale,
      },
    ],
  },
  {
    id: 'payables',
    label: 'Accounts Payable',
    icon: CreditCard,
    children: [
      {
        id: 'vendor-bills',
        label: 'Vendor Bills',
        description: 'Bill processing and matching',
        icon: Receipt,
      },
      {
        id: 'payments',
        label: 'Payments',
        description: 'Payment processing and scheduling',
        icon: DollarSign,
      },
    ],
  },
  {
    id: 'receivables',
    label: 'Accounts Receivable',
    icon: Wallet,
    children: [
      {
        id: 'invoicing',
        label: 'Invoicing',
        description: 'Customer invoice management',
        icon: FileText,
      },
      {
        id: 'collections',
        label: 'Collections',
        description: 'Payment collection and aging',
        icon: DollarSign,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// IE (INDUSTRIAL ENGINEERING) MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const ieNavigation: NavItem[] = [
  {
    id: 'ie-overview',
    label: 'Overview & Features',
    description: 'IE module capabilities',
    icon: BookOpen,
  },
  {
    id: 'time-study',
    label: 'Time Study',
    icon: Timer,
    children: [
      {
        id: 'sam-analysis',
        label: 'SAM Analysis',
        description: 'Standard allowed minutes',
        icon: Clock,
      },
      {
        id: 'method-study',
        label: 'Method Study',
        description: 'Operation method analysis',
        icon: Target,
      },
      {
        id: 'line-balancing',
        label: 'Line Balancing',
        description: 'Line efficiency optimization',
        icon: BarChart2,
      },
    ],
  },
  {
    id: 'efficiency',
    label: 'Efficiency Tracking',
    icon: TrendingUp,
    children: [
      {
        id: 'daily-efficiency',
        label: 'Daily Efficiency',
        description: 'Daily output and efficiency',
        icon: BarChart3,
      },
      {
        id: 'operator-skill',
        label: 'Operator Skills',
        description: 'Multi-skill matrix and assessment',
        icon: Award,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// SALES (COMMERCIAL) MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const salesNavigation: NavItem[] = [
  {
    id: 'sales-overview',
    label: 'Overview & Features',
    description: 'Commercial module capabilities',
    icon: BookOpen,
  },
  {
    id: 'export',
    label: 'Export Documentation',
    icon: Ship,
    children: [
      {
        id: 'lc-mgmt',
        label: 'LC Management',
        description: 'Letter of credit processing',
        icon: FileText,
      },
      {
        id: 'commercial-inv',
        label: 'Commercial Invoice',
        description: 'Export invoice preparation',
        icon: Receipt,
      },
      {
        id: 'packing-list',
        label: 'Packing List',
        description: 'Shipment packing details',
        icon: ClipboardList,
      },
    ],
  },
  {
    id: 'shipping',
    label: 'Shipping',
    icon: Truck,
    children: [
      {
        id: 'booking',
        label: 'Booking',
        description: 'Container and vessel booking',
        icon: Anchor,
      },
      {
        id: 'bill-lading',
        label: 'Bill of Lading',
        description: 'B/L preparation and tracking',
        icon: FileText,
      },
      {
        id: 'tracking',
        label: 'Shipment Tracking',
        description: 'Real-time shipment monitoring',
        icon: Globe,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// COMPLIANCE MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const complianceNavigation: NavItem[] = [
  {
    id: 'comp-overview',
    label: 'Overview & Features',
    description: 'Compliance module capabilities',
    icon: BookOpen,
  },
  {
    id: 'social',
    label: 'Social Compliance',
    icon: Users,
    children: [
      {
        id: 'audit-schedule',
        label: 'Audit Schedule',
        description: 'Social audit planning',
        icon: Calendar,
      },
      {
        id: 'cap-mgmt',
        label: 'CAP Management',
        description: 'Corrective action plans',
        icon: ClipboardCheck,
      },
      {
        id: 'cert-tracker',
        label: 'Certifications',
        description: 'Certificate tracking and renewal',
        icon: BadgeCheck,
      },
    ],
  },
  {
    id: 'technical',
    label: 'Technical Compliance',
    icon: ShieldCheck,
    children: [
      {
        id: 'building-safety',
        label: 'Building Safety',
        description: 'Structural and fire safety',
        icon: AlertTriangle,
      },
      {
        id: 'env-compliance',
        label: 'Environmental',
        description: 'ETP and environmental audits',
        icon: Globe,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// ADMINISTRATION MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const administrationNavigation: NavItem[] = [
  {
    id: 'overview-stats',
    label: 'Overview & Features',
    description: 'Administration capabilities',
    icon: BookOpen,
  },
  {
    id: 'users',
    label: 'User Management',
    icon: Users,
    children: [
      {
        id: 'user-mgmt',
        label: 'User Accounts',
        description: 'Account creation and management',
        icon: UserCircle,
      },
      {
        id: 'role-perms',
        label: 'Roles & Permissions',
        description: 'Role-based access control',
        icon: ShieldCheck,
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    icon: Settings,
    children: [
      {
        id: 'status',
        label: 'Status',
        description: 'System-wide settings',
        icon: Settings,
      },
      {
        id: 'audit-logs',
        label: 'Audit Logs',
        description: 'System activity tracking',
        icon: FileText,
      },
      {
        id: 'backup',
        label: 'Backup & Restore',
        description: 'Data backup management',
        icon: Database,
      },
    ],
  },
  {
    id: 'hierarchy-units',
    label: 'Hierarchy',
    description: 'Hierarchy',
    icon: BuildingIcon,
    children: [
      {
        id: 'company-business-unit',
        label: 'Company Business Unit',
        description: 'Company Business Unit',
        icon: FactoryIcon,
      },
      {
        id: 'positions',
        label: 'Positions',
        description: 'Positions',
        icon: Layers,
      },
    ]
  }
];

// ═══════════════════════════════════════════════════════════════════
// MIS (MANAGEMENT INFORMATION SYSTEM) MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const misNavigation: NavItem[] = [
  {
    id: 'mis-overview',
    label: 'Overview & Features',
    description: 'MIS module capabilities',
    icon: BookOpen,
  },
  {
    id: 'dashboards',
    label: 'Executive Dashboards',
    icon: PieChart,
    children: [
      {
        id: 'kpi-dashboard',
        label: 'KPI Dashboard',
        description: 'Key performance indicators',
        icon: Target,
      },
      {
        id: 'prod-dashboard',
        label: 'Production Dashboard',
        description: 'Real-time production metrics',
        icon: BarChart3,
      },
      {
        id: 'finance-dashboard',
        label: 'Finance Dashboard',
        description: 'Financial overview and trends',
        icon: DollarSign,
      },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: FileSpreadsheet,
    children: [
      {
        id: 'custom-reports',
        label: 'Custom Reports',
        description: 'Build and schedule custom reports',
        icon: FileText,
      },
      {
        id: 'export-reports',
        label: 'Export Reports',
        description: 'Export data in various formats',
        icon: Copy,
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// PROJECTS MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const projectsNavigation: NavItem[] = [
  {
    id: 'projects-overview',
    label: 'Overview & Features',
    description: 'Projects module capabilities',
    icon: BookOpen,
  },
  {
    id: 'project-dashboard',
    label: 'Project Dashboard',
    description: 'Project overview and metrics',
    icon: BarChart3,
  },
  {
    id: 'project-list',
    label: 'Project List',
    description: 'List of all projects',
    icon: FileText,
  },
  {
    id: 'project-details',
    label: 'Project Details',
    description: 'Detailed project information',
    icon: FileText,
  },
];

// ═══════════════════════════════════════════════════════════════════
// OFFICE DOCS MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const officeDocsNavigation: NavItem[] = [
  {
    id: 'office-docs-overview',
    label: 'Overview & Features',
    description: 'Office Docs module capabilities',
    icon: BookOpen,
  },
  {
    id: 'document-management',
    label: 'Document Management',
    description: 'Document storage and management',
    icon: FileText,
  },
  {
    id: 'document-versioning',
    label: 'Document Versioning',
    description: 'Document version control',
    icon: FileText,
  },
  {
    id: 'document-sharing',
    label: 'Document Sharing',
    description: 'Document sharing and collaboration',
    icon: FileText,
  },
];

// ═══════════════════════════════════════════════════════════════════
// PIPILIKA (ATTENDANCE & LEAVE) MODULE NAVIGATION
// ═══════════════════════════════════════════════════════════════════
const pipilikaNavigation: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Clock in/out and today’s workforce status',
    icon: LayoutDashboard,
  },
  {
    id: 'office-metric',
    label: 'Office Metric',
    description: 'Attendance & leave office metrics',
    icon: Activity,
    children: [
      {
        id: 'attendance',
        label: 'My Attendance',
        description: 'Monthly attendance sheet, shifts & team availability',
        icon: Clock,
      },
      {
        id: 'leave',
        label: 'Leave Management',
        description: 'Leave requests and applications',
        icon: FileCheck,
      },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    description: 'Area-level attendance metrics',
    icon: Map,
    children: [
      {
        id: 'area-dashboard',
        label: 'Dashboard',
        description: 'Area metrics overview',
        icon: LayoutDashboard,
      },
      {
        id: 'areas',
        label: 'Areas',
        description: 'Manage and browse areas',
        icon: MapPin,
      },
    ],
  },
  {
    id: 'metric-device',
    label: 'Metric Device',
    description: 'Attendance device metrics',
    icon: Cpu,
    children: [
      {
        id: 'device-dashboard',
        label: 'Dashboard',
        description: 'Device metrics overview',
        icon: LayoutDashboard,
      },
      {
        id: 'device-list',
        label: 'Device List',
        description: 'Registered attendance devices',
        icon: HardDrive,
      },
    ],
  },
  {
    id: 'history',
    label: 'Attendance History',
    description: 'Historical attendance transactions and exports',
    icon: ClipboardList,
  },
  {
    id: 'admin',
    label: 'Administration',
    description: 'Manual punch corrections and bulk export',
    icon: Settings,
  },
];

// ═══════════════════════════════════════════════════════════════════
// CENTRALIZED MODULE NAVIGATION REGISTRY
// ═══════════════════════════════════════════════════════════════════
/**
 * Central registry of all module navigations.
 *
 * To add a new module:
 *   1. Define its navigation array above (e.g., `const myModuleNavigation: NavItem[]`)
 *   2. Add it to this registry with matching ModuleId
 *
 * To remove a module:
 *   1. Delete its navigation definition above
 *   2. Remove it from this registry
 *   3. No other changes needed — the system will handle it gracefully
 *
 * This ensures each module is self-contained and removal doesn't break the system.
 */
export const moduleNavigation: Record<ModuleId, NavItem[]> = {
  hcm: hcmNavigation,
  merchandising: merchandisingNavigation,
  sample_development: sampleDevelopmentNavigation,
  production: productionNavigation,
  inventory: inventoryNavigation,
  supply_chain: supplyChainNavigation,
  quality: qualityNavigation,
  finance: financeNavigation,
  ie: ieNavigation,
  sales: salesNavigation,
  compliance: complianceNavigation,
  administration: administrationNavigation,
  mis: misNavigation,
  projects: projectsNavigation,
  office_docs: officeDocsNavigation,
  pipilika: pipilikaNavigation,
};

/**
 * Helper: Get navigation for a specific module
 * Returns empty array if module not found (graceful degradation)
 */
export function getModuleNavigation(moduleId: ModuleId): NavItem[] {
  return moduleNavigation[moduleId] ?? [];
}

/**
 * Helper: Check if a module has navigation defined
 * Useful for conditional UI rendering
 */
export function hasModuleNavigation(moduleId: ModuleId): boolean {
  return moduleId in moduleNavigation;
}
