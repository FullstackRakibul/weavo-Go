// ── Business Units ──────────────────────────────────────────────
export interface BusinessUnit {
  id: string;
  name: string;
  location: string;
  type: 'Factory' | 'Office' | 'Warehouse';
}

// ── Roles ───────────────────────────────────────────────────────
export interface Role {
  id: string;
  name: string;
  description: string;
  usersCount: number;
  isSystem: boolean;
  lastUpdated: string;
  allowedUnitTypes?: ('Factory' | 'Office' | 'Warehouse')[];
}

// ── Users ───────────────────────────────────────────────────────
export interface UserRoleAssignment {
  id: string;
  businessUnitId: string;
  roleId: string;
}

export interface DirectPermission {
  id: string;
  resourceId: string;
  resourceName: string;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
}

export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  baseUnitId: string;
  status: 'active' | 'inactive' | 'pending';
  joinedDate: string;
  assignments: UserRoleAssignment[];
  directPermissions: DirectPermission[];
}

// ── Permissions ─────────────────────────────────────────────────
export interface PermissionResource {
  id: string;
  name: string;
  module: string;
  description: string;
}

export interface PermissionSet {
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
}

export type RolePermissions = Record<string, PermissionSet>;
export type AllPermissions = Record<string, RolePermissions>;

// ── Sessions ─────────────────────────────────────────────────────
export interface ActiveSession {
  id: string;
  userId: string;
  user: { name: string; email: string; role: string };
  deviceType: 'desktop' | 'mobile' | 'tablet';
  deviceModel: string;
  browser: string;
  ipAddress: string;
  location: string;
  loginTime: string;
  lastActive: string;
  status: 'active' | 'idle' | 'inactive';
  isCurrent: boolean;
}

// ── Audit Logs ───────────────────────────────────────────────────
export interface AuditLog {
  id: string;
  timestamp: string;
  user: { name: string; email: string; role: string };
  action: string;
  module: string;
  resource: string;
  details: string;
  status: 'success' | 'failure' | 'warning';
  ipAddress: string;
  location: string;
}

// ── System Status ────────────────────────────────────────────────
export type ServiceStatus = 'operational' | 'degraded' | 'down' | 'maintenance';

export interface SystemService {
  id: string;
  name: string;
  status: ServiceStatus;
  latency: string;
  uptime: string;
  iconName: string;
}

// ── Static Mock Data ─────────────────────────────────────────────
export const BUSINESS_UNITS: BusinessUnit[] = [
  { id: 'hq', name: 'Corporate HQ', location: 'Dhaka', type: 'Office' },
  { id: 'denim_1', name: 'Ha-Meem Denim Unit 1', location: 'Gazipur', type: 'Factory' },
  { id: 'washing', name: 'Washing Plant', location: 'Gazipur', type: 'Factory' },
  { id: 'knitting', name: 'Knitting Unit', location: 'Tongi', type: 'Factory' },
  { id: 'warehouse_a', name: 'Central Warehouse', location: 'Chittagong', type: 'Warehouse' },
];

export const ROLES_DATA: Role[] = [
  { id: 'super_admin', name: 'Super Administrator', description: 'Full access to all system resources and settings.', usersCount: 2, isSystem: true, lastUpdated: '2024-02-15', allowedUnitTypes: ['Office'] },
  { id: 'hr_manager', name: 'HR Manager', description: 'Manage employees, payroll, and attendance.', usersCount: 5, isSystem: false, lastUpdated: '2024-02-10' },
  { id: 'prod_manager', name: 'Production Manager', description: 'Oversee production lines, planning, and inventory.', usersCount: 3, isSystem: false, lastUpdated: '2024-02-12', allowedUnitTypes: ['Factory'] },
  { id: 'store_manager', name: 'Store Manager', description: 'Inventory Control', usersCount: 4, isSystem: false, lastUpdated: '2024-02-01', allowedUnitTypes: ['Warehouse'] },
  { id: 'employee', name: 'Standard Employee', description: 'Basic access to self-service portal.', usersCount: 145, isSystem: true, lastUpdated: '2024-01-20' },
  { id: 'viewer', name: 'Viewer', description: 'Read-only Access across all modules.', usersCount: 12, isSystem: false, lastUpdated: '2024-02-05' },
];

export const MOCK_USERS_LIST: AdminUser[] = [
  {
    id: 'u1', firstName: 'Alice', lastName: 'Johnson', email: 'alice@weavo.com',
    phone: '+880 1712 345678', department: 'Administration', baseUnitId: 'hq',
    status: 'active', joinedDate: '2022-03-15',
    assignments: [{ id: 'a1', businessUnitId: 'hq', roleId: 'super_admin' }],
    directPermissions: []
  },
  {
    id: 'u2', firstName: 'Bob', lastName: 'Smith', email: 'bob@weavo.com',
    phone: '+880 1812 345678', department: 'Human Resources', baseUnitId: 'denim_1',
    status: 'active', joinedDate: '2023-01-10',
    assignments: [
      { id: 'a2', businessUnitId: 'denim_1', roleId: 'hr_manager' },
      { id: 'a3', businessUnitId: 'washing', roleId: 'employee' }
    ],
    directPermissions: []
  },
  {
    id: 'u3', firstName: 'Charlie', lastName: 'Brown', email: 'charlie@weavo.com',
    phone: '+880 1912 345678', department: 'Production', baseUnitId: 'knitting',
    status: 'active', joinedDate: '2023-06-20',
    assignments: [{ id: 'a4', businessUnitId: 'knitting', roleId: 'prod_manager' }],
    directPermissions: [{ id: 'dp1', resourceId: 'hcm_payroll', resourceName: 'Payroll Processing', create: false, read: true, update: false, delete: false }]
  },
  {
    id: 'u4', firstName: 'Diana', lastName: 'Prince', email: 'diana@weavo.com',
    phone: '+880 1612 345678', department: 'Operations', baseUnitId: 'hq',
    status: 'pending', joinedDate: '2024-02-01',
    assignments: [], directPermissions: []
  },
  {
    id: 'u5', firstName: 'Evan', lastName: 'Wright', email: 'evan@weavo.com',
    phone: '+880 1512 345678', department: 'Store', baseUnitId: 'warehouse_a',
    status: 'inactive', joinedDate: '2021-11-05',
    assignments: [{ id: 'a5', businessUnitId: 'warehouse_a', roleId: 'store_manager' }],
    directPermissions: []
  },
];

export const PERMISSION_RESOURCES: PermissionResource[] = [
  { id: 'hcm_employees', name: 'Employee Database', module: 'HCM', description: 'Access employee records' },
  { id: 'hcm_payroll', name: 'Payroll Processing', module: 'HCM', description: 'Process salaries and benefits' },
  { id: 'hcm_attendance', name: 'Time & Attendance', module: 'HCM', description: 'Manage shifts and attendance' },
  { id: 'merch_orders', name: 'Order Management', module: 'Merchandising', description: 'Manage buyer orders' },
  { id: 'merch_costing', name: 'Costing', module: 'Merchandising', description: 'Product costing sheets' },
  { id: 'prod_planning', name: 'Production Planning', module: 'Production', description: 'Plan production capacity' },
  { id: 'prod_floor', name: 'Shop Floor', module: 'Production', description: 'Daily production entry' },
  { id: 'inv_stores', name: 'Store Management', module: 'Inventory', description: 'Manage stock levels' },
  { id: 'admin_users', name: 'User Management', module: 'Administration', description: 'Manage system users' },
  { id: 'admin_roles', name: 'Roles & Permissions', module: 'Administration', description: 'Configure access control' },
];

export const AVAILABLE_RESOURCES = [
  { id: 'hcm_employees', name: 'Employee Database' },
  { id: 'hcm_payroll', name: 'Payroll Processing' },
  { id: 'merch_orders', name: 'Order Management' },
  { id: 'prod_planning', name: 'Production Planning' },
  { id: 'inv_stores', name: 'Store Management' },
  { id: 'admin_users', name: 'User Management' },
];

export const INITIAL_PERMISSIONS: AllPermissions = {
  super_admin: PERMISSION_RESOURCES.reduce((acc, res) => ({
    ...acc, [res.id]: { create: true, read: true, update: true, delete: true }
  }), {}),
  hr_manager: {
    hcm_employees: { create: true, read: true, update: true, delete: false },
    hcm_payroll: { create: true, read: true, update: true, delete: false },
    hcm_attendance: { create: true, read: true, update: true, delete: true },
    admin_users: { create: true, read: true, update: false, delete: false },
  },
  employee: {
    hcm_employees: { create: false, read: true, update: true, delete: false },
    hcm_attendance: { create: true, read: true, update: false, delete: false },
  }
};

export const MOCK_SESSIONS: ActiveSession[] = [
  { id: 'sess_1', userId: 'u1', user: { name: 'Rahajul Amin Shuvo', email: 'shuvo.it@hameemgroup.com', role: 'Super Admin' }, deviceType: 'desktop', deviceModel: 'MacBook Pro 16"', browser: 'Chrome 121.0', ipAddress: '192.168.1.10', location: 'Dhaka, BD', loginTime: '2024-02-15T09:00:00', lastActive: 'Just now', status: 'active', isCurrent: true },
  { id: 'sess_2', userId: 'u1', user: { name: 'Rahajul Amin Shuvo', email: 'shuvo.it@hameemgroup.com', role: 'Super Admin' }, deviceType: 'mobile', deviceModel: 'iPhone 15 Pro', browser: 'Safari Mobile', ipAddress: '103.25.12.4', location: 'Dhaka, BD', loginTime: '2024-02-15T08:30:00', lastActive: '15 mins ago', status: 'idle', isCurrent: false },
  { id: 'sess_3', userId: 'u2', user: { name: 'Bob Smith', email: 'bob@weavo.com', role: 'HR Manager' }, deviceType: 'desktop', deviceModel: 'Windows Workstation', browser: 'Edge 120.0', ipAddress: '10.0.5.22', location: 'Gazipur, BD', loginTime: '2024-02-15T08:45:00', lastActive: '2 mins ago', status: 'active', isCurrent: false },
  { id: 'sess_4', userId: 'u3', user: { name: 'Alice Johnson', email: 'alice@weavo.com', role: 'Production Manager' }, deviceType: 'tablet', deviceModel: 'iPad Air', browser: 'Safari', ipAddress: '10.0.5.15', location: 'Gazipur, BD', loginTime: '2024-02-15T10:00:00', lastActive: '5 mins ago', status: 'active', isCurrent: false },
  { id: 'sess_5', userId: 'u1', user: { name: 'Rahajul Amin Shuvo', email: 'shuvo.it@hameemgroup.com', role: 'Super Admin' }, deviceType: 'desktop', deviceModel: 'MacBook Air M1', browser: 'Chrome 120.0', ipAddress: '192.168.1.15', location: 'Dhaka, BD', loginTime: '2024-02-14T09:00:00', lastActive: 'Yesterday', status: 'inactive', isCurrent: false },
];

export const MOCK_AUDIT_LOGS: AuditLog[] = [
  { id: 'log_1', timestamp: '2024-02-15T10:30:00', user: { name: 'Rahajul Amin Shuvo', email: 'shuvo.it@hameemgroup.com', role: 'Super Admin' }, action: 'User Login', module: 'Auth', resource: 'System', details: 'Successful login via SSO', status: 'success', ipAddress: '192.168.1.10', location: 'Dhaka, BD' },
  { id: 'log_2', timestamp: '2024-02-15T10:35:12', user: { name: 'Rahajul Amin Shuvo', email: 'shuvo.it@hameemgroup.com', role: 'Super Admin' }, action: 'Update Role', module: 'Administration', resource: 'Role: HR Manager', details: 'Modified permissions for Payroll module', status: 'success', ipAddress: '192.168.1.10', location: 'Dhaka, BD' },
  { id: 'log_3', timestamp: '2024-02-15T11:00:45', user: { name: 'Bob Smith', email: 'bob@weavo.com', role: 'HR Manager' }, action: 'Delete Employee', module: 'HCM', resource: 'Emp: #4582', details: 'Attempted to delete active employee record', status: 'failure', ipAddress: '10.0.5.22', location: 'Gazipur, BD' },
  { id: 'log_4', timestamp: '2024-02-15T11:15:20', user: { name: 'Alice Johnson', email: 'alice@weavo.com', role: 'Production Manager' }, action: 'Export Report', module: 'Production', resource: 'Daily Output Report', details: 'Downloaded PDF export of daily sewing output', status: 'success', ipAddress: '10.0.5.15', location: 'Gazipur, BD' },
  { id: 'log_5', timestamp: '2024-02-15T11:20:05', user: { name: 'System', email: 'system@weavo.com', role: 'System' }, action: 'Auto-Backup', module: 'System', resource: 'Database', details: 'Scheduled hourly backup completed', status: 'success', ipAddress: 'localhost', location: 'Server' },
  { id: 'log_6', timestamp: '2024-02-15T11:45:00', user: { name: 'Diana Prince', email: 'diana@weavo.com', role: 'Store Manager' }, action: 'Stock Adjustment', module: 'Inventory', resource: 'Fabric Roll #5521', details: 'Manual adjustment of stock level (-50 yds)', status: 'warning', ipAddress: '10.0.6.11', location: 'Chittagong, BD' },
];

export const SYSTEM_SERVICES: SystemService[] = [
  { id: 'api', name: 'API Gateway', status: 'operational', latency: '24ms', uptime: '99.99%', iconName: 'Globe' },
  { id: 'db', name: 'Primary Database', status: 'operational', latency: '12ms', uptime: '99.99%', iconName: 'Database' },
  { id: 'auth', name: 'Authentication Services', status: 'operational', latency: '45ms', uptime: '99.95%', iconName: 'Shield' },
  { id: 'storage', name: 'Object Storage', status: 'operational', latency: '89ms', uptime: '99.99%', iconName: 'Server' },
  { id: 'workers', name: 'Background Workers', status: 'degraded', latency: '150ms', uptime: '98.50%', iconName: 'Activity' },
];

export const ROLE_USER_ASSIGNMENTS: Record<string, string[]> = {
  'super_admin': ['u1', 'u2'],
  'hr_manager': ['u3', 'u4', 'u5'],
  'prod_manager': ['u6', 'u7'],
  'employee': ['u8'],
};

export const MOCK_ROLE_USERS = [
  { id: 'u1', name: 'Alice Johnson', email: 'alice@weavo.com' },
  { id: 'u2', name: 'Bob Smith', email: 'bob@weavo.com' },
  { id: 'u3', name: 'Charlie Brown', email: 'charlie@weavo.com' },
  { id: 'u4', name: 'Diana Prince', email: 'diana@weavo.com' },
  { id: 'u5', name: 'Evan Wright', email: 'evan@weavo.com' },
  { id: 'u6', name: 'Fiona Gallagher', email: 'fiona@weavo.com' },
  { id: 'u7', name: 'George Miller', email: 'george@weavo.com' },
  { id: 'u8', name: 'Hannah Scott', email: 'hannah@weavo.com' },
];