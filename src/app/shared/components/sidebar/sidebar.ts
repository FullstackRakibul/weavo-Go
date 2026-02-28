import {
  Component, Input, Output, EventEmitter,
  signal, computed, ChangeDetectionStrategy, inject, ElementRef, ViewChild
} from '@angular/core';
import { LucideAngularModule, Pin, X, Plus, ChevronLeft, ChevronRight, ChevronsUpDown, CheckCircle2, Shield, Layers, Settings, Lock, FileText, Users, ClipboardList, Settings2, Check } from 'lucide-angular';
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
  @ViewChild('quickAccessRef') quickAccessRef!: ElementRef;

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

  // visibleItems = computed(() => {
  //   const start = this.currentPage() * this.ITEMS_PER_PAGE;
  //   return this.quickActionItems().slice(start, start + this.ITEMS_PER_PAGE);
  // });


  // Update visibleItems computed to use the above
  visibleItems = computed(() => {
    const start = this.currentPage() * this.ITEMS_PER_PAGE;
    const items = this.quickActionItems().slice(start, start + this.ITEMS_PER_PAGE);
    if (this.isReorderMode()) {
      return [...items, { id: 'ADD_ACTION', label: 'Add', icon: this.PlusIcon, color: 'gray' } as NavItem];
    }
    return items;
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


  // New state
  isReorderMode = signal(false);
  scrollThrottleRef = 0;

  // New icons
  readonly Settings2Icon = Settings2;
  readonly CheckIcon = Check;

  // Add to adminItems if needed
  // Already have these icons imported

  // Add to emptySlots getter
  get emptyReorderSlots(): number[] {
    const count = Math.max(0, this.ITEMS_PER_PAGE - this.visibleItems().length);
    return Array.from({ length: count }, (_, i) => i);
  }

  // New methods
  toggleReorderMode() {
    this.isReorderMode.update(v => !v);
  }

  onWheel(event: WheelEvent) {
    event.preventDefault();
    const now = Date.now();
    if (now - this.scrollThrottleRef < 300) return;

    if (Math.abs(event.deltaY) > 10 || Math.abs(event.deltaX) > 10) {
      if (event.deltaY > 0 || event.deltaX > 0) {
        this.handleNextPage();
      } else {
        this.handlePrevPage();
      }
      this.scrollThrottleRef = now;
    }
  }

  handleDragStart(event: DragEvent, index: number) {
    event.dataTransfer?.setData('text/plain', index.toString());
    event.dataTransfer!.effectAllowed = 'move';
  }

  handleDragOver(event: DragEvent, index: number) {
    event.preventDefault();
    event.dataTransfer!.dropEffect = 'move';
  }

  handleDrop(event: DragEvent, targetIndex: number) {
    event.preventDefault();
    const sourceIndexStr = event.dataTransfer?.getData('text/plain');
    if (!sourceIndexStr) return;

    const sourceIndex = parseInt(sourceIndexStr, 10);
    if (isNaN(sourceIndex) || sourceIndex === targetIndex) return;

    // Calculate absolute indices based on current page
    const absoluteSourceIndex = this.currentPage() * this.ITEMS_PER_PAGE + sourceIndex;
    const absoluteTargetIndex = this.currentPage() * this.ITEMS_PER_PAGE + targetIndex;

    if (
      absoluteSourceIndex < 0 ||
      absoluteSourceIndex >= this.quickActionItems().length ||
      absoluteTargetIndex < 0 ||
      absoluteTargetIndex >= this.quickActionItems().length
    ) return;

    // Reorder items
    const newItems = [...this.quickActionItems()];
    const [movedItem] = newItems.splice(absoluteSourceIndex, 1);
    newItems.splice(absoluteTargetIndex, 0, movedItem);

    this.quickActionItems.set(newItems);
  }

  // Update visibleItems to include ADD_ACTION button in reorder mode
  getVisibleItemsWithAdd() {
    const items = [...this.visibleItems()];
    if (this.isReorderMode()) {
      return [...items, { id: 'ADD_ACTION', label: 'Add', icon: this.PlusIcon, color: 'gray' } as NavItem];
    }
    return items;
  }



  // Add color classes helper
  getColorClasses(color: string | undefined, isDark: boolean): string {
    const base: Record<string, { light: string; dark: string }> = {
      blue: {
        light: 'bg-blue-50 text-blue-600',
        dark: 'bg-blue-900/20 text-blue-400'
      },
      purple: {
        light: 'bg-purple-50 text-purple-600',
        dark: 'bg-purple-900/20 text-purple-400'
      },
      green: {
        light: 'bg-green-50 text-green-600',
        dark: 'bg-green-900/20 text-green-400'
      },
      orange: {
        light: 'bg-orange-50 text-orange-600',
        dark: 'bg-orange-900/20 text-orange-400'
      },
      gray: {
        light: 'bg-gray-100 text-gray-600',
        dark: 'bg-gray-800 text-gray-400'
      }
    };

    const scheme = base[color || 'blue'];
    return isDark ? scheme.dark : scheme.light;
  }
}
