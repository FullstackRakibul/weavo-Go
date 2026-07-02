import { inject, Injectable, INJECTOR, Injector, signal } from '@angular/core';
import { User, BusinessUnit, Role, UserRoleAssignment, DirectPermission } from '../../models/administration.model';
import { AdministrationService } from '../../services';

const BUSINESS_UNITS: BusinessUnit[] = [
  { id: 'hq', name: 'Corporate HQ', location: 'Dhaka', type: 'Office' },
  { id: 'denim_1', name: 'Ha-Meem Denim Unit 1', location: 'Gazipur', type: 'Factory' },
  { id: 'washing', name: 'Washing Plant', location: 'Gazipur', type: 'Factory' },
  { id: 'knitting', name: 'Knitting Unit', location: 'Tongi', type: 'Factory' },
  { id: 'warehouse_a', name: 'Central Warehouse', location: 'Chittagong', type: 'Warehouse' },
];

const ROLES: Role[] = [
  { id: 'super_admin', name: 'Super Administrator', description: 'Full System Access', allowedUnitTypes: ['Office'] },
  { id: 'hr_manager', name: 'HR Manager', description: 'Employee & Payroll Mgmt' },
  { id: 'prod_manager', name: 'Production Manager', description: 'Floor & Planning Mgmt', allowedUnitTypes: ['Factory'] },
  { id: 'store_manager', name: 'Store Manager', description: 'Inventory Control', allowedUnitTypes: ['Warehouse'] },
  { id: 'employee', name: 'Standard Employee', description: 'Self-Service Portal' },
  { id: 'viewer', name: 'Viewer', description: 'Read-only Access' },
];

const MOCK_USERS: User[] = [
  {
    id: 'u1', firstName: 'Alice', lastName: 'Johnson', email: 'alice@weavo.com',
    phone: '+880 1712 345678', department: 'Administration', baseUnitId: 'hq',
    status: 'active', joinedDate: '2022-03-15',
    assignments: [{ id: 'a1', businessUnitId: 'hq', roleId: 'super_admin' }],
    directPermissions: []
  },
  {
    id: 'u2', firstName: 'Bob', lastName: 'Smith', email: 'bob@weavo.com',
    phone: '+880 1812 345678', department: 'Human Resources', baseUnitId: 'denim_1',
    status: 'active', joinedDate: '2023-01-10',
    assignments: [
      { id: 'a2', businessUnitId: 'denim_1', roleId: 'hr_manager' },
      { id: 'a3', businessUnitId: 'washing', roleId: 'employee' }
    ],
    directPermissions: []
  },
  {
    id: 'u3', firstName: 'Charlie', lastName: 'Brown', email: 'charlie@weavo.com',
    phone: '+880 1912 345678', department: 'Production', baseUnitId: 'knitting',
    status: 'active', joinedDate: '2023-06-20',
    assignments: [{ id: 'a4', businessUnitId: 'knitting', roleId: 'prod_manager' }],
    directPermissions: []
  },
  {
    id: 'u4', firstName: 'Diana', lastName: 'Prince', email: 'diana@weavo.com',
    phone: '+880 1612 345678', department: 'Operations', baseUnitId: 'hq',
    status: 'pending', joinedDate: '2024-02-01',
    assignments: [],
    directPermissions: []
  },
];

@Injectable({ providedIn: 'root' })
export class UsersService {
  private usersSignal = signal<User[]>(MOCK_USERS);
  readonly users = this.usersSignal.asReadonly();

  // readonly ApplicationUserService = inject(AdministrationService);

  // readonly user = this.ApplicationUserService.getAll();

  getBusinessUnits(): BusinessUnit[] {
    return BUSINESS_UNITS;
  }

  getRoles(): Role[] {
    return ROLES;
  }

  getUserById(id: string): User | undefined {
    return this.usersSignal().find(u => u.id === id);
  }

  addRoleAssignment(userId: string, assignment: UserRoleAssignment): void {
    this.usersSignal.update(users =>
      users.map(u => u.id === userId
        ? { ...u, assignments: [...u.assignments, assignment] }
        : u
      )
    );
  }

  removeRoleAssignment(userId: string, assignmentId: string): void {
    this.usersSignal.update(users =>
      users.map(u => u.id === userId
        ? { ...u, assignments: u.assignments.filter(a => a.id !== assignmentId) }
        : u
      )
    );
  }

  addDirectPermission(userId: string, permission: DirectPermission): void {
    this.usersSignal.update(users =>
      users.map(u => u.id === userId
        ? { ...u, directPermissions: [...u.directPermissions, permission] }
        : u
      )
    );
  }

  removeDirectPermission(userId: string, permissionId: string): void {
    this.usersSignal.update(users =>
      users.map(u => u.id === userId
        ? { ...u, directPermissions: u.directPermissions.filter(p => p.id !== permissionId) }
        : u
      )
    );
  }
}
