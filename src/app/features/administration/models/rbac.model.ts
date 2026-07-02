/**
 * ══════════════════════════════════════════════════════════════════
 * RBAC MODELS — Aligned with Calcifer.Api.Rbac.DTOs
 *
 * These interfaces mirror the .NET backend DTOs 1:1.
 * Property names use camelCase (JSON serialization convention).
 * ══════════════════════════════════════════════════════════════════
 */

// ════════════════════════════════════════════════════════════════════
//  PERMISSION
// ════════════════════════════════════════════════════════════════════

export interface PermissionDto {
  id: number;
  module: string;
  resource: string;
  action: string;
  description?: string;
  /** Canonical key: "Module:Resource:Action" */
  key: string;
}

// ════════════════════════════════════════════════════════════════════
//  ROLE PERMISSION
// ════════════════════════════════════════════════════════════════════

export interface AssignRolePermissionRequest {
  permissionId: number;
}

export interface RolePermissionDto {
  roleId: string;
  roleName: string;
  permissionId: number;
  module: string;
  resource: string;
  action: string;
}

// ════════════════════════════════════════════════════════════════════
//  USER UNIT ROLE
// ════════════════════════════════════════════════════════════════════

export interface AssignUnitRoleRequest {
  roleId: string;
  unitId: number;
  validFrom?: string;   // ISO date
  validTo?: string;     // ISO date
}

export interface RevokeUnitRoleRequest {
  roleId: string;
  unitId: number;
}

export interface UserUnitRoleDto {
  userId: string;
  roleId: string;
  roleName: string;
  unitId: number;
  unitName: string;
  validFrom?: string;
  validTo?: string;
  isActive: boolean;
}

// ════════════════════════════════════════════════════════════════════
//  DIRECT PERMISSION
// ════════════════════════════════════════════════════════════════════

export interface SetDirectPermissionRequest {
  permissionId: number;
  isGranted: boolean;
  expiresAt?: string;   // ISO date
}

export interface DirectPermissionDto {
  userId: string;
  permissionId: number;
  module: string;
  resource: string;
  action: string;
  isGranted: boolean;
  grantedBy?: string;
  expiresAt?: string;
}

// ════════════════════════════════════════════════════════════════════
//  EFFECTIVE PERMISSION SUMMARY
// ════════════════════════════════════════════════════════════════════

export interface UserPermissionSummary {
  userId: string;
  userName: string;
  email: string;
  roles: string[];
  effectivePermissions: string[];   // "Module:Resource:Action" keys
  directOverrides: DirectPermissionDto[];
  cacheGeneratedAt: string;         // ISO date
  cacheIsStale: boolean;
}

// ════════════════════════════════════════════════════════════════════
//  ORG UNIT
// ════════════════════════════════════════════════════════════════════

export interface CreateOrgUnitRequest {
  name: string;
  code?: string;
  level?: string;
  parentId?: number;
}

export interface OrgUnitDto {
  id: number;
  name: string;
  code?: string;
  level?: string;
  parentId?: number;
  children: OrgUnitDto[];
}

// ════════════════════════════════════════════════════════════════════
//  ROLE (extended for UI — wraps Identity Role + RBAC permissions)
// ════════════════════════════════════════════════════════════════════

export interface RoleDto {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  usersCount: number;
  permissionCount: number;
  lastUpdated: string;
}

export interface CreateRoleRequest {
  name: string;
  description: string;
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
}

// ════════════════════════════════════════════════════════════════════
//  USER (extended for Admin UI)
// ════════════════════════════════════════════════════════════════════

export interface AdminUserDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department?: string;
  baseUnitId?: number;
  baseUnitName?: string;
  status: 'active' | 'inactive' | 'pending' | 'locked';
  joinedDate: string;
  lastLogin?: string;
  avatarUrl?: string;
  unitRoles: UserUnitRoleDto[];
  directPermissions: DirectPermissionDto[];
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department?: string;
  baseUnitId?: number;
  password: string;
}

export interface UpdateUserRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
  department?: string;
  baseUnitId?: number;
  status?: 'active' | 'inactive' | 'locked';
}

// ════════════════════════════════════════════════════════════════════
//  AUDIT LOG
// ════════════════════════════════════════════════════════════════════

export interface AuditLogDto {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  module: string;
  resource: string;
  resourceId?: string;
  details: string;
  status: 'success' | 'failure' | 'warning';
  ipAddress: string;
  location?: string;
  oldValue?: string;
  newValue?: string;
}

export interface AuditLogFilterParams {
  search?: string;
  module?: string;
  action?: string;
  status?: string;
  userId?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ════════════════════════════════════════════════════════════════════
//  ACTIVE SESSION
// ════════════════════════════════════════════════════════════════════

export interface ActiveSessionDto {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  deviceModel: string;
  browser: string;
  ipAddress: string;
  location?: string;
  loginTime: string;
  lastActive: string;
  status: 'active' | 'idle' | 'inactive';
  isCurrent: boolean;
}

// ════════════════════════════════════════════════════════════════════
//  SYSTEM STATUS
// ════════════════════════════════════════════════════════════════════

export type ServiceStatusType = 'operational' | 'degraded' | 'down' | 'maintenance';

export interface ServiceStatusDto {
  id: string;
  name: string;
  status: ServiceStatusType;
  latency: string;
  uptime: string;
  iconType: string;
}

export interface SystemHealthDto {
  services: ServiceStatusDto[];
  overallStatus: ServiceStatusType;
  lastChecked: string;
}

// ════════════════════════════════════════════════════════════════════
//  ADMIN OVERVIEW STATS
// ════════════════════════════════════════════════════════════════════

export interface AdminOverviewStats {
  activeUsers: number;
  totalUsers: number;
  rolesCount: number;
  auditEventsLast7Days: number;
  activeSessionsCount: number;
  systemUptime: string;
}
