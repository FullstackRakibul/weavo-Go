/**
 * ══════════════════════════════════════════════════════════════════
 * ADMINISTRATION SERVICE — Angular ↔ RBAC API
 *
 * Single service for ALL Administration RBAC HTTP calls.
 * Each method maps 1:1 to a backend Minimal-API endpoint.
 *
 * API Prefix: /api/v1/rbac (prepended by HttpService)
 * Auth: Bearer Token (handled by AuthInterceptor)
 *
 * All responses are unwrapped via HttpService (ApiResponseDto<T>).
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpService } from '../../../core/services/api/http.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';
import {
  // DTOs
  PermissionDto,
  RoleDto,
  CreateRoleRequest,
  UpdateRoleRequest,
  RolePermissionDto,
  AssignRolePermissionRequest,
  AdminUserDto,
  CreateUserRequest,
  UpdateUserRequest,
  UserUnitRoleDto,
  AssignUnitRoleRequest,
  RevokeUnitRoleRequest,
  DirectPermissionDto,
  SetDirectPermissionRequest,
  UserPermissionSummary,
  OrgUnitDto,
  CreateOrgUnitRequest,
  AuditLogDto,
  AuditLogFilterParams,
  PaginatedResponse,
  ActiveSessionDto,
  SystemHealthDto,
  AdminOverviewStats,
} from '../models/rbac.model';

@Injectable({ providedIn: 'root' })
export class AdministrationService {
  private readonly http = inject(HttpService);
  private readonly EP = API_ENDPOINTS.ADMINISTRATION;

  // ═══════════════════════════════════════════════════════════════════
  //  OVERVIEW STATS
  //  GET /rbac/overview/stats
  // ═══════════════════════════════════════════════════════════════════

  /** Get admin dashboard overview statistics */
  getOverviewStats(): Observable<AdminOverviewStats> {
    return this.http.get<AdminOverviewStats>(this.EP.OVERVIEW_STATS);
  }

  // ═══════════════════════════════════════════════════════════════════
  //  PERMISSIONS CATALOG
  //  GET  /rbac/permissions
  //  GET  /rbac/permissions/{id}
  // ═══════════════════════════════════════════════════════════════════

  /** Get all available permissions (deduplicated) */
  getPermissions(): Observable<PermissionDto[]> {
    return this.http.get<PermissionDto[]>(this.EP.PERMISSIONS);
  }

  /** Get specific permission by ID */
  getPermissionById(id: number): Observable<PermissionDto> {
    return this.http.get<PermissionDto>(this.EP.PERMISSION_BY_ID(id));
  }

  // ═══════════════════════════════════════════════════════════════════
  //  ROLES MANAGEMENT
  //  GET    /rbac/roles
  //  GET    /rbac/roles/{id}
  //  POST   /rbac/roles
  //  PUT    /rbac/roles/{id}
  //  DELETE /rbac/roles/{id}
  // ═══════════════════════════════════════════════════════════════════

  /** Get all roles */
  getRoles(): Observable<RoleDto[]> {
    return this.http.get<RoleDto[]>(this.EP.ROLES);
  }

  /** Get specific role by ID */
  getRoleById(id: string): Observable<RoleDto> {
    return this.http.get<RoleDto>(this.EP.ROLE_BY_ID(id));
  }

  /** Create new role */
  createRole(data: CreateRoleRequest): Observable<RoleDto> {
    return this.http.post<RoleDto>(this.EP.ROLES, data);
  }

  /** Update existing role */
  updateRole(id: string, data: UpdateRoleRequest): Observable<RoleDto> {
    return this.http.put<RoleDto>(this.EP.ROLE_BY_ID(id), data);
  }

  /** Delete role */
  deleteRole(id: string): Observable<void> {
    return this.http.delete<void>(this.EP.ROLE_BY_ID(id));
  }

  // ═══════════════════════════════════════════════════════════════════
  //  ROLE PERMISSIONS
  //  GET    /rbac/roles/{roleId}/permissions
  //  POST   /rbac/roles/{roleId}/permissions
  //  DELETE /rbac/roles/{roleId}/permissions/{permId}
  //  PUT    /rbac/roles/{roleId}/permissions  (bulk sync)
  // ═══════════════════════════════════════════════════════════════════

  /** Get permissions assigned to a role */
  getRolePermissions(roleId: string): Observable<RolePermissionDto[]> {
    return this.http.get<RolePermissionDto[]>(this.EP.ROLE_PERMISSIONS(roleId));
  }

  /** Assign a single permission to a role */
  assignRolePermission(roleId: string, data: AssignRolePermissionRequest): Observable<RolePermissionDto> {
    return this.http.post<RolePermissionDto>(this.EP.ASSIGN_ROLE_PERMISSION(roleId), data);
  }

  /** Remove a single permission from a role */
  removeRolePermission(roleId: string, permissionId: number): Observable<void> {
    return this.http.delete<void>(this.EP.REMOVE_ROLE_PERMISSION(roleId, permissionId));
  }

  /** Bulk sync: replace all permissions for a role at once */
  syncRolePermissions(roleId: string, permissionIds: number[]): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(
      this.EP.ROLE_PERMISSIONS(roleId),
      { permissionIds }
    );
  }

  // ═══════════════════════════════════════════════════════════════════
  //  USERS MANAGEMENT
  //  GET    /rbac/users
  //  GET    /rbac/users/{id}
  //  POST   /rbac/users
  //  PUT    /rbac/users/{id}
  //  DELETE /rbac/users/{id}
  // ═══════════════════════════════════════════════════════════════════

  /** Get all users (with optional query params) */
  getUsers(params?: { page?: number; pageSize?: number; search?: string }): Observable<AdminUserDto[]> {
    return this.http.get<AdminUserDto[]>(this.EP.USERS, params as Record<string, unknown>);
  }

  /** Get specific user by ID */
  getUserById(id: string): Observable<AdminUserDto> {
    return this.http.get<AdminUserDto>(this.EP.USER_BY_ID(id));
  }

  /** Create new user */
  createUser(data: CreateUserRequest): Observable<AdminUserDto> {
    return this.http.post<AdminUserDto>(this.EP.USERS, data);
  }

  /** Update user */
  updateUser(id: string, data: UpdateUserRequest): Observable<AdminUserDto> {
    return this.http.put<AdminUserDto>(this.EP.USER_BY_ID(id), data);
  }

  /** Delete/deactivate user */
  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(this.EP.USER_BY_ID(id));
  }

  // ═══════════════════════════════════════════════════════════════════
  //  USER UNIT ROLES
  //  GET  /rbac/users/{userId}/unit-roles
  //  POST /rbac/users/{userId}/unit-roles
  //  POST /rbac/users/{userId}/unit-roles/revoke
  // ═══════════════════════════════════════════════════════════════════

  /** Get unit roles for a user */
  getUserUnitRoles(userId: string): Observable<UserUnitRoleDto[]> {
    return this.http.get<UserUnitRoleDto[]>(this.EP.USER_UNIT_ROLES(userId));
  }

  /** Assign a unit role to a user */
  assignUnitRole(userId: string, data: AssignUnitRoleRequest): Observable<UserUnitRoleDto> {
    return this.http.post<UserUnitRoleDto>(this.EP.ASSIGN_UNIT_ROLE(userId), data);
  }

  /** Revoke a unit role from a user */
  revokeUnitRole(userId: string, data: RevokeUnitRoleRequest): Observable<void> {
    return this.http.post<void>(this.EP.REVOKE_UNIT_ROLE(userId), data);
  }

  // ═══════════════════════════════════════════════════════════════════
  //  USER DIRECT PERMISSIONS
  //  GET    /rbac/users/{userId}/direct-permissions
  //  POST   /rbac/users/{userId}/direct-permissions
  //  DELETE /rbac/users/{userId}/direct-permissions/{permId}
  // ═══════════════════════════════════════════════════════════════════

  /** Get direct permissions for a user */
  getUserDirectPermissions(userId: string): Observable<DirectPermissionDto[]> {
    return this.http.get<DirectPermissionDto[]>(this.EP.USER_DIRECT_PERMISSIONS(userId));
  }

  /** Grant a direct permission to a user */
  grantDirectPermission(userId: string, data: SetDirectPermissionRequest): Observable<DirectPermissionDto> {
    return this.http.post<DirectPermissionDto>(this.EP.SET_DIRECT_PERMISSION(userId), data);
  }

  /** Revoke a direct permission from a user */
  revokeDirectPermission(userId: string, permissionId: number): Observable<void> {
    return this.http.delete<void>(this.EP.REMOVE_DIRECT_PERMISSION(userId, permissionId));
  }

  // ═══════════════════════════════════════════════════════════════════
  //  USER EFFECTIVE PERMISSIONS
  //  GET /rbac/users/{userId}/permissions
  // ═══════════════════════════════════════════════════════════════════

  /** Get effective permissions (combined from roles + direct) */
  getUserEffectivePermissions(userId: string): Observable<UserPermissionSummary> {
    return this.http.get<UserPermissionSummary>(this.EP.USER_PERMISSIONS_SUMMARY(userId));
  }

  // ═══════════════════════════════════════════════════════════════════
  //  ORGANIZATION UNITS
  //  GET    /rbac/org-units
  //  GET    /rbac/org-units/tree
  //  GET    /rbac/org-units/{id}
  //  POST   /rbac/org-units
  //  PUT    /rbac/org-units/{id}
  //  DELETE /rbac/org-units/{id}
  // ═══════════════════════════════════════════════════════════════════

  /** Get all organization units (flat list) */
  getOrgUnits(): Observable<OrgUnitDto[]> {
    return this.http.get<OrgUnitDto[]>(this.EP.ORG_UNITS);
  }

  /** Get organization unit tree (hierarchical) */
  getOrgUnitTree(): Observable<OrgUnitDto[]> {
    return this.http.get<OrgUnitDto[]>(this.EP.ORG_UNITS_TREE);
  }

  /** Get organization unit by ID */
  getOrgUnitById(id: number): Observable<OrgUnitDto> {
    return this.http.get<OrgUnitDto>(this.EP.ORG_UNIT_BY_ID(id));
  }

  /** Create organization unit */
  createOrgUnit(data: CreateOrgUnitRequest): Observable<OrgUnitDto> {
    return this.http.post<OrgUnitDto>(this.EP.ORG_UNITS, data);
  }

  /** Update organization unit */
  updateOrgUnit(id: number, data: Partial<CreateOrgUnitRequest & { isActive: boolean }>): Observable<OrgUnitDto> {
    return this.http.put<OrgUnitDto>(this.EP.ORG_UNIT_BY_ID(id), data);
  }

  /** Delete organization unit */
  deleteOrgUnit(id: number): Observable<void> {
    return this.http.delete<void>(this.EP.ORG_UNIT_BY_ID(id));
  }

  // ═══════════════════════════════════════════════════════════════════
  //  AUDIT LOGS
  //  GET /rbac/audit-logs
  //  GET /rbac/audit-logs/export
  // ═══════════════════════════════════════════════════════════════════

  /** Get paginated audit logs with optional filters */
  getAuditLogs(filters?: AuditLogFilterParams): Observable<PaginatedResponse<AuditLogDto>> {
    const params = filters ? this.cleanParams(filters) : undefined;
    return this.http.get<PaginatedResponse<AuditLogDto>>(this.EP.AUDIT_LOGS, params);
  }

  /** Export audit logs as CSV or Excel file */
  exportAuditLogs(filters?: AuditLogFilterParams & { format?: 'csv' | 'xlsx' }): Observable<Blob> {
    const params = filters ? this.cleanParams(filters) : undefined;
    return this.http.download(this.EP.AUDIT_LOG_EXPORT, params);
  }

  // ═══════════════════════════════════════════════════════════════════
  //  SESSIONS MANAGEMENT
  //  GET  /rbac/sessions
  //  POST /rbac/sessions/{sessionId}/revoke
  //  POST /rbac/sessions/revoke-all
  // ═══════════════════════════════════════════════════════════════════

  /** Get all active sessions */
  getActiveSessions(): Observable<ActiveSessionDto[]> {
    return this.http.get<ActiveSessionDto[]>(this.EP.SESSIONS);
  }

  /** Revoke a specific session */
  revokeSession(sessionId: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(this.EP.SESSION_REVOKE(sessionId), {});
  }

  /** Revoke all sessions except current */
  revokeAllSessions(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(this.EP.SESSION_REVOKE_ALL, {});
  }

  // ═══════════════════════════════════════════════════════════════════
  //  SYSTEM STATUS
  //  GET /rbac/system-status
  // ═══════════════════════════════════════════════════════════════════

  /** Get system health and status */
  getSystemHealth(): Observable<SystemHealthDto> {
    return this.http.get<SystemHealthDto>(this.EP.SYSTEM_STATUS);
  }

  // ═══════════════════════════════════════════════════════════════════
  //  HELPERS
  // ═══════════════════════════════════════════════════════════════════

  /** Strip undefined/null/empty values from filter params before sending */
  private cleanParams(obj: object): Record<string, string | number | boolean> {
    const result: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined && value !== null && value !== '') {
        result[key] = value as string | number | boolean;
      }
    }
    return result;
  }
}
