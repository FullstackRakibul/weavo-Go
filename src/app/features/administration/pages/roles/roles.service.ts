import { Injectable, signal, computed } from '@angular/core';
import { Role, PermissionResource, RolePermissions } from '../../models/administration.model';

export interface RoleDetail extends Role {
  isSystem: boolean;
  usersCount: number;
  lastUpdated: string;
}

interface SimpleUser {
  id: string;
  name: string;
  email: string;
}

const MOCK_USERS: SimpleUser[] = [
  { id: 'u1', name: 'Alice Johnson', email: 'alice@weavo.com' },
  { id: 'u2', name: 'Bob Smith', email: 'bob@weavo.com' },
  { id: 'u3', name: 'Charlie Brown', email: 'charlie@weavo.com' },
  { id: 'u4', name: 'Diana Prince', email: 'diana@weavo.com' },
  { id: 'u5', name: 'Evan Wright', email: 'evan@weavo.com' },
  { id: 'u6', name: 'Fiona Gallagher', email: 'fiona@weavo.com' },
  { id: 'u7', name: 'George Miller', email: 'george@weavo.com' },
  { id: 'u8', name: 'Hannah Scott', email: 'hannah@weavo.com' },
];

const RESOURCES: PermissionResource[] = [
  // HCM
  { id: 'hcm_employees', name: 'Employee Database', module: 'HCM', description: 'Access employee records' },
  { id: 'hcm_payroll', name: 'Payroll Processing', module: 'HCM', description: 'Process salaries and benefits' },
  { id: 'hcm_attendance', name: 'Time & Attendance', module: 'HCM', description: 'Manage shifts and attendance' },
  // Merchandising
  { id: 'merch_orders', name: 'Order Management', module: 'Merchandising', description: 'Manage buyer orders' },
  { id: 'merch_costing', name: 'Costing', module: 'Merchandising', description: 'Product costing sheets' },
  // Production
  { id: 'prod_planning', name: 'Production Planning', module: 'Production', description: 'Plan production capacity' },
  { id: 'prod_floor', name: 'Shop Floor', module: 'Production', description: 'Daily production entry' },
  // Inventory
  { id: 'inv_stores', name: 'Store Management', module: 'Inventory', description: 'Manage stock levels' },
  // Admin
  { id: 'admin_users', name: 'User Management', module: 'Administration', description: 'Manage system users' },
  { id: 'admin_roles', name: 'Roles & Permissions', module: 'Administration', description: 'Configure access control' },
];

const INITIAL_ROLES: RoleDetail[] = [
  {
    id: 'super_admin', name: 'Super Administrator',
    description: 'Full access to all system resources and settings.',
    usersCount: 2, isSystem: true, lastUpdated: '2024-02-15'
  },
  {
    id: 'hr_manager', name: 'HR Manager',
    description: 'Manage employees, payroll, and attendance.',
    usersCount: 5, isSystem: false, lastUpdated: '2024-02-10'
  },
  {
    id: 'prod_manager', name: 'Production Manager',
    description: 'Oversee production lines, planning, and inventory.',
    usersCount: 3, isSystem: false, lastUpdated: '2024-02-12',
    allowedUnitTypes: ['Factory']
  },
  {
    id: 'employee', name: 'Standard Employee',
    description: 'Basic access to self-service portal.',
    usersCount: 145, isSystem: true, lastUpdated: '2024-01-20'
  },
];

function allPerms(): RolePermissions {
  const result: RolePermissions = {};
  for (const r of RESOURCES) {
    result[r.id] = { create: true, read: true, update: true, delete: true };
  }
  return result;
}

const INITIAL_PERMISSIONS: Record<string, RolePermissions> = {
  super_admin: allPerms(),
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

const INITIAL_ASSIGNMENTS: Record<string, string[]> = {
  'super_admin': ['u1', 'u2'],
  'hr_manager': ['u3', 'u4', 'u5'],
  'prod_manager': ['u6', 'u7'],
  'employee': ['u8'],
};

@Injectable({ providedIn: 'root' })
export class RolesService {
  private rolesSignal = signal<RoleDetail[]>(INITIAL_ROLES);
  private permissionsSignal = signal<Record<string, RolePermissions>>(INITIAL_PERMISSIONS);
  private userAssignmentsSignal = signal<Record<string, string[]>>(INITIAL_ASSIGNMENTS);

  readonly roles = this.rolesSignal.asReadonly();
  readonly permissions = this.permissionsSignal.asReadonly();
  readonly userAssignments = this.userAssignmentsSignal.asReadonly();
  readonly resources = RESOURCES;
  readonly allUsers = MOCK_USERS;

  readonly resourcesByModule = computed(() => {
    const grouped: Record<string, PermissionResource[]> = {};
    for (const res of RESOURCES) {
      if (!grouped[res.module]) grouped[res.module] = [];
      grouped[res.module].push(res);
    }
    return grouped;
  });

  getRoleById(id: string): RoleDetail | undefined {
    return this.rolesSignal().find(r => r.id === id);
  }

  getRolePermissions(roleId: string): RolePermissions {
    return this.permissionsSignal()[roleId] || {};
  }

  getAccessibleResourceCount(roleId: string): number {
    const perms = this.permissionsSignal()[roleId];
    if (!perms) return 0;
    return Object.values(perms).filter(p => p.read).length;
  }

  getModuleStatus(roleId: string, moduleName: string): { allChecked: boolean; indeterminate: boolean } {
    const rolePerms = this.permissionsSignal()[roleId] || {};
    const moduleResources = this.resourcesByModule()[moduleName] || [];

    const allChecked = moduleResources.every(res => {
      const p = rolePerms[res.id];
      return p?.create && p?.read && p?.update && p?.delete;
    });

    const someChecked = moduleResources.some(res => {
      const p = rolePerms[res.id];
      return p?.create || p?.read || p?.update || p?.delete;
    });

    return { allChecked, indeterminate: someChecked && !allChecked };
  }

  togglePermission(roleId: string, resourceId: string, type: keyof RolePermissions[string]): void {
    this.permissionsSignal.update(prev => {
      const rolePerms = prev[roleId] || {};
      const current = rolePerms[resourceId] || { create: false, read: false, update: false, delete: false };
      return {
        ...prev,
        [roleId]: {
          ...rolePerms,
          [resourceId]: { ...current, [type]: !current[type] }
        }
      };
    });
  }

  toggleRow(roleId: string, resourceId: string, value: boolean): void {
    this.permissionsSignal.update(prev => {
      const rolePerms = prev[roleId] || {};
      return {
        ...prev,
        [roleId]: {
          ...rolePerms,
          [resourceId]: { create: value, read: value, update: value, delete: value }
        }
      };
    });
  }

  toggleModule(roleId: string, moduleName: string, value: boolean): void {
    const moduleResources = this.resourcesByModule()[moduleName] || [];
    this.permissionsSignal.update(prev => {
      const rolePerms = { ...(prev[roleId] || {}) };
      for (const res of moduleResources) {
        rolePerms[res.id] = { create: value, read: value, update: value, delete: value };
      }
      return { ...prev, [roleId]: rolePerms };
    });
  }

  addRole(role: RoleDetail): void {
    this.rolesSignal.update(roles => [...roles, role]);
  }

  updateRoleName(roleId: string, name: string): void {
    this.rolesSignal.update(roles => roles.map(r => r.id === roleId ? { ...r, name } : r));
  }

  updateRoleDescription(roleId: string, description: string): void {
    this.rolesSignal.update(roles => roles.map(r => r.id === roleId ? { ...r, description } : r));
  }

  deleteRole(roleId: string): void {
    const role = this.rolesSignal().find(r => r.id === roleId);
    if (role?.isSystem) return;
    this.rolesSignal.update(roles => roles.filter(r => r.id !== roleId));
  }

  duplicateRole(roleId: string): string {
    const src = this.rolesSignal().find(r => r.id === roleId);
    if (!src) return roleId;

    const newId = `role_${Date.now()}`;
    const newRole: RoleDetail = {
      ...src,
      id: newId,
      name: `Copy of ${src.name}`,
      usersCount: 0,
      isSystem: false,
      lastUpdated: new Date().toISOString().split('T')[0]
    };

    this.rolesSignal.update(roles => [...roles, newRole]);

    // Copy permissions
    const srcPerms = this.permissionsSignal()[roleId];
    if (srcPerms) {
      this.permissionsSignal.update(prev => ({
        ...prev,
        [newId]: JSON.parse(JSON.stringify(srcPerms)) as RolePermissions
      }));
    }

    return newId;
  }

  toggleUserAssignment(roleId: string, userId: string): void {
    this.userAssignmentsSignal.update(prev => {
      const current = prev[roleId] || [];
      const isAssigned = current.includes(userId);
      const newAssignments = isAssigned
        ? current.filter(id => id !== userId)
        : [...current, userId];

      // Update user count on role
      this.rolesSignal.update(roles =>
        roles.map(r => r.id === roleId ? { ...r, usersCount: newAssignments.length } : r)
      );

      return { ...prev, [roleId]: newAssignments };
    });
  }

  isUserAssigned(roleId: string, userId: string): boolean {
    return (this.userAssignmentsSignal()[roleId] || []).includes(userId);
  }
}
