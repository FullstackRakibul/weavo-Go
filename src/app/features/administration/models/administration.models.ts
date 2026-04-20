/**
 * Administration Module Models
 * Defines interfaces for admin-related entities
 */

export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  status: 'active' | 'inactive' | 'locked';
  assignments: RoleAssignment[];
  directPermissions: string[];
  createdDate?: string;
  lastLogin?: string;
}

export interface RoleAssignment {
  id: string;
  roleId: string;
  businessUnitId: string;
  assignedDate: string;
  assignedBy: string;
}

export interface Role {
  id: string;
  name: string;
  code: string;
  description: string;
  permissions: string[];
  isActive: boolean;
  createdDate: string;
  modifiedDate: string;
}

export interface Permission {
  id: string;
  name: string;
  code: string;
  module: string;
  description?: string;
  category: 'read' | 'create' | 'update' | 'delete' | 'approve' | 'export';
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  module: string;
  action: string;
  entity: string;
  entityId: string;
  oldValue?: string;
  newValue?: string;
  status: 'success' | 'failure';
  timestamp: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface ActiveSession {
  id: string;
  userId: string;
  userName: string;
  loginTime: string;
  lastActivity: string;
  ipAddress: string;
  browser: string;
  device: string;
  status: 'active' | 'idle';
}

export interface SystemStatus {
  databaseStatus: 'online' | 'offline' | 'degraded';
  apiStatus: 'online' | 'offline' | 'degraded';
  cacheStatus: 'online' | 'offline';
  lastHealthCheck: string;
  uptimePercentage: number;
  activeSessions: number;
  totalRequests: number;
}
