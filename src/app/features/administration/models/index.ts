/**
 * Administration Module — Model Barrel Export
 *
 * New code should import from rbac.model.ts (aligned with backend DTOs).
 * Legacy models are re-exported selectively to avoid naming conflicts.
 */
export * from './rbac.model';

// Re-export legacy interfaces/types (type-only to satisfy isolatedModules)
export type {
  User,
  UserRoleAssignment,
  DirectPermission,
  BusinessUnit,
  Role,
  PermissionResource,
  CrudPermission,
  RolePermissions,
  AuditLog,
  ActiveSession,
  ServiceStatus,
} from './administration.model';
