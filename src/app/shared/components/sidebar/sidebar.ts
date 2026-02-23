import {
  Component, Input, Output, EventEmitter,
  signal, computed, ChangeDetectionStrategy, inject
} from '@angular/core';
import { LucideAngularModule, Pin, X, Plus, ChevronLeft, ChevronRight, ChevronsUpDown, CheckCircle2, Shield, Layers, Settings, Lock, FileText, Users, ClipboardList } from 'lucide-angular';
import { ScrollAreaComponent } from './scroll-area.component';
import { NavItemComponent } from './nav-item.component';
import { ModuleId, Tab, NavItem } from './sidebar.types';
import {
  DEFAULT_QUICK_ACTIONS, FIXED_QUICK_ACTION_IDS,
  ALL_AVAILABLE_ACTIONS
} from './sidebar.constants';
import { ThemeService } from '../../../core/services/theme.service';
import { ModuleService } from '../../../core/services/module.service';
import { TabService } from '../../../core/services/tab.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [LucideAngularModule, ScrollAreaComponent, NavItemComponent],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarComponent {
  readonly themeService = inject(ThemeService);
  readonly moduleService = inject(ModuleService);
  readonly tabService = inject(TabService);

  @Input() activeModule: ModuleId | null = null;
  @Input() collapsed = false;
  @Input() pinned = false;
  @Input() isMobile = false;
  @Output() onModuleChange = new EventEmitter<ModuleId>();
  @Output() onAddTab = new EventEmitter<Tab>();
  @Output() onPinChange = new EventEmitter<boolean>();
  @Output() onClose = new EventEmitter<void>();

  // ── State ────────────────────────────────────────
  isModuleMenuOpen = signal(false);
  quickActionItems = signal<NavItem[]>(DEFAULT_QUICK_ACTIONS);
  isAddActionOpen = signal(false);
  currentPage = signal(0);
  readonly ITEMS_PER_PAGE = 4;

  // ── Computed ─────────────────────────────────────
  availableActions = computed(() =>
    ALL_AVAILABLE_ACTIONS.filter(a => !this.quickActionItems().some(ex => ex.id === a.id))
  );

  totalPages = computed(() =>
    Math.ceil(this.quickActionItems().length / this.ITEMS_PER_PAGE)
  );

  visibleItems = computed(() => {
    const start = this.currentPage() * this.ITEMS_PER_PAGE;
    return this.quickActionItems().slice(start, start + this.ITEMS_PER_PAGE);
  });

  // ── Constants exposed to template ────────────────
  get MODULES() { return this.moduleService.modules(); }
  get moduleNav() { return this.moduleService.navigation(); }
  readonly FIXED_QUICK_ACTION_IDS = FIXED_QUICK_ACTION_IDS;

  readonly adminItems = [
    { label: 'User Management', description: 'Manage system access', icon: Users },
    { label: 'Global Settings', description: 'System configuration', icon: Settings },
    { label: 'Security & Roles', description: 'Permissions setup', icon: Lock },
    { label: 'Audit Logs', description: 'System activity tracking', icon: FileText },
  ];

  // ── Icons for template ───────────────────────────
  readonly PinIcon = Pin;
  readonly XIcon = X;
  readonly PlusIcon = Plus;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly ChevronsUpDownIcon = ChevronsUpDown;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly ShieldIcon = Shield;
  readonly LayersIcon = Layers;
  readonly ClipboardListIcon = ClipboardList;

  // ── Getters ──────────────────────────────────────

  get moduleInfo() {
    return this.activeModule ? this.moduleService.getModuleById(this.activeModule) : null;
  }

  get ActiveIcon() {
    return this.moduleInfo?.icon || this.LayersIcon;
  }

  get currentNav() {
    return this.activeModule ? (this.moduleNav[this.activeModule] || []) : [];
  }

  get isDark() {
    return this.themeService.effectiveTheme() === 'dark';
  }

  /** Number of empty grid slots to fill out a full page row */
  get emptySlots(): number[] {
    const count = Math.max(0, this.ITEMS_PER_PAGE - this.visibleItems().length);
    return Array.from({ length: count }, (_, i) => i);
  }

  // ── Methods ──────────────────────────────────────

  handleNextPage() {
    this.currentPage.update(p => (p + 1) % this.totalPages());
  }

  handlePrevPage() {
    this.currentPage.update(p => (p - 1 + this.totalPages()) % this.totalPages());
  }

  handleAddAction(action: NavItem) {
    this.quickActionItems.update(items => [...items, action]);
    this.isAddActionOpen.set(false);
    const newIndex = this.quickActionItems().length - 1;
    this.currentPage.set(Math.floor(newIndex / this.ITEMS_PER_PAGE));
  }

  handleRemoveAction(actionId: string, event: MouseEvent) {
    event.stopPropagation();
    if (FIXED_QUICK_ACTION_IDS.includes(actionId)) return;
    this.quickActionItems.update(items => items.filter(i => i.id !== actionId));
    const newTotal = Math.ceil(this.quickActionItems().length / this.ITEMS_PER_PAGE);
    if (this.currentPage() >= newTotal && newTotal > 0) {
      this.currentPage.set(newTotal - 1);
    }
  }

  handleNavClick(item: NavItem, parentLabel?: string, parentIcon?: any) {
    const breadcrumbs = parentLabel && parentIcon
      ? [{ label: parentLabel, icon: parentIcon }]
      : [];
    const newTab: Tab = {
      id: `tab-${Date.now()}`,
      title: item.label,
      description: item.description || `Manage and view ${item.label.toLowerCase()} information`,
      icon: item.icon,
      breadcrumbs: breadcrumbs.map(b => b.label),
      breadcrumbIcons: breadcrumbs.map(b => b.icon),
      moduleId: this.activeModule,
    };
    // Use TabService directly
    this.tabService.openTab(newTab);
    // Also emit for backward compat
    this.onAddTab.emit(newTab);
    if (this.isMobile) this.onClose.emit();
  }

  handleQuickActionClick(action: NavItem) {
    const newTab: Tab = {
      id: `tab-${Date.now()}`,
      title: action.id === 'todo' ? 'Task Manager' : action.label,
      description: action.description || `Manage ${action.label.toLowerCase()} tasks`,
      icon: action.icon,
      breadcrumbs: ['Quick Actions'],
      breadcrumbIcons: [this.ClipboardListIcon],
      moduleId: null,
    };
    this.tabService.openTab(newTab);
    this.onAddTab.emit(newTab);
    if (this.isMobile) this.onClose.emit();
  }

  toggleModuleMenu() {
    this.isModuleMenuOpen.update(open => !open);
  }

  selectModule(moduleId: ModuleId) {
    this.moduleService.setActiveModule(moduleId);
    this.onModuleChange.emit(moduleId);
    this.isModuleMenuOpen.set(false);
  }

  closeModuleMenu() {
    this.isModuleMenuOpen.set(false);
  }
}
