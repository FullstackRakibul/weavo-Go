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

export interface PermissionResource {
  id: string;
  name: string;
  module: string;
  description: string;
}

export interface CrudPermission {
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
}

export type RolePermissions = Record<string, CrudPermission>;

export interface AuditLog {
  id: string;
  timestamp: string;
  user: {
    name: string;
    email: string;
    role: string;
  };
  action: string;
  module: string;
  resource: string;
  details: string;
  status: 'success' | 'failure' | 'warning';
  ipAddress: string;
  location: string;
}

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

export type ServiceStatusType = 'operational' | 'degraded' | 'down' | 'maintenance';

export interface ServiceStatus {
  id: string;
  name: string;
  status: ServiceStatusType;
  latency: string;
  uptime: string;
  iconType: string;
}
