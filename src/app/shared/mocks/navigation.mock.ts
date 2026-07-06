/**
 * Static mock data — sidebar navigation tree (Merchandising sample).
 *
 * NOTE: the live sidebar renders from ModuleRegistryService
 * (core/models/module.models.NavigationItem.ts), which stays the single
 * source of truth. This file mirrors that shape as raw JSON-like objects
 * for demos, stories and component tests — no backend integration.
 */
import {
  FileText,
  ClipboardList,
  Truck,
  Scale,
  BarChart3,
  Percent,
  Activity,
} from 'lucide-angular';
import { NavItem } from '../../core/models/module.model';

export const MOCK_NAVIGATION: NavItem[] = [
  {
    id: 'order-management',
    label: 'Order Management',
    icon: FileText,
    children: [
      { id: 'buyer-orders', label: 'Buyer Orders', icon: FileText },
      { id: 'internal-orders', label: 'Internal Orders', icon: ClipboardList },
      { id: 'shipment-plan', label: 'Shipment Plan', icon: Truck },
    ],
  },
  {
    id: 'costing-budgeting',
    label: 'Costing & Budgeting',
    icon: Scale,
    children: [
      { id: 'pre-costing', label: 'Pre-Costing', icon: Scale },
      { id: 'order-budget', label: 'Order Budget', icon: BarChart3 },
      { id: 'consumption', label: 'Consumption', icon: Percent },
    ],
  },
  {
    id: 'ta-management',
    label: 'T&A Management',
    icon: Activity,
    children: [{ id: 'critical-path', label: 'Critical Path', icon: Activity }],
  },
];
