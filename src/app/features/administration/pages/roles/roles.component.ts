import { Component, ChangeDetectionStrategy, inject, signal, computed, HostListener, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, Plus, Shield, Users, Trash2, X, Check,
  Crown, Building2, Calendar, ChevronRight, MoreVertical, Copy,
  UserPlus, Save, Edit2, LayoutGrid
} from 'lucide-angular';
import { RolesService, RoleDetail } from './roles.service';
import { PageHeaderService } from '../../../../core/services/page-header.service';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './roles.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class RolesComponent implements OnInit, OnDestroy {
  private rolesService = inject(RolesService);
  private readonly pageHeader = inject(PageHeaderService);

  // State
  searchQuery = '';
  readonly selectedRoleId = signal<string>('super_admin');
  readonly showDetailOnMobile = signal(false);
  readonly showCreateModal = signal(false);
  readonly showUserModal = signal(false);
  readonly openMenuId = signal<string | null>(null);
  readonly isEditingRole = signal(false);
  editName = '';
  editDesc = '';

  // New role form
  newRoleName = '';
  newRoleDesc = '';

  // Data
  readonly roles = this.rolesService.roles;
  readonly resources = this.rolesService.resources;
  readonly resourcesByModule = this.rolesService.resourcesByModule;
  readonly allUsers = this.rolesService.allUsers;

  // Icons
  readonly ShieldIcon = Shield;
  readonly UsersIcon = Users;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly Trash2Icon = Trash2;
  readonly XIcon = X;
  readonly CheckIcon = Check;
  readonly CrownIcon = Crown;
  readonly Building2Icon = Building2;
  readonly CalendarIcon = Calendar;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CopyIcon = Copy;
  readonly UserPlusIcon = UserPlus;
  readonly SaveIcon = Save;
  readonly Edit2Icon = Edit2;
  readonly LayoutGridIcon = LayoutGrid;

  // Computed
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

  getPermissions(roleId: string) {
    return this.rolesService.getRolePermissions(roleId);
  }

  getAccessibleCount(roleId: string): number {
    return this.rolesService.getAccessibleResourceCount(roleId);
  }

  getModuleStatus(roleId: string, moduleName: string) {
    return this.rolesService.getModuleStatus(roleId, moduleName);
  }

  isUserAssigned(roleId: string, userId: string): boolean {
    return this.rolesService.isUserAssigned(roleId, userId);
  }

  getModuleNames(): string[] {
    return Object.keys(this.resourcesByModule());
  }

  hasPermission(roleId: string, resourceId: string, type: string): boolean {
    const perms = this.rolesService.getRolePermissions(roleId);
    const p = perms[resourceId];
    if (!p) return false;
    return (p as any)[type] ?? false;
  }

  isRowFullAccess(roleId: string, resourceId: string): boolean {
    const perms = this.rolesService.getRolePermissions(roleId);
    const p = perms[resourceId];
    if (!p) return false;
    return p.create && p.read && p.update && p.delete;
  }

  // Actions
  selectRole(id: string): void {
    this.selectedRoleId.set(id);
    this.showDetailOnMobile.set(true);
    this.isEditingRole.set(false);
    this.openMenuId.set(null);
  }

  toggleMenu(event: Event, roleId: string): void {
    event.stopPropagation();
    this.openMenuId.set(this.openMenuId() === roleId ? null : roleId);
  }

  @HostListener('document:click')
  closeMenus(): void {
    this.openMenuId.set(null);
  }

  startEdit(): void {
    const role = this.selectedRole();
    if (!role) return;
    this.editName = role.name;
    this.editDesc = role.description;
    this.isEditingRole.set(true);
    this.openMenuId.set(null);
  }

  handleSave(): void {
    const role = this.selectedRole();
    if (!role) return;
    this.rolesService.updateRoleName(role.id, this.editName);
    this.rolesService.updateRoleDescription(role.id, this.editDesc);
    this.isEditingRole.set(false);
  }

  handleDuplicate(roleId: string): void {
    const newId = this.rolesService.duplicateRole(roleId);
    this.selectedRoleId.set(newId);
    this.openMenuId.set(null);
  }

  togglePermission(resourceId: string, type: string): void {
    const role = this.selectedRole();
    if (!role || role.isSystem) return;
    this.rolesService.togglePermission(role.id, resourceId, type as any);
  }

  toggleRow(resourceId: string): void {
    const role = this.selectedRole();
    if (!role || role.isSystem) return;
    const isFull = this.isRowFullAccess(role.id, resourceId);
    this.rolesService.toggleRow(role.id, resourceId, !isFull);
  }

  toggleModule(moduleName: string): void {
    const role = this.selectedRole();
    if (!role || role.isSystem) return;
    const status = this.getModuleStatus(role.id, moduleName);
    this.rolesService.toggleModule(role.id, moduleName, !status.allChecked);
  }

  toggleUserAssignment(userId: string): void {
    const role = this.selectedRole();
    if (!role) return;
    this.rolesService.toggleUserAssignment(role.id, userId);
  }

  openUserModal(): void {
    this.showUserModal.set(true);
    this.openMenuId.set(null);
  }

  closeUserModal(): void {
    this.showUserModal.set(false);
  }

  deleteRole(roleId: string): void {
    this.rolesService.deleteRole(roleId);
    this.openMenuId.set(null);
    const remaining = this.roles();
    if (remaining.length > 0 && this.selectedRoleId() === roleId) {
      this.selectedRoleId.set(remaining[0].id);
    }
  }

  openCreateModal(): void {
    this.newRoleName = '';
    this.newRoleDesc = '';
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  createRole(): void {
    if (!this.newRoleName.trim()) return;
    const newRole: RoleDetail = {
      id: `role_${Date.now()}`,
      name: this.newRoleName.trim(),
      description: this.newRoleDesc.trim() || 'Custom role',
      isSystem: false,
      usersCount: 0,
      lastUpdated: new Date().toISOString().split('T')[0],
    };
    this.rolesService.addRole(newRole);
    this.selectedRoleId.set(newRole.id);
    this.closeCreateModal();
  }

  // ── Page Header Registration ────────────────────────────────────
  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Roles & Permissions',
      description: 'Define roles with granular CRUD permissions per resource',
      buttons: [
        {
          label: 'Create Role',
          icon: this.PlusIcon,
          variant: 'primary',
          action: () => this.openCreateModal(),
        }
      ],
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }
}
