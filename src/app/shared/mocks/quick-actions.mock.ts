/**
 * Static mock data — Quick Access actions.
 * Raw objects only; no backend integration.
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
import { NavItem } from '../../core/models/module.model';

export const MOCK_QUICK_ACTIONS: NavItem[] = [
  {
    id: 'hcm/attendance',
    label: 'Dashboard',
    description: 'Monitor daily attendance logs and shift timings',
    icon: Calendar,
  },
    {
    id: 'ftp-clients',
    label: 'FTP Clients',
    description: 'Upload files to the file server and share their links',
    icon: Server,
  },
  {
    id: 'mail_console/clients',
    label: 'Mail Console',
    description: 'Issue mail clients, edit templates and test a send',
    icon: Mail,
  },
  {
    id: 'approvals',
    label: 'Approvals',
    description: 'Review and approve pending requests',
    icon: ShieldCheck,
    badge: '4',
  },
  {
    id: 'hcm/employees',
    label: 'Employee Directory',
    description: 'Employee directory and contact information',
    icon: UserCircle,
  },
  {
    id: 'todo',
    label: 'Task Manager',
    description: 'Manage your tasks and priorities',
    icon: CheckSquare,
    badge: '12',
  },

  {
    id: 'performance',
    label: 'Performance',
    description: 'Track KPIs and employee efficiency metrics',
    icon: TrendingUp,
  },
];

export const MOCK_AVAILABLE_ACTIONS: NavItem[] = [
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
