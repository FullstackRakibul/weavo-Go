import { Injectable, signal } from '@angular/core';
import { Role } from '../../models/administration.model';

export interface RolePermission {
  resource: string;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
}

export interface RoleDetail extends Role {
  permissions: RolePermission[];
}

const RESOURCES = [
  'Employee Database', 'Payroll Processing', 'Attendance Management',
  'Order Management', 'Production Planning', 'Store Management',
  'Quality Control', 'User Management', 'System Settings'
];

const MOCK_ROLES: RoleDetail[] = [
  {
    id: 'super_admin', name: 'Super Administrator', description: 'Full system access with all privileges',
    allowedUnitTypes: ['Office'], isSystem: true, usersCount: 2, lastUpdated: '2024-11-15',
    permissions: RESOURCES.map(r => ({ resource: r, create: true, read: true, update: true, delete: true }))
  },
  {
    id: 'hr_manager', name: 'HR Manager', description: 'Employee & Payroll management access',
    usersCount: 5, lastUpdated: '2024-12-01',
    permissions: RESOURCES.map(r => ({
      resource: r,
      create: ['Employee Database', 'Payroll Processing', 'Attendance Management'].includes(r),
      read: true,
      update: ['Employee Database', 'Payroll Processing', 'Attendance Management'].includes(r),
      delete: r === 'Employee Database'
    }))
  },
  {
    id: 'prod_manager', name: 'Production Manager', description: 'Floor & planning management for factory units',
    allowedUnitTypes: ['Factory'], usersCount: 8, lastUpdated: '2025-01-10',
    permissions: RESOURCES.map(r => ({
      resource: r,
      create: ['Production Planning', 'Quality Control'].includes(r),
      read: ['Production Planning', 'Quality Control', 'Store Management', 'Order Management'].includes(r),
      update: ['Production Planning', 'Quality Control'].includes(r),
      delete: false
    }))
  },
  {
    id: 'store_manager', name: 'Store Manager', description: 'Inventory & warehouse operations control',
    allowedUnitTypes: ['Warehouse'], usersCount: 3, lastUpdated: '2025-02-20',
    permissions: RESOURCES.map(r => ({
      resource: r,
      create: r === 'Store Management',
      read: ['Store Management', 'Order Management', 'Production Planning'].includes(r),
      update: r === 'Store Management',
      delete: false
    }))
  },
  {
    id: 'employee', name: 'Standard Employee', description: 'Self-service portal access for employees',
    usersCount: 120, lastUpdated: '2025-03-05',
    permissions: RESOURCES.map(r => ({
      resource: r,
      create: false,
      read: ['Employee Database', 'Attendance Management'].includes(r),
      update: false,
      delete: false
    }))
  },
  {
    id: 'viewer', name: 'Viewer', description: 'Read-only access to all modules',
    usersCount: 15, lastUpdated: '2025-03-15',
    permissions: RESOURCES.map(r => ({ resource: r, create: false, read: true, update: false, delete: false }))
  },
];

@Injectable({ providedIn: 'root' })
export class RolesService {
  private rolesSignal = signal<RoleDetail[]>(MOCK_ROLES);
  readonly roles = this.rolesSignal.asReadonly();

  readonly resources = RESOURCES;

  getRoleById(id: string): RoleDetail | undefined {
    return this.rolesSignal().find(r => r.id === id);
  }

  updatePermission(roleId: string, resource: string, field: 'create' | 'read' | 'update' | 'delete', value: boolean): void {
    this.rolesSignal.update(roles =>
      roles.map(r => r.id === roleId ? {
        ...r,
        permissions: r.permissions.map(p =>
          p.resource === resource ? { ...p, [field]: value } : p
        )
      } : r)
    );
  }

  addRole(role: RoleDetail): void {
    this.rolesSignal.update(roles => [...roles, role]);
  }

  deleteRole(roleId: string): void {
    this.rolesSignal.update(roles => roles.filter(r => r.id !== roleId));
  }
}
