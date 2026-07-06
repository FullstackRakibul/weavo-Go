/**
 * ══════════════════════════════════════════════════════════════════
 * SIDEBAR COMPONENT
 *
 * Uses ModuleRegistryService as the single source of truth for:
 *  - Module list & active module
 *  - Navigation tree for the active module
 *  - Module gradient classes
 *
 * Quick-action data still comes from sidebar.constants.ts since
 * it is not module-specific.
 * ══════════════════════════════════════════════════════════════════
 */
import {
  Component, Input, Output, EventEmitter,
  signal, computed, effect, ChangeDetectionStrategy, inject, ElementRef, ViewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Pin, X, Plus, ChevronLeft, ChevronRight, ChevronsUpDown, CheckCircle2, Shield, Layers, Settings, Lock, FileText, Users, ClipboardList, Settings2, Check, ArrowUpDown, Sparkles, Search } from 'lucide-angular';
import { ScrollAreaComponent } from './scroll-area.component';
import { NavItemComponent } from './nav-item.component';
import { ModuleId, Tab, NavItem } from './sidebar.types';
import {
  DEFAULT_QUICK_ACTIONS, FIXED_QUICK_ACTION_IDS,
  ALL_AVAILABLE_ACTIONS
} from './sidebar.constants';
import { ThemeService } from '../../../core/services/theme.service';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { TabService } from '../../../core/services/tab.service';
import { QuickAccessStateService } from '../../../core/services/quick-access-state.service';
import { QuickAccessComponent } from '../quick-access/quick-access.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, ScrollAreaComponent, NavItemComponent, QuickAccessComponent],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarComponent {
  readonly themeService = inject(ThemeService);
  readonly registry = inject(ModuleRegistryService);
  readonly tabService = inject(TabService);
  /** Shared Quick Access state — written by ProfilePanelComponent */
  readonly qaState = inject(QuickAccessStateService);

  @Input() activeModule: ModuleId | null = null;
  @Input() collapsed = false;
  @Input() pinned = true;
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
  searchQuery = signal('');
  menuFilterQuery = signal('');
  readonly ITEMS_PER_PAGE = QuickAccessStateService.ITEMS_PER_PAGE;

  // Pagination / reorder / layout live in the shared QuickAccessStateService
  readonly currentPage = this.qaState.currentPage;
  readonly totalPages = this.qaState.totalPages;
  readonly isReorderMode = this.qaState.reorderMode;
  readonly quickAccessStyle = this.qaState.layoutStyle;

  // ── Computed ─────────────────────────────────────
  availableActions = computed(() =>
    ALL_AVAILABLE_ACTIONS.filter(a => !this.quickActionItems().some(ex => ex.id === a.id))
  );

  visibleItems = computed(() => {
    const start = this.currentPage() * this.ITEMS_PER_PAGE;
    const items = this.quickActionItems().slice(start, start + this.ITEMS_PER_PAGE);
    if (this.isReorderMode()) {
      return [...items, { id: 'ADD_ACTION', label: 'Add', icon: this.PlusIcon, color: 'gray' } as NavItem];
    }
    return items;
  });

  constructor() {
    // Keep the shared pagination state in sync with the item count
    effect(() => {
      this.qaState.setTotalItems(this.quickActionItems().length);
    });
  }

  // Filtered modules from registry
  filteredModules = computed(() => {
    const query = this.searchQuery().toLowerCase();
    return this.registry.enabledModules().filter(m =>
      m.label.toLowerCase().includes(query) ||
      m.description.toLowerCase().includes(query)
    );
  });

  // ── Constants exposed to template ────────────────
  readonly FIXED_QUICK_ACTION_IDS = FIXED_QUICK_ACTION_IDS;

  readonly adminItems = [
    { label: 'User Mgmt', description: 'Access control', icon: Users, color: 'bg-gradient-to-br from-blue-500 to-blue-700' },
    { label: 'Settings', description: 'Configuration', icon: Settings, color: 'bg-gradient-to-br from-slate-500 to-slate-700' },
    { label: 'Security', description: 'Permissions', icon: Lock, color: 'bg-gradient-to-br from-red-500 to-red-700' },
    { label: 'Audit Logs', description: 'System logs', icon: FileText, color: 'bg-gradient-to-br from-violet-500 to-violet-700' },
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
  readonly Settings2Icon = Settings2;
  readonly CheckIcon = Check;
  readonly ArrowUpDownIcon = ArrowUpDown;
  readonly SparklesIcon = Sparkles;
  readonly SearchIcon = Search;

  // ── Getters ──────────────────────────────────────
  get moduleInfo() {
    return this.activeModule ? this.registry.getModuleById(this.activeModule) : null;
  }

  get ActiveIcon() {
    return this.moduleInfo?.icon || this.LayersIcon;
  }

  get currentNav() {
    return this.activeModule ? (this.registry.getNavigationForModule(this.activeModule)) : [];
  }

  /** Navigation items filtered by the menu filter query */
  get filteredCurrentNav(): NavItem[] {
    const query = this.menuFilterQuery().toLowerCase().trim();
    if (!query) return this.currentNav;

    return this.currentNav
      .map(item => {
        // If the top-level label matches, return the whole branch
        if (item.label.toLowerCase().includes(query)) return item;
        // If it has children, filter children
        if (item.children?.length) {
          const matched = item.children.filter(c =>
            c.label.toLowerCase().includes(query)
          );
          if (matched.length) return { ...item, children: matched };
        }
        return null;
      })
      .filter((item): item is NavItem => item !== null);
  }

  /** Count all leaf navigation items for a given module (used in dropdown badges) */
  getModuleMenuCount(moduleId: string): number {
    const nav = this.registry.getNavigationForModule(moduleId as ModuleId);
    let count = 0;
    for (const item of nav) {
      count += item.children?.length || 1;
    }
    return count;
  }

  get isDark() {
    return this.themeService.effectiveMode() === 'dark';
  }

  /** Number of empty grid slots to fill out a full page row */
  get emptySlots(): number[] {
    const count = Math.max(0, this.ITEMS_PER_PAGE - this.visibleItems().length);
    return Array.from({ length: count }, (_, i) => i);
  }

  // ── Methods ──────────────────────────────────────
  handleNextPage() {
    this.qaState.nextPage();
  }

  handlePrevPage() {
    this.qaState.prevPage();
  }

  handleAddAction(action: NavItem) {
    this.quickActionItems.update(items => [...items, action]);
    this.isAddActionOpen.set(false);
    const newIndex = this.quickActionItems().length - 1;
    this.qaState.setPage(Math.floor(newIndex / this.ITEMS_PER_PAGE));
  }

  handleRemoveAction(actionId: string, event: MouseEvent) {
    event.stopPropagation();
    if (FIXED_QUICK_ACTION_IDS.includes(actionId)) return;
    this.quickActionItems.update(items => items.filter(i => i.id !== actionId));
    // Page clamping is handled by qaState.setTotalItems via the constructor effect
  }

  handleNavClick(item: NavItem, parentLabel?: string, parentIcon?: unknown) {
    const breadcrumbs = parentLabel && parentIcon
      ? [{ label: parentLabel, icon: parentIcon }]
      : [];

    const allBreadcrumbs = [...breadcrumbs, { label: item.label, icon: item.icon }];
    const newTab: Tab = {
      id: item.id,
      title: item.label,
      description: item.description || `Manage and view ${item.label.toLowerCase()} information`,
      icon: item.icon,
      breadcrumbs: allBreadcrumbs.map(b => b.label),
      breadcrumbIcons: allBreadcrumbs.map(b => b.icon),
      moduleId: this.activeModule,
    };
    this.tabService.openTab(newTab);
    this.onAddTab.emit(newTab);
    if (this.isMobile) this.onClose.emit();
  }

  handleQuickActionClick(action: NavItem) {
    const newTab: Tab = {
      id: action.id,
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

  handleAskAIClick() {
    const newTab: Tab = {
      id: 'ask-ai',
      title: 'Ask AI',
      description: 'AI Assistant',
      breadcrumbs: ['AI'],
      breadcrumbIcons: [this.SparklesIcon],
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
    this.registry.setActiveModule(moduleId);
    this.onModuleChange.emit(moduleId);
    this.isModuleMenuOpen.set(false);
  }

  closeModuleMenu() {
    this.isModuleMenuOpen.set(false);
  }

  // Reorder state (shared via QuickAccessStateService)
  scrollThrottleRef = 0;

  toggleReorderMode() {
    this.qaState.toggleReorderMode();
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

  get emptyReorderSlots(): number[] {
    const count = Math.max(0, this.ITEMS_PER_PAGE - this.visibleItems().length);
    return Array.from({ length: count }, (_, i) => i);
  }

  handleDrop(event: DragEvent, targetIndex: number) {
    event.preventDefault();
    const sourceIndexStr = event.dataTransfer?.getData('text/plain');
    if (!sourceIndexStr) return;

    const sourceIndex = parseInt(sourceIndexStr, 10);
    if (isNaN(sourceIndex) || sourceIndex === targetIndex) return;

    const absoluteSourceIndex = this.currentPage() * this.ITEMS_PER_PAGE + sourceIndex;
    const absoluteTargetIndex = this.currentPage() * this.ITEMS_PER_PAGE + targetIndex;

    if (
      absoluteSourceIndex < 0 ||
      absoluteSourceIndex >= this.quickActionItems().length ||
      absoluteTargetIndex < 0 ||
      absoluteTargetIndex >= this.quickActionItems().length
    ) return;

    const newItems = [...this.quickActionItems()];
    const [movedItem] = newItems.splice(absoluteSourceIndex, 1);
    newItems.splice(absoluteTargetIndex, 0, movedItem);
    this.quickActionItems.set(newItems);
  }

  getColorClasses(color: string | undefined, isDark: boolean): string {
    const base: Record<string, { light: string; dark: string }> = {
      blue: { light: 'bg-blue-50 text-blue-600', dark: 'bg-blue-900/20 text-blue-400' },
      purple: { light: 'bg-purple-50 text-purple-600', dark: 'bg-purple-900/20 text-purple-400' },
      green: { light: 'bg-green-50 text-green-600', dark: 'bg-green-900/20 text-green-400' },
      orange: { light: 'bg-orange-50 text-orange-600', dark: 'bg-orange-900/20 text-orange-400' },
      gray: { light: 'bg-gray-100 text-gray-600', dark: 'bg-gray-800 text-gray-400' },
      indigo: { light: 'bg-indigo-50 text-indigo-600', dark: 'bg-indigo-900/20 text-indigo-400' },
      pink: { light: 'bg-pink-50 text-pink-600', dark: 'bg-pink-900/20 text-pink-400' },
      cyan: { light: 'bg-cyan-50 text-cyan-600', dark: 'bg-cyan-900/20 text-cyan-400' },
      rose: { light: 'bg-rose-50 text-rose-600', dark: 'bg-rose-900/20 text-rose-400' },
      emerald: { light: 'bg-emerald-50 text-emerald-600', dark: 'bg-emerald-900/20 text-emerald-400' },
      lime: { light: 'bg-lime-50 text-lime-600', dark: 'bg-lime-900/20 text-lime-400' },
      amber: { light: 'bg-amber-50 text-amber-600', dark: 'bg-amber-900/20 text-amber-400' },
      teal: { light: 'bg-teal-50 text-teal-600', dark: 'bg-teal-900/20 text-teal-400' },
    };
    const scheme = base[color || 'blue'];
    return isDark ? scheme.dark : scheme.light;
  }

  /** Get gradient from the registry instead of hardcoded map */
  getModuleGradient(moduleId: string): string {
    return this.registry.getModuleGradient(moduleId);
  }
}
