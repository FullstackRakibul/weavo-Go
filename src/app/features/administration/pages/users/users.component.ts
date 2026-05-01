import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, Plus, User as UserIcon, Mail, Building2, Shield,
  Trash2, Edit2, X, Check, LayoutGrid, Layers, Globe, MapPin, Lock, AlertCircle, ChevronRight
} from 'lucide-angular';
import { UsersService } from './users.service';
import {
  User, BusinessUnit, Role, UserRoleAssignment, DirectPermission
} from '../../models/administration.model';
import { PageHeaderService } from '../../../../core/services/page-header.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './users.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class UsersComponent implements OnInit, OnDestroy {
  private usersService = inject(UsersService);
  private readonly pageHeader = inject(PageHeaderService);

  // State
  searchQuery = '';
  readonly selectedUserId = signal<string>('u1');
  readonly showDetailOnMobile = signal(false);
  readonly activeTab = signal<'overview' | 'roles' | 'permissions'>('overview');
  readonly showRoleModal = signal(false);
  readonly showPermissionModal = signal(false);
  newRoleId = '';
  newRoleBuId = '';
  newPermResourceId = '';
  newPerms: Record<string, boolean> = { read: true, create: false, update: false, delete: false };

  // Data
  readonly users = this.usersService.users;
  readonly allBusinessUnits = this.usersService.getBusinessUnits();
  readonly allRoles = this.usersService.getRoles();

  // Icons
  readonly UserIcon = UserIcon;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly MailIcon = Mail;
  readonly Edit2Icon = Edit2;
  readonly Trash2Icon = Trash2;
  readonly ChevronRightIcon = ChevronRight;
  readonly Building2Icon = Building2;
  readonly ShieldIcon = Shield;
  readonly LayersIcon = Layers;
  readonly LockIcon = Lock;
  readonly GlobeIcon = Globe;
  readonly MapPinIcon = MapPin;
  readonly XIcon = X;
  readonly CheckIcon = Check;
  readonly AlertCircleIcon = AlertCircle;

  readonly tabs = [
    { id: 'overview' as const, label: 'Overview', icon: LayoutGrid },
    { id: 'roles' as const, label: 'Roles', icon: Building2 },
    { id: 'permissions' as const, label: 'Direct Permissions', icon: Shield },
  ];

  readonly permissionOptions = [
    { id: 'read', label: 'Read (View)' },
    { id: 'create', label: 'Create (Add)' },
    { id: 'update', label: 'Update (Edit)' },
    { id: 'delete', label: 'Delete (Remove)' }
  ];

  // Computed
  filteredUsers(): User[] {
    const query = this.searchQuery.toLowerCase();
    if (!query) return this.users();
    return this.users().filter(u =>
      u.firstName.toLowerCase().includes(query) ||
      u.lastName.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query)
    );
  }

  readonly selectedUser = computed(() => {
    const user = this.usersService.getUserById(this.selectedUserId());
    console.log("this is from the API call used ID : ", user, "selected user id : ", this.selectedUserId());
    return user;
  }
  );

  filteredBusinessUnits(): BusinessUnit[] {
    if (!this.newRoleId) return [];
    const role = this.allRoles.find(r => r.id === this.newRoleId);


    if (!role?.allowedUnitTypes) return this.allBusinessUnits;
    return this.allBusinessUnits.filter(bu => role.allowedUnitTypes!.includes(bu.type));
  }

  // Methods
  selectUser(id: string): void {
    this.selectedUserId.set(id);
    this.showDetailOnMobile.set(true);
    this.activeTab.set('overview');
  }

  getBusinessUnit(id: string): BusinessUnit | undefined {
    return this.allBusinessUnits.find(bu => bu.id === id);
  }

  getRole(id: string): Role | undefined {
    return this.allRoles.find(r => r.id === id);
  }

  getUniqueBusinessUnitsCount(): number {
    return new Set(this.selectedUser()?.assignments?.map(a => a.businessUnitId)).size;
  }

  openRoleModal(): void {
    this.newRoleId = '';
    this.newRoleBuId = '';
    this.showRoleModal.set(true);
  }

  closeRoleModal(): void {
    this.showRoleModal.set(false);
  }

  onRoleChange(): void {
    const role = this.allRoles.find(r => r.id === this.newRoleId);
    const baseUnit = this.getBusinessUnit(this.selectedUser()?.baseUnitId || '');
    const isBaseCompatible = !role?.allowedUnitTypes || (baseUnit && role.allowedUnitTypes.includes(baseUnit.type));

    if (isBaseCompatible && baseUnit) {
      this.newRoleBuId = baseUnit.id;
    } else {
      const filtered = this.filteredBusinessUnits();
      if (filtered.length === 1) {
        this.newRoleBuId = filtered[0].id;
      } else {
        this.newRoleBuId = '';
      }
    }
  }

  addRoleAssignment(): void {
    if (!this.newRoleBuId || !this.newRoleId) return;

    const newAssignment: UserRoleAssignment = {
      id: `assign_${Date.now()}`,
      businessUnitId: this.newRoleBuId,
      roleId: this.newRoleId
    };

    this.usersService.addRoleAssignment(this.selectedUserId(), newAssignment);
    this.closeRoleModal();
  }

  removeRoleAssignment(assignmentId: string): void {
    this.usersService.removeRoleAssignment(this.selectedUserId(), assignmentId);
  }

  openPermissionModal(): void {
    this.newPermResourceId = '';
    this.newPerms = { read: true, create: false, update: false, delete: false };
    this.showPermissionModal.set(true);
  }

  closePermissionModal(): void {
    this.showPermissionModal.set(false);
  }

  toggleAllPerms(): void {
    const allEnabled = this.newPerms['read'] && this.newPerms['create'] && this.newPerms['update'] && this.newPerms['delete'];
    if (allEnabled) {
      this.newPerms = { read: true, create: false, update: false, delete: false };
    } else {
      this.newPerms = { read: true, create: true, update: true, delete: true };
    }
  }

  addDirectPermission(): void {
    if (!this.newPermResourceId) return;

    const resourceNames: Record<string, string> = {
      hcm_employees: 'Employee Database',
      hcm_payroll: 'Payroll Processing',
      merch_orders: 'Order Management',
      prod_planning: 'Production Planning',
      inv_stores: 'Store Management',
      admin_users: 'User Management'
    };

    const newPermission: DirectPermission = {
      id: `perm_${Date.now()}`,
      resourceId: this.newPermResourceId,
      resourceName: resourceNames[this.newPermResourceId] || this.newPermResourceId,
      create: this.newPerms['create'],
      read: this.newPerms['read'],
      update: this.newPerms['update'],
      delete: this.newPerms['delete']
    };

    this.usersService.addDirectPermission(this.selectedUserId(), newPermission);
    this.closePermissionModal();
  }

  removeDirectPermission(permissionId: string): void {
    this.usersService.removeDirectPermission(this.selectedUserId(), permissionId);
  }

  // ── Page Header Registration ────────────────────────────────────
  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'User Management',
      description: 'Manage users, roles, and permissions',
      buttons: [
        {
          label: 'Add User',
          icon: this.PlusIcon,
          variant: 'primary',
          action: () => this.openRoleModal(),
        }
      ],
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }
}
