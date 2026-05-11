/**
 * ══════════════════════════════════════════════════════════════════
 * RBAC API SERVICE — Angular ↔ Calcifer.Api.Rbac
 *
 * Single service for ALL RBAC HTTP calls. Each method maps 1:1 to
 * a backend Minimal-API endpoint under /rbac/*.
 *
 * All responses are unwrapped via HttpService (ApiResponseDto<T>).
 * Components should NOT call this directly — use the domain-specific
 * store services (RbacUserStore, RbacRoleStore, etc.) instead.
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpService } from '../../../core/services/api/http.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';
import {
  // Models
  PermissionDto,
  RolePermissionDto,
  AssignRolePermissionRequest,
  UserUnitRoleDto,
  AssignUnitRoleRequest,
  RevokeUnitRoleRequest,
  DirectPermissionDto,
  SetDirectPermissionRequest,
  UserPermissionSummary,
  OrgUnitDto,
  CreateOrgUnitRequest,
  RoleDto,
  CreateRoleRequest,
  UpdateRoleRequest,
  AdminUserDto,
  CreateUserRequest,
  UpdateUserRequest,
  AuditLogDto,
  AuditLogFilterParams,
  PaginatedResponse,
  ActiveSessionDto,
  SystemHealthDto,
  AdminOverviewStats,
} from '../models/rbac.model';

@Injectable({ providedIn: 'root' })
export class RbacApiService {
  private readonly http = inject(HttpService);

  // ─── Overview ────────────────────────────────────────────────────
  getOverviewStats(): Observable<AdminOverviewStats> {
    return this.http.get<AdminOverviewStats>(API_ENDPOINTS.ADMINISTRATION.OVERVIEW_STATS);
  }

  // ─── Permissions Catalog ─────────────────────────────────────────
  getPermissions(): Observable<PermissionDto[]> {
    return this.http.get<PermissionDto[]>(API_ENDPOINTS.ADMINISTRATION.PERMISSIONS);
  }

  getPermissionById(id: number): Observable<PermissionDto> {
    return this.http.get<PermissionDto>(API_ENDPOINTS.ADMINISTRATION.PERMISSION_BY_ID(id));
  }

  // ─── Roles ───────────────────────────────────────────────────────
  getRoles(): Observable<RoleDto[]> {
    return this.http.get<RoleDto[]>(API_ENDPOINTS.ADMINISTRATION.ROLES);
  }

  getRoleById(id: string): Observable<RoleDto> {
    return this.http.get<RoleDto>(API_ENDPOINTS.ADMINISTRATION.ROLE_BY_ID(id));
  }

  createRole(data: CreateRoleRequest): Observable<RoleDto> {
    return this.http.post<RoleDto>(API_ENDPOINTS.ADMINISTRATION.ROLES, data);
  }

  updateRole(id: string, data: UpdateRoleRequest): Observable<RoleDto> {
    return this.http.put<RoleDto>(API_ENDPOINTS.ADMINISTRATION.ROLE_BY_ID(id), data);
  }

  deleteRole(id: string): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.ADMINISTRATION.ROLE_BY_ID(id));
  }

  // ─── Role → Permissions ──────────────────────────────────────────
  getRolePermissions(roleId: string): Observable<RolePermissionDto[]> {
    return this.http.get<RolePermissionDto[]>(
      API_ENDPOINTS.ADMINISTRATION.ROLE_PERMISSIONS(roleId)
    );
  }

  assignRolePermission(roleId: string, data: AssignRolePermissionRequest): Observable<RolePermissionDto> {
    return this.http.post<RolePermissionDto>(
      API_ENDPOINTS.ADMINISTRATION.ASSIGN_ROLE_PERMISSION(roleId), data
    );
  }

  removeRolePermission(roleId: string, permissionId: number): Observable<void> {
    return this.http.delete<void>(
      API_ENDPOINTS.ADMINISTRATION.REMOVE_ROLE_PERMISSION(roleId, permissionId)
    );
  }

  /**
   * Bulk-sync: replace all permissions for a role at once.
   * Backend: PUT /rbac/roles/{roleId}/permissions  body: { permissionIds: number[] }
   */
  syncRolePermissions(roleId: string, permissionIds: number[]): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(
      API_ENDPOINTS.ADMINISTRATION.ROLE_PERMISSIONS(roleId),
      { permissionIds }
    );
  }

  // ─── Users ───────────────────────────────────────────────────────
  getUsers(): Observable<AdminUserDto[]> {
    return this.http.get<AdminUserDto[]>(API_ENDPOINTS.ADMINISTRATION.USERS);
  }

  getUserById(id: string): Observable<AdminUserDto> {
    return this.http.get<AdminUserDto>(API_ENDPOINTS.ADMINISTRATION.USER_BY_ID(id));
  }

  createUser(data: CreateUserRequest): Observable<AdminUserDto> {
    return this.http.post<AdminUserDto>(API_ENDPOINTS.ADMINISTRATION.USERS, data);
  }

  updateUser(id: string, data: UpdateUserRequest): Observable<AdminUserDto> {
    return this.http.put<AdminUserDto>(API_ENDPOINTS.ADMINISTRATION.USER_BY_ID(id), data);
  }

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.ADMINISTRATION.USER_BY_ID(id));
  }

  // ─── User → Unit Roles ──────────────────────────────────────────
  getUserUnitRoles(userId: string): Observable<UserUnitRoleDto[]> {
    return this.http.get<UserUnitRoleDto[]>(
      API_ENDPOINTS.ADMINISTRATION.USER_UNIT_ROLES(userId)
    );
  }

  assignUnitRole(userId: string, data: AssignUnitRoleRequest): Observable<UserUnitRoleDto> {
    return this.http.post<UserUnitRoleDto>(
      API_ENDPOINTS.ADMINISTRATION.ASSIGN_UNIT_ROLE(userId), data
    );
  }

  revokeUnitRole(userId: string, data: RevokeUnitRoleRequest): Observable<void> {
    return this.http.post<void>(
      API_ENDPOINTS.ADMINISTRATION.REVOKE_UNIT_ROLE(userId), data
    );
  }

  // ─── User → Direct Permissions ──────────────────────────────────
  getUserDirectPermissions(userId: string): Observable<DirectPermissionDto[]> {
    return this.http.get<DirectPermissionDto[]>(
      API_ENDPOINTS.ADMINISTRATION.USER_DIRECT_PERMISSIONS(userId)
    );
  }

  setDirectPermission(userId: string, data: SetDirectPermissionRequest): Observable<DirectPermissionDto> {
    return this.http.post<DirectPermissionDto>(
      API_ENDPOINTS.ADMINISTRATION.SET_DIRECT_PERMISSION(userId), data
    );
  }

  removeDirectPermission(userId: string, permissionId: number): Observable<void> {
    return this.http.delete<void>(
      API_ENDPOINTS.ADMINISTRATION.REMOVE_DIRECT_PERMISSION(userId, permissionId)
    );
  }

  // ─── User → Effective Permissions (Cached Summary) ──────────────
  getUserPermissionSummary(userId: string): Observable<UserPermissionSummary> {
    return this.http.get<UserPermissionSummary>(
      API_ENDPOINTS.ADMINISTRATION.USER_PERMISSIONS_SUMMARY(userId)
    );
  }

  // ─── Org Units ──────────────────────────────────────────────────
  getOrgUnits(): Observable<OrgUnitDto[]> {
    return this.http.get<OrgUnitDto[]>(API_ENDPOINTS.ADMINISTRATION.ORG_UNITS);
  }

  getOrgUnitTree(): Observable<OrgUnitDto[]> {
    return this.http.get<OrgUnitDto[]>(API_ENDPOINTS.ADMINISTRATION.ORG_UNITS_TREE);
  }

  getOrgUnitById(id: number): Observable<OrgUnitDto> {
    return this.http.get<OrgUnitDto>(API_ENDPOINTS.ADMINISTRATION.ORG_UNIT_BY_ID(id));
  }

  createOrgUnit(data: CreateOrgUnitRequest): Observable<OrgUnitDto> {
    return this.http.post<OrgUnitDto>(API_ENDPOINTS.ADMINISTRATION.ORG_UNITS, data);
  }

  updateOrgUnit(id: number, data: Partial<CreateOrgUnitRequest>): Observable<OrgUnitDto> {
    return this.http.put<OrgUnitDto>(API_ENDPOINTS.ADMINISTRATION.ORG_UNIT_BY_ID(id), data);
  }

  deleteOrgUnit(id: number): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.ADMINISTRATION.ORG_UNIT_BY_ID(id));
  }

  // ─── Audit Logs ─────────────────────────────────────────────────
  getAuditLogs(filters?: AuditLogFilterParams): Observable<PaginatedResponse<AuditLogDto>> {
    const params = filters ? this.cleanParams(filters) : undefined;
    return this.http.get<PaginatedResponse<AuditLogDto>>(
      API_ENDPOINTS.ADMINISTRATION.AUDIT_LOGS, params
    );
  }

  exportAuditLogs(filters?: AuditLogFilterParams): Observable<Blob> {
    const params = filters ? this.cleanParams(filters) : undefined;
    return this.http.download(API_ENDPOINTS.ADMINISTRATION.AUDIT_LOG_EXPORT, params);
  }

  // ─── Active Sessions ────────────────────────────────────────────
  getActiveSessions(): Observable<ActiveSessionDto[]> {
    return this.http.get<ActiveSessionDto[]>(API_ENDPOINTS.ADMINISTRATION.SESSIONS);
  }

  revokeSession(sessionId: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      API_ENDPOINTS.ADMINISTRATION.SESSION_REVOKE(sessionId), {}
    );
  }

  revokeAllSessions(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      API_ENDPOINTS.ADMINISTRATION.SESSION_REVOKE_ALL, {}
    );
  }

  // ─── System Status ──────────────────────────────────────────────
  getSystemHealth(): Observable<SystemHealthDto> {
    return this.http.get<SystemHealthDto>(API_ENDPOINTS.ADMINISTRATION.SYSTEM_STATUS);
  }

  // ─── Helpers ────────────────────────────────────────────────────
  private cleanParams(obj: AuditLogFilterParams): Record<string, string | number | boolean> {
    const result: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined && value !== null && value !== '') {
        result[key] = value as string | number | boolean;
      }
    }
    return result;
  }
}
