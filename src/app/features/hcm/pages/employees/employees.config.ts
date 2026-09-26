import {
  Mail,
  Phone,
  Smartphone,
  PhoneCall,
  Calendar,
  MapPin,
  Factory,
  ShoppingBag,
  Users,
  Wallet,
  ShieldCheck,
  Truck,
  Building2,
} from 'lucide-angular';
import type {
  DataGridColumn,
  DataGridTone,
} from '../../../../shared/components/data-table/data-grid.model';
import type { DirectoryEmployee } from '../../models/employee-directory.model';

/**
 * Department tones. The directory returns free-text department names from the
 * HR system, so unmatched names fall back to the neutral `slate` tone.
 */
const DEPARTMENT_TONES: Readonly<Record<string, DataGridTone>> = {
  Production: 'blue',
  Merchandising: 'orange',
  HR: 'purple',
  'Human Resources': 'purple',
  Management: 'indigo',
  Finance: 'green',
  Accounts: 'green',
  Quality: 'red',
  'Supply Chain': 'slate',
  Commercial: 'amber',
};

const DEPARTMENT_ICONS = {
  Production: Factory,
  Merchandising: ShoppingBag,
  HR: Users,
  'Human Resources': Users,
  Management: Building2,
  Finance: Wallet,
  Accounts: Wallet,
  Quality: ShieldCheck,
  'Supply Chain': Truck,
};

/** Employment status tones, keyed on the uppercased display value. */
const STATUS_TONES: Readonly<Record<string, DataGridTone>> = {
  ACTIVE: 'blue',
  'ON LEAVE': 'orange',
  INACTIVE: 'red',
  RESIGNED: 'red',
  TERMINATED: 'red',
  RETIRED: 'slate',
};

/** Renders an empty value as an em dash rather than a blank cell. */
const orDash = (value: unknown): string => {
  const text = String(value ?? '').trim();
  return text || '—';
};

export const EMPLOYEE_COLUMNS: readonly DataGridColumn<DirectoryEmployee>[] = [
  { key: 'empCode', header: 'ID', width: 'w-28', copyable: true },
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
    secondaryKey: 'mobile',
    icon: Mail,
    secondaryIcon: Smartphone,
    filterable: false,
    copyable: true,
    format: orDash,
  },
  {
    key: 'department',
    header: 'Department',
    kind: 'badge',
    toneMap: DEPARTMENT_TONES,
    iconMap: DEPARTMENT_ICONS,
    format: orDash,
  },
  { key: 'pabx', header: 'PABX', kind: 'icon-text', icon: PhoneCall, format: orDash },
  { key: 'phone', header: 'Phone', kind: 'icon-text', icon: Phone, format: orDash },
  { key: 'joiningDate', header: 'Joined', kind: 'date', icon: Calendar, format: orDash },
  { key: 'location', header: 'Location', kind: 'icon-text', icon: MapPin, format: orDash },
  {
    key: 'status',
    header: 'Status',
    kind: 'pill',
    toneMap: STATUS_TONES,
    format: (value) => String(value ?? '').toUpperCase() || '—',
  },
];
