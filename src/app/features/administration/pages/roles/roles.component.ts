import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, Plus, Shield, Users, Trash2, X, Check,
  Lock, Crown, Eye, Building2, Calendar, ChevronDown, ChevronRight, Edit2
} from 'lucide-angular';
import { RolesService, RoleDetail } from './roles.service';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './roles.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class RolesComponent {
  private rolesService = inject(RolesService);

  // State
  searchQuery = '';
  readonly selectedRoleId = signal<string>('super_admin');
  readonly showDetailOnMobile = signal(false);
  readonly showCreateModal = signal(false);

  // New role form
  newRoleName = '';
  newRoleDesc = '';
  newRoleUnitTypes: Record<string, boolean> = { Factory: false, Office: false, Warehouse: false };

  // Data
  readonly roles = this.rolesService.roles;
  readonly resources = this.rolesService.resources;

  // Icons
  readonly ShieldIcon = Shield;
  readonly UsersIcon = Users;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly Trash2Icon = Trash2;
  readonly XIcon = X;
  readonly CheckIcon = Check;
  readonly LockIcon = Lock;
  readonly CrownIcon = Crown;
  readonly EyeIcon = Eye;
  readonly Building2Icon = Building2;
  readonly CalendarIcon = Calendar;
  readonly ChevronDownIcon = ChevronDown;
  readonly ChevronRightIcon = ChevronRight;
  readonly Edit2Icon = Edit2;

  filteredRoles(): RoleDetail[] {
    const query = this.searchQuery.toLowerCase();
    if (!query) return this.roles();
    return this.roles().filter(r =>
      r.name.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query)
    );
  }

  readonly selectedRole = computed(() =>
    this.rolesService.getRoleById(this.selectedRoleId())
  );

  selectRole(id: string): void {
    this.selectedRoleId.set(id);
    this.showDetailOnMobile.set(true);
  }

  togglePermission(resource: string, field: 'create' | 'read' | 'update' | 'delete'): void {
    const role = this.selectedRole();
    if (!role || role.isSystem) return;
    const perm = role.permissions.find(p => p.resource === resource);
    if (perm) {
      this.rolesService.updatePermission(role.id, resource, field, !perm[field]);
    }
  }

  getPermissionCount(role: RoleDetail): number {
    return role.permissions.reduce((acc, p) => {
      return acc + (p.create ? 1 : 0) + (p.read ? 1 : 0) + (p.update ? 1 : 0) + (p.delete ? 1 : 0);
    }, 0);
  }

  getTotalPermissions(): number {
    return this.resources.length * 4;
  }

  openCreateModal(): void {
    this.newRoleName = '';
    this.newRoleDesc = '';
    this.newRoleUnitTypes = { Factory: false, Office: false, Warehouse: false };
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  createRole(): void {
    if (!this.newRoleName.trim()) return;
    const unitTypes = Object.entries(this.newRoleUnitTypes)
      .filter(([, v]) => v)
      .map(([k]) => k as 'Factory' | 'Office' | 'Warehouse');

    const newRole: RoleDetail = {
      id: `role_${Date.now()}`,
      name: this.newRoleName.trim(),
      description: this.newRoleDesc.trim(),
      allowedUnitTypes: unitTypes.length > 0 ? unitTypes : undefined,
      isSystem: false,
      usersCount: 0,
      lastUpdated: new Date().toISOString().split('T')[0],
      permissions: this.resources.map(r => ({ resource: r, create: false, read: false, update: false, delete: false }))
    };

    this.rolesService.addRole(newRole);
    this.selectedRoleId.set(newRole.id);
    this.closeCreateModal();
  }

  deleteRole(roleId: string): void {
    this.rolesService.deleteRole(roleId);
    const remaining = this.roles();
    if (remaining.length > 0) {
      this.selectedRoleId.set(remaining[0].id);
    }
  }
}
