import {
    Users, Shirt, Scissors, Factory, Package, Truck, ClipboardCheck, DollarSign,
    Timer, Ship, ShieldCheck, Settings, BarChart3, Calendar, TrendingUp, CheckSquare,
    Send, Receipt, UserCircle, MessageSquare, UserPlus, ShoppingCart, BookOpen,
    UserMinus, Wallet, FileText, Clock, ClipboardList, FileCheck,
    Layers, Palette, Ruler, FileInput, Activity, Tag, Percent,
    PackagePlus, PackageMinus, BarChart2, Boxes, MapPin, ArrowRightLeft,
    Target, Award, Briefcase, CreditCard, Scale, Globe, BadgeCheck,
    AlertTriangle, FileSpreadsheet, Box, Database, PieChart, Gift,
    UserCheck, Calculator, Copy, ShoppingBag, Anchor
} from 'lucide-angular';
import { Module, NavItem, ModuleId } from './sidebar.types';

// ── Module Registry ──────────────────────────────────────────────
export const MODULES: Module[] = [
    { id: 'hcm', name: 'HUMAN CAPITAL MANAGEMENT', label: 'HCM', description: 'HR, Payroll & Attendance', icon: Users },
    { id: 'merchandising', name: 'MERCHANDISING', label: 'Merchandising', description: 'T&A, Costing & Orders', icon: Shirt },
    { id: 'sample_development', name: 'SAMPLE DEVELOPMENT', label: 'Sample Development', description: 'Design, Tech Packs & Samples', icon: Scissors },
    { id: 'production', name: 'APPAREL PRODUCTION', label: 'Production', description: 'Cutting, Sewing, Finishing', icon: Factory },
    { id: 'inventory', name: 'INVENTORY & STORE', label: 'Inventory', description: 'Fabrics, Trims & Accessories', icon: Package },
    { id: 'supply_chain', name: 'SUPPLY CHAIN', label: 'Supply Chain', description: 'Sourcing & Procurement', icon: Truck },
    { id: 'quality', name: 'QUALITY CONTROL', label: 'Quality', description: 'Inspections & Audits', icon: ClipboardCheck },
    { id: 'finance', name: 'FINANCE & ACCOUNTING', label: 'Finance', description: 'GL, AP, AR & Budgeting', icon: DollarSign },
    { id: 'ie', name: 'INDUSTRIAL ENGINEERING', label: 'IE', description: 'Time Study & Line Balancing', icon: Timer },
    { id: 'sales', name: 'COMMERCIAL & SHIPPING', label: 'Commercial', description: 'Export, Import & Documentation', icon: Ship },
    { id: 'compliance', name: 'COMPLIANCE', label: 'Compliance', description: 'Social & Technical Audits', icon: ShieldCheck },
    { id: 'administration', name: 'ADMINISTRATION', label: 'Admin', description: 'System Settings & User Management', icon: Settings },
    { id: 'mis', name: 'MANAGEMENT COCKPIT', label: 'MIS', description: 'Executive Dashboards & Reports', icon: BarChart3 },
];

// ── Quick Actions ────────────────────────────────────────────────
export const DEFAULT_QUICK_ACTIONS: NavItem[] = [
    { id: 'hcm/attendance', label: 'Dashboard', description: 'Monitor daily attendance logs and shift timings', icon: Calendar },
    { id: 'approvals', label: 'Approvals', description: 'Review and approve pending requests', icon: ShieldCheck, badge: '4' },
    { id: 'performance', label: 'Performance', description: 'Track KPIs and employee efficiency metrics', icon: TrendingUp },
    { id: 'todo', label: 'To-Do', description: 'Manage your tasks and priorities', icon: CheckSquare, badge: '12' },
];

export const FIXED_QUICK_ACTION_IDS = ['attendance', 'approvals'];

export const ALL_AVAILABLE_ACTIONS: NavItem[] = [
    { id: 'leaves', label: 'Apply Leave', description: 'Apply for leave', icon: Send },
    { id: 'payslips', label: 'Payslips', description: 'View salary slips', icon: Receipt },
    { id: 'directory', label: 'Directory', description: 'Employee search', icon: UserCircle },
    { id: 'ticket', label: 'IT Support', description: 'Raise a ticket', icon: MessageSquare },
    { id: 'visitors', label: 'Visitor Pass', description: 'Create visitor pass', icon: UserPlus },
    { id: 'expenses', label: 'Expenses', description: 'Claim expenses', icon: Receipt },
    { id: 'requisitions', label: 'Purchase Reqs', description: 'Raise purchase request', icon: ShoppingCart },
    { id: 'help', label: 'Help Center', description: 'Access documentation', icon: BookOpen },
];

// ── Module Navigation Trees ──────────────────────────────────────
export const moduleNavigation: Record<ModuleId, NavItem[]> = {
    hcm: [
        { id: 'hcm-overview', label: 'Overview & Features', description: 'Key features and module capabilities', icon: BookOpen },
        {
            id: 'workforce', label: 'Workforce', icon: Users, children: [
                { id: 'employees', label: 'Employee Database', description: 'Centralized employee records and history', icon: UserCircle },
                { id: 'performance', label: 'Performance', description: 'Track KPIs and employee efficiency metrics', icon: TrendingUp },
                { id: 'onboarding', label: 'Onboarding', description: 'New hire processing and documentation', icon: UserPlus },
                { id: 'exit-mgmt', label: 'Exit Management', description: 'Resignation and clearance workflow', icon: UserMinus },
            ]
        },
        {
            id: 'payroll', label: 'Payroll & Benefits', icon: DollarSign, children: [
                { id: 'salary', label: 'Salary Processing', description: 'Monthly salary calculation and disbursement', icon: Wallet },
                { id: 'loans', label: 'Loans & Advances', description: 'Employee loan requests and tracking', icon: FileText },
                { id: 'tax', label: 'Taxation', description: 'Tax deductions and reporting', icon: Receipt },
            ]
        },
        {
            id: 'attendance-leave', label: 'Time & Attendance', icon: Clock, children: [
                { id: 'attendance', label: 'Daily Attendance', description: 'Daily punch records and exceptions', icon: ClipboardList },
                { id: 'shifts', label: 'Shift Roster', description: 'Shift scheduling and planning', icon: Calendar },
                { id: 'leaves', label: 'Leave Management', description: 'Leave applications and balances', icon: FileCheck },
            ]
        },
    ],
    merchandising: [
        { id: 'merch-overview', label: 'Overview & Features', description: 'Merchandising module capabilities', icon: BookOpen },
        {
            id: 'orders', label: 'Order Management', icon: ShoppingCart, children: [
                { id: 'buyer-orders', label: 'Buyer Orders', description: 'Purchase order tracking', icon: FileText },
                { id: 'order-costing', label: 'Order Costing', description: 'Cost breakdown and analysis', icon: Calculator },
                { id: 'tna', label: 'Time & Action', description: 'T&A calendar and milestone tracking', icon: Calendar },
            ]
        },
        {
            id: 'bom', label: 'Bill of Materials', icon: ClipboardList, children: [
                { id: 'fabric-bom', label: 'Fabric BOM', description: 'Fabric consumption and booking', icon: Layers },
                { id: 'trims-bom', label: 'Trims BOM', description: 'Trims and accessories booking', icon: Tag },
                { id: 'packing-bom', label: 'Packing BOM', description: 'Packing materials and specs', icon: Package },
            ]
        },
    ],
    sample_development: [
        { id: 'sample-overview', label: 'Overview & Features', description: 'Sample development capabilities', icon: BookOpen },
        {
            id: 'design', label: 'Design Studio', icon: Palette, children: [
                { id: 'tech-pack', label: 'Tech Pack', description: 'Technical specifications and details', icon: FileText },
                { id: 'patterns', label: 'Patterns', description: 'Pattern making and grading', icon: Ruler },
                { id: 'colorways', label: 'Colorways', description: 'Color management and approvals', icon: Palette },
            ]
        },
        {
            id: 'samples', label: 'Sample Tracking', icon: Scissors, children: [
                { id: 'proto', label: 'Proto Samples', description: 'Prototype sample tracking', icon: Layers },
                { id: 'fit', label: 'Fit Samples', description: 'Fit and sizing samples', icon: Ruler },
                { id: 'pp-sample', label: 'PP Samples', description: 'Pre-production sample tracking', icon: CheckSquare },
            ]
        },
    ],
    production: [
        { id: 'prod-overview', label: 'Overview & Features', description: 'Production module capabilities', icon: BookOpen },
        {
            id: 'planning', label: 'Production Planning', icon: Calendar, children: [
                { id: 'capacity', label: 'Capacity Planning', description: 'Line capacity and allocation', icon: BarChart3 },
                { id: 'scheduling', label: 'Scheduling', description: 'Production schedule management', icon: Calendar },
                { id: 'work-order', label: 'Work Orders', description: 'Work order creation and tracking', icon: FileText },
            ]
        },
        {
            id: 'shop-floor', label: 'Shop Floor', icon: Factory, children: [
                { id: 'cutting', label: 'Cutting', description: 'Cutting room operations and tracking', icon: Scissors },
                { id: 'sewing', label: 'Sewing', description: 'Sewing line management and output', icon: Activity },
                { id: 'finishing', label: 'Finishing', description: 'Finishing, packing, and dispatch', icon: Package },
            ]
        },
    ],
    inventory: [
        { id: 'inv-overview', label: 'Overview & Features', description: 'Inventory module capabilities', icon: BookOpen },
        {
            id: 'stock', label: 'Stock Management', icon: Package, children: [
                { id: 'fabric-stock', label: 'Fabric Store', description: 'Fabric inventory and movements', icon: Layers },
                { id: 'trims-stock', label: 'Trims Store', description: 'Trims and accessories inventory', icon: Boxes },
                { id: 'finished-goods', label: 'Finished Goods', description: 'Finished goods warehouse', icon: Box },
            ]
        },
        {
            id: 'movements', label: 'Stock Movements', icon: ArrowRightLeft, children: [
                { id: 'grn', label: 'Goods Receipt', description: 'Goods receipt notes', icon: PackagePlus },
                { id: 'issue', label: 'Issues', description: 'Material issue and consumption', icon: PackageMinus },
                { id: 'transfer', label: 'Transfers', description: 'Inter-store transfers', icon: ArrowRightLeft },
            ]
        },
    ],
    supply_chain: [
        { id: 'sc-overview', label: 'Overview & Features', description: 'Supply chain capabilities', icon: BookOpen },
        {
            id: 'procurement', label: 'Procurement', icon: ShoppingCart, children: [
                { id: 'purchase-req', label: 'Purchase Requisitions', description: 'Material requests and approvals', icon: FileInput },
                { id: 'purchase-order', label: 'Purchase Orders', description: 'PO creation and tracking', icon: FileText },
                { id: 'vendor-mgmt', label: 'Vendor Management', description: 'Supplier database and ratings', icon: Users },
            ]
        },
        {
            id: 'logistics', label: 'Logistics', icon: Truck, children: [
                { id: 'shipment-track', label: 'Shipment Tracking', description: 'Inbound/outbound shipment tracking', icon: MapPin },
                { id: 'delivery', label: 'Delivery Schedule', description: 'Delivery planning and ETAs', icon: Calendar },
            ]
        },
    ],
    quality: [
        { id: 'qc-overview', label: 'Overview & Features', description: 'Quality control capabilities', icon: BookOpen },
        {
            id: 'inspections', label: 'Inspections', icon: ClipboardCheck, children: [
                { id: 'fabric-insp', label: 'Fabric Inspection', description: '4-point inspection system', icon: Layers },
                { id: 'inline-insp', label: 'Inline Inspection', description: 'In-process quality checks', icon: Activity },
                { id: 'final-insp', label: 'Final Inspection', description: 'AQL-based final inspection', icon: BadgeCheck },
            ]
        },
        {
            id: 'compliance-qc', label: 'Compliance & Audits', icon: ShieldCheck, children: [
                { id: 'test-reports', label: 'Test Reports', description: 'Lab test results and tracking', icon: FileSpreadsheet },
                { id: 'defect-track', label: 'Defect Tracking', description: 'Defect analysis and trending', icon: AlertTriangle },
            ]
        },
    ],
    finance: [
        { id: 'fin-overview', label: 'Overview & Features', description: 'Finance module capabilities', icon: BookOpen },
        {
            id: 'general-ledger', label: 'General Ledger', icon: BookOpen, children: [
                { id: 'chart-accounts', label: 'Chart of Accounts', description: 'Account structure and setup', icon: Database },
                { id: 'journal', label: 'Journal Entries', description: 'Manual and auto journal entries', icon: FileText },
                { id: 'trial-balance', label: 'Trial Balance', description: 'Period-end trial balance', icon: Scale },
            ]
        },
        {
            id: 'payables', label: 'Accounts Payable', icon: CreditCard, children: [
                { id: 'vendor-bills', label: 'Vendor Bills', description: 'Bill processing and matching', icon: Receipt },
                { id: 'payments', label: 'Payments', description: 'Payment processing and scheduling', icon: DollarSign },
            ]
        },
        {
            id: 'receivables', label: 'Accounts Receivable', icon: Wallet, children: [
                { id: 'invoicing', label: 'Invoicing', description: 'Customer invoice management', icon: FileText },
                { id: 'collections', label: 'Collections', description: 'Payment collection and aging', icon: DollarSign },
            ]
        },
    ],
    ie: [
        { id: 'ie-overview', label: 'Overview & Features', description: 'IE module capabilities', icon: BookOpen },
        {
            id: 'time-study', label: 'Time Study', icon: Timer, children: [
                { id: 'sam-analysis', label: 'SAM Analysis', description: 'Standard allowed minutes', icon: Clock },
                { id: 'method-study', label: 'Method Study', description: 'Operation method analysis', icon: Target },
                { id: 'line-balancing', label: 'Line Balancing', description: 'Line efficiency optimization', icon: BarChart2 },
            ]
        },
        {
            id: 'efficiency', label: 'Efficiency Tracking', icon: TrendingUp, children: [
                { id: 'daily-efficiency', label: 'Daily Efficiency', description: 'Daily output and efficiency', icon: BarChart3 },
                { id: 'operator-skill', label: 'Operator Skills', description: 'Multi-skill matrix and assessment', icon: Award },
            ]
        },
    ],
    sales: [
        { id: 'sales-overview', label: 'Overview & Features', description: 'Commercial module capabilities', icon: BookOpen },
        {
            id: 'export', label: 'Export Documentation', icon: Ship, children: [
                { id: 'lc-mgmt', label: 'LC Management', description: 'Letter of credit processing', icon: FileText },
                { id: 'commercial-inv', label: 'Commercial Invoice', description: 'Export invoice preparation', icon: Receipt },
                { id: 'packing-list', label: 'Packing List', description: 'Shipment packing details', icon: ClipboardList },
            ]
        },
        {
            id: 'shipping', label: 'Shipping', icon: Truck, children: [
                { id: 'booking', label: 'Booking', description: 'Container and vessel booking', icon: Anchor },
                { id: 'bill-lading', label: 'Bill of Lading', description: 'B/L preparation and tracking', icon: FileText },
                { id: 'tracking', label: 'Shipment Tracking', description: 'Real-time shipment monitoring', icon: Globe },
            ]
        },
    ],
    compliance: [
        { id: 'comp-overview', label: 'Overview & Features', description: 'Compliance module capabilities', icon: BookOpen },
        {
            id: 'social', label: 'Social Compliance', icon: Users, children: [
                { id: 'audit-schedule', label: 'Audit Schedule', description: 'Social audit planning', icon: Calendar },
                { id: 'cap-mgmt', label: 'CAP Management', description: 'Corrective action plans', icon: ClipboardCheck },
                { id: 'cert-tracker', label: 'Certifications', description: 'Certificate tracking and renewal', icon: BadgeCheck },
            ]
        },
        {
            id: 'technical', label: 'Technical Compliance', icon: ShieldCheck, children: [
                { id: 'building-safety', label: 'Building Safety', description: 'Structural and fire safety', icon: AlertTriangle },
                { id: 'env-compliance', label: 'Environmental', description: 'ETP and environmental audits', icon: Globe },
            ]
        },
    ],
    administration: [
        { id: 'admin-overview', label: 'Overview & Features', description: 'Administration capabilities', icon: BookOpen },
        {
            id: 'user-mgmt', label: 'User Management', icon: Users, children: [
                { id: 'user-accounts', label: 'User Accounts', description: 'Account creation and management', icon: UserCircle },
                { id: 'role-perms', label: 'Roles & Permissions', description: 'Role-based access control', icon: ShieldCheck },
            ]
        },
        {
            id: 'system', label: 'System Settings', icon: Settings, children: [
                { id: 'global-config', label: 'Global Configuration', description: 'System-wide settings', icon: Settings },
                { id: 'audit-log', label: 'Audit Logs', description: 'System activity tracking', icon: FileText },
                { id: 'backup', label: 'Backup & Restore', description: 'Data backup management', icon: Database },
            ]
        },
    ],
    mis: [
        { id: 'mis-overview', label: 'Overview & Features', description: 'MIS module capabilities', icon: BookOpen },
        {
            id: 'dashboards', label: 'Executive Dashboards', icon: PieChart, children: [
                { id: 'kpi-dashboard', label: 'KPI Dashboard', description: 'Key performance indicators', icon: Target },
                { id: 'prod-dashboard', label: 'Production Dashboard', description: 'Real-time production metrics', icon: BarChart3 },
                { id: 'finance-dashboard', label: 'Finance Dashboard', description: 'Financial overview and trends', icon: DollarSign },
            ]
        },
        {
            id: 'reports', label: 'Reports', icon: FileSpreadsheet, children: [
                { id: 'custom-reports', label: 'Custom Reports', description: 'Build and schedule custom reports', icon: FileText },
                { id: 'export-reports', label: 'Export Reports', description: 'Export data in various formats', icon: Copy },
            ]
        },
    ],
    projects: [
        { id: 'projects-overview', label: 'Overview & Features', description: 'Projects module capabilities', icon: BookOpen },
        { id: 'project-dashboard', label: 'Project Dashboard', description: 'Project overview and metrics', icon: BarChart3 },
        { id: 'project-list', label: 'Project List', description: 'List of all projects', icon: FileText },
        { id: 'project-details', label: 'Project Details', description: 'Detailed project information', icon: FileText },
    ],
    office_docs: [
        { id: 'office-docs-overview', label: 'Overview & Features', description: 'Office Docs module capabilities', icon: BookOpen },
        { id: 'document-management', label: 'Document Management', description: 'Document storage and management', icon: FileText },
        { id: 'document-versioning', label: 'Document Versioning', description: 'Document version control', icon: FileText },
        { id: 'document-sharing', label: 'Document Sharing', description: 'Document sharing and collaboration', icon: FileText },
    ],
};
