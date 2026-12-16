/**
 * Static mock data — Quick Access actions.
 * Raw objects only; no backend integration. `path` is the page a shortcut
 * opens; shortcuts marked `underDevelopment` get a placeholder route in app.routes.ts.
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
  Server,
  Mail,
} from 'lucide-angular';
import { QuickAction } from '../../core/models/quick-action.model';

export const MOCK_QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'hcm/attendance',
    path: '/hcm/attendance',
    moduleId: 'hcm',
    label: 'Dashboard',
    description: 'Monitor daily attendance logs and shift timings',
    icon: Calendar,
  },
  {
    id: 'ftp-clients',
    path: '/ftp-clients',
    moduleId: null,
    label: 'FTP Clients',
    description: 'Upload files to the file server and share their links',
    icon: Server,
  },
  {
    id: 'mail_console/clients',
    path: '/mail_console/clients',
    moduleId: 'mail_console',
    label: 'Mail Console',
    description: 'Issue mail clients, edit templates and test a send',
    icon: Mail,
  },
  {
    id: 'approvals',
    path: '/approvals',
    moduleId: null,
    underDevelopment: true,
    label: 'Approvals',
    description: 'Review and approve pending requests',
    icon: ShieldCheck,
    badge: '4',
  },
  {
    id: 'hcm/employees',
    path: '/hcm/employees',
    moduleId: 'hcm',
    label: 'Employee Directory',
    description: 'Employee directory and contact information',
    icon: UserCircle,
  },
  {
    id: 'todo',
    path: '/projects/task-manager',
    moduleId: 'projects',
    label: 'Task Manager',
    description: 'Manage your tasks and priorities',
    icon: CheckSquare,
    badge: '12',
  },
  {
    id: 'performance',
    path: '/hcm/performance',
    moduleId: 'hcm',
    label: 'Performance',
    description: 'Track KPIs and employee efficiency metrics',
    icon: TrendingUp,
  },
];

export const MOCK_AVAILABLE_ACTIONS: QuickAction[] = [
  { id: 'leaves', label: 'Apply Leave', description: 'Apply for leave', icon: Send, path: '/hcm/leaves', moduleId: 'hcm' },
  { id: 'payslips', label: 'Payslips', description: 'View salary slips', icon: Receipt, path: '/payslips', moduleId: null, underDevelopment: true },
  { id: 'directory', label: 'Directory', description: 'Employee search', icon: UserCircle, path: '/hcm/employees', moduleId: 'hcm' },
  { id: 'ticket', label: 'IT Support', description: 'Raise a ticket', icon: MessageSquare, path: '/ticket', moduleId: null, underDevelopment: true },
  { id: 'visitors', label: 'Visitor Pass', description: 'Create visitor pass', icon: UserPlus, path: '/visitors', moduleId: null, underDevelopment: true },
  { id: 'expenses', label: 'Expenses', description: 'Claim expenses', icon: Receipt, path: '/expenses', moduleId: null, underDevelopment: true },
  {
    id: 'requisitions',
    label: 'Purchase Reqs',
    description: 'Raise purchase request',
    icon: ShoppingCart,
    path: '/requisitions',
    moduleId: null,
    underDevelopment: true,
  },
  { id: 'help', label: 'Help Center', description: 'Access documentation', icon: BookOpen, path: '/help', moduleId: null, underDevelopment: true },
];
