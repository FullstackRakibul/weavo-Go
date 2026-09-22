import {
  Mail,
  Phone,
  Calendar,
  MapPin,
  Factory,
  ShoppingBag,
  Users,
  Wallet,
  ShieldCheck,
  Truck,
} from 'lucide-angular';
import type {
  DataGridColumn,
  DataGridTone,
} from '../../../../shared/components/data-table/data-grid.model';
import type { Employee } from '../../models/employee.model';

const DEPARTMENT_TONES: Readonly<Record<string, DataGridTone>> = {
  Production: 'blue',
  Merchandising: 'orange',
  HR: 'purple',
  Finance: 'green',
  Quality: 'red',
  'Supply Chain': 'slate',
};

const DEPARTMENT_ICONS = {
  Production: Factory,
  Merchandising: ShoppingBag,
  HR: Users,
  Finance: Wallet,
  Quality: ShieldCheck,
  'Supply Chain': Truck,
};

const SHIFT_TONES: Readonly<Record<string, DataGridTone>> = {
  Morning: 'amber',
  Evening: 'indigo',
  Night: 'slate',
};

const STATUS_TONES: Readonly<Record<string, DataGridTone>> = {
  ACTIVE: 'blue',
  'ON LEAVE': 'orange',
  INACTIVE: 'red',
};

export const EMPLOYEE_COLUMNS: readonly DataGridColumn<Employee>[] = [
  { key: 'id', header: 'ID', width: 'w-28' },
  {
    key: 'name',
    header: 'Employee',
    kind: 'avatar',
    secondaryKey: 'designation',
  },
  {
    key: 'email',
    header: 'Contact',
    kind: 'stack',
    secondaryKey: 'phone',
    icon: Mail,
    secondaryIcon: Phone,
    filterable: false,
  },
  {
    key: 'department',
    header: 'Department',
    kind: 'badge',
    toneMap: DEPARTMENT_TONES,
    iconMap: DEPARTMENT_ICONS,
  },
  { key: 'shift', header: 'Shift', kind: 'dot', toneMap: SHIFT_TONES },
  { key: 'joiningDate', header: 'Joined', kind: 'date', icon: Calendar },
  { key: 'location', header: 'Location', kind: 'icon-text', icon: MapPin },
  { key: 'manager', header: 'Manager' },
  {
    key: 'status',
    header: 'Status',
    kind: 'pill',
    toneMap: STATUS_TONES,
    format: (value) => String(value ?? '').toUpperCase(),
  },
];
