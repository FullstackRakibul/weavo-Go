import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../core/services/api/base-api.service';
import { HttpService } from '../../../core/services/api/http.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';
import {
  AdminUser,
  Role,
  Permission,
  AuditLog,
  ActiveSession,
  SystemStatus,
  OverviewStats,
} from '../models/administration.models';

@Injectable({ providedIn: 'root' })
export class AdministrationService extends BaseApiService<AdminUser> {
  private http = inject(HttpService);

  protected getBaseEndpoint(): string {
    return API_ENDPOINTS.ADMINISTRATION.USERS;
  }

  protected getMockData(): AdminUser[] {
    return [
      {
        id: 'usr-001',
        firstName: 'Rahajul',
        lastName: 'Amin Shuvo',
        email: 'rabbi.ADMINISTRATION@weavogo.com',
        department: 'IT',
        status: 'active',
        assignments: [
          {
            id: 'asgn-001',
            roleId: 'role-001',
            businessUnitId: 'bu-001',
            assignedDate: '2024-01-01',
            assignedBy: 'System',
          },
        ],
        directPermissions: ['Override Payroll Lock', 'Emergency System Shutdown'],
        createdDate: '2024-01-01',
        lastLogin: '2024-04-20T10:30:00Z',
      },
      {
        id: 'usr-002',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@weavogo.com',
        department: 'HCM',
        status: 'active',
        assignments: [
          {
            id: 'asgn-002',
            roleId: 'role-002',
            businessUnitId: 'bu-001',
            assignedDate: '2024-02-15',
            assignedBy: 'usr-001',
          },
        ],
        directPermissions: [],
        createdDate: '2024-02-15',
        lastLogin: '2024-04-19T14:22:00Z',
      },
      {
        id: 'usr-003',
        firstName: 'Michael',
        lastName: 'Brown',
        email: 'michael.brown@weavogo.com',
        department: 'Production',
        status: 'inactive',
        assignments: [],
        directPermissions: [],
        createdDate: '2024-03-01',
        lastLogin: '2024-04-10T09:15:00Z',
      },
    ];
  }

  // ─── Role Management ───────────────────────────────────────────

  /**
   * Get all roles
   */
  getRoles(): Observable<Role[]> {
    return this.http.get<Role[]>(API_ENDPOINTS.ADMINISTRATION.ROLES);
  }

  /**
   * Get role by ID
   */
  getRoleById(roleId: string): Observable<Role> {
    return this.http.get<Role>(API_ENDPOINTS.ADMINISTRATION.ROLE_BY_ID(roleId));
  }

  /**
   * Create a new role
   */
  createRole(role: Omit<Role, 'id' | 'createdDate' | 'modifiedDate'>): Observable<Role> {
    return this.http.post<Role>(
      API_ENDPOINTS.ADMINISTRATION.ROLES,
      role
    );
  }

  /**
   * Update an existing role
   */
  updateRole(roleId: string, data: Partial<Role>): Observable<Role> {
    return this.http.put<Role>(
      API_ENDPOINTS.ADMINISTRATION.ROLE_BY_ID(roleId),
      data
    );
  }

  /**
   * Delete a role
   */
  deleteRole(roleId: string): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.ADMINISTRATION.ROLE_BY_ID(roleId));
  }

  // ─── Permission Management ────────────────────────────────────

  /**
   * Get all permissions
   */
  getPermissions(): Observable<Permission[]> {
    return this.http.get<Permission[]>(API_ENDPOINTS.ADMINISTRATION.PERMISSIONS);
  }

  /**
   * Get permissions for a specific role
   */
  getRolePermissions(roleId: string): Observable<Permission[]> {
    return this.http.get<Permission[]>(API_ENDPOINTS.ADMINISTRATION.ROLE_PERMISSIONS(roleId));
  }

  /**
   * Update permissions for a role
   */
  updateRolePermissions(
    roleId: string,
    permissionIds: string[]
  ): Observable<{ message: string }> {
    return this.http.put(
      API_ENDPOINTS.ADMINISTRATION.ROLE_PERMISSIONS(roleId),
      { permissionIds }
    );
  }

  /**
   * Get roles assigned to a specific user
   */
  getUserRoles(userId: string): Observable<Role[]> {
    return this.http.get<Role[]>(API_ENDPOINTS.ADMINISTRATION.USER_ROLES(userId));
  }

  /**
   * Assign roles to a user
   */
  assignUserRoles(
    userId: string,
    roleIds: string[]
  ): Observable<{ message: string }> {
    return this.http.put(
      API_ENDPOINTS.ADMINISTRATION.USER_ROLES(userId),
      { roleIds }
    );
  }

  // ─── Audit Logs ────────────────────────────────────────────────

  /**
   * Get audit logs with optional filters
   */
  getAuditLogs(filters?: Record<string, string | number | boolean>): Observable<AuditLog[]> {
    if (filters && Object.keys(filters).length > 0) {
      return this.http.get<AuditLog[]>(
        API_ENDPOINTS.ADMINISTRATION.AUDIT_LOGS,
        filters
      );
    }
    return this.http.get<AuditLog[]>(API_ENDPOINTS.ADMINISTRATION.AUDIT_LOGS);
  }

  // ─── Active Sessions ──────────────────────────────────────────

  /**
   * Get all active sessions
   */
  getActiveSessions(): Observable<ActiveSession[]> {
    return this.http.get<ActiveSession[]>(API_ENDPOINTS.ADMINISTRATION.SESSIONS);
  }

  /**
   * Revoke an active session
   */
  revokeSession(sessionId: string): Observable<{ message: string }> {
    return this.http.post(
      API_ENDPOINTS.ADMINISTRATION.SESSION_REVOKE(sessionId),
      {}
    );
  }

  // ─── System Status ────────────────────────────────────────────

  /**
   * Get overview statistics
   */
  getOverviewStats(): Observable<OverviewStats> {
    return this.http.get<OverviewStats>(API_ENDPOINTS.ADMINISTRATION.OVERVIEW_STATS);
  }

  /**
   * Get system health status
   */
  getSystemHealth(): Observable<SystemStatus> {
    // TODO: Update endpoint when backend has dedicated /system-status endpoint
    // For now, using OVERVIEW_STATS as placeholder
    return this.http.get<SystemStatus>(API_ENDPOINTS.ADMINISTRATION.OVERVIEW_STATS);
  }
}
