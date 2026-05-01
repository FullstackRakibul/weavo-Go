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

/**
 * Overview statistics from API
 */
export interface OverviewStats {
  activeUsers: number;
  totalUsers: number;
  rolesCount: number;
  auditEventsLast7Days: number;
  activeSessionsCount: number;
  systemUptime: string;
}

/**
 * Service status display model
 */
export type ServiceStatusType = 'operational' | 'degraded' | 'down' | 'maintenance';

export interface ServiceStatus {
  id: string;
  name: string;
  status: ServiceStatusType;
  latency: string;
  uptime: string;
  iconType: string;
}

/**
 * Legacy system status (for backward compatibility)
 */
export interface SystemStatus {
  databaseStatus: 'online' | 'offline' | 'degraded';
  apiStatus: 'online' | 'offline' | 'degraded';
  cacheStatus: 'online' | 'offline';
  lastHealthCheck: string;
  uptimePercentage: number;
  activeSessions: number;
  totalRequests: number;
}

/**
 * System Status API response from /rbac/administration/system-status
 */
export interface SystemStatusResponse {
  databaseHealthy: boolean;
  cacheHealthy: boolean;
  systemUptime: string;
  activeUsers: number;
  activeSessions: number;
  totalRequests: number;
  averageResponseTime: number;
  lastHealthCheck: string;
  additionalMetrics: {
    DatabaseConnected: boolean;
    CacheAvailable: boolean;
    Timestamp: string;
    Environment: string;
  };
}

/**
 * System Health for display
 */
export interface SystemHealth {
  databaseHealthy: boolean;
  cacheHealthy: boolean;
  systemUptime: string;
  activeUsers: number;
  activeSessions: number;
  totalRequests: number;
  averageResponseTime: number;
  lastHealthCheck: string;
  environment: string;
}
