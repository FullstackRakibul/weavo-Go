/**
 * ══════════════════════════════════════════════════════════════════
 * SIDEBAR
 *
 * Order is fixed: brand, Quick Access, module changer, then the open
 * module's pages (filterable, scrolls) and the footer.
 *
 * Module list and navigation come from ModuleRegistryService. Quick
 * Access shortcuts still come from sidebar.constants.ts; their list
 * logic lives in quick-actions.ts. The user's shortcuts and their order
 * are saved in localStorage.
 *
 * The sidebar never opens tabs itself: it emits onAddTab and
 * MainLayoutComponent opens the tab once.
 * ══════════════════════════════════════════════════════════════════
 */
import {
  ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, output, signal, viewChild,
} from '@angular/core';
import { LucideAngularModule, ClipboardList, ListIndentIncrease, Search } from 'lucide-angular';
import { NavItemComponent } from './nav-item.component';
import { ModulePickerComponent } from './module-picker.component';
import { ModuleId, NavItem } from './sidebar.types';
import {
  DEFAULT_QUICK_ACTIONS, FIXED_QUICK_ACTION_IDS, ALL_AVAILABLE_ACTIONS, QUICK_ACCESS_STORAGE_KEY,
} from './sidebar.constants';
import { availableQuickActions, moveItem, restoreQuickActions } from './quick-actions';
import { QuickAction } from '../../../core/models/quick-action.model';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { TabRequest, TabService } from '../../../core/services/tab.service';
import { QuickAccessStateService } from '../../../core/services/quick-access-state.service';
import { QuickAccessComponent, QuickActionDragEvent } from '../quick-access/quick-access.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [LucideAngularModule, NavItemComponent, ModulePickerComponent, QuickAccessComponent],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  readonly registry = inject(ModuleRegistryService);
  readonly tabService = inject(TabService);
  /** Shared Quick Access state — the layout is chosen in ProfilePanelComponent */
  readonly qaState = inject(QuickAccessStateService);

  readonly activeModule = input<ModuleId | null>(null);
  readonly collapsed = input(false);
  /** Kept for MainLayoutComponent; the sidebar opens and closes the same way pinned or not. */
  readonly pinned = input(true);
  readonly isMobile = input(false);
  readonly onModuleChange = output<ModuleId>();
  readonly onAddTab = output<TabRequest>();
  /** Kept for MainLayoutComponent. Pinning now lives in the profile panel. */
  readonly onPinChange = output<boolean>();
  readonly onClose = output<void>();

  private readonly collapseButton = viewChild<ElementRef<HTMLButtonElement>>('collapseButton');

  // ── State ────────────────────────────────────────
  readonly isModuleMenuOpen = signal(false);
  readonly quickActionItems = signal<QuickAction[]>(loadQuickActions());
  readonly menuFilterQuery = signal('');
  readonly isReorderMode = this.qaState.reorderMode;
  readonly quickAccessStyle = this.qaState.layoutStyle;
  readonly FIXED_QUICK_ACTION_IDS = FIXED_QUICK_ACTION_IDS;

  // ── Computed ─────────────────────────────────────
  readonly availableActions = computed(() =>
    availableQuickActions(this.quickActionItems(), DEFAULT_QUICK_ACTIONS, ALL_AVAILABLE_ACTIONS),
  );

  /** The picker fills the sidebar while it is open or while no module is chosen. */
  readonly pickerExpanded = computed(() => this.isModuleMenuOpen() || !this.activeModule());

  private readonly currentNav = computed<NavItem[]>(() => {
    const id = this.activeModule();
    return id ? this.registry.getNavigationForModule(id) : [];
  });

  /** Navigation filtered by the menu filter: a matching group keeps all its pages. */
  readonly filteredCurrentNav = computed<NavItem[]>(() => {
    const query = this.menuFilterQuery().toLowerCase().trim();
    if (!query) return this.currentNav();
    return this.currentNav()
      .map((item) => {
        if (item.label.toLowerCase().includes(query)) return item;
        const matched = item.children?.filter((c) => c.label.toLowerCase().includes(query)) ?? [];
        return matched.length ? { ...item, children: matched } : null;
      })
      .filter((item): item is NavItem => item !== null);
  });

  readonly CollapseIcon = ListIndentIncrease;

  constructor() {
    effect(() => saveQuickActions(this.quickActionItems()));
  }
  readonly SearchIcon = Search;

  // ── Methods ──────────────────────────────────────
  focusCollapseButton(): void {
    this.collapseButton()?.nativeElement.focus();
  }

  handleAddAction(action: QuickAction): void {
    this.quickActionItems.update((items) => [...items, action]);
  }

  handleRemoveAction(actionId: string, event: MouseEvent): void {
    event.stopPropagation();
    if (FIXED_QUICK_ACTION_IDS.includes(actionId)) return;
    this.quickActionItems.update((items) => items.filter((i) => i.id !== actionId));
  }

  handleDragStart({ event, index }: QuickActionDragEvent): void {
    if (!event.dataTransfer) return;
    event.dataTransfer.setData('text/plain', String(index));
    event.dataTransfer.effectAllowed = 'move';
  }

  handleDrop({ event, index }: QuickActionDragEvent): void {
    event.preventDefault();
    const source = Number.parseInt(event.dataTransfer?.getData('text/plain') ?? '', 10);
    this.quickActionItems.update((items) => [...moveItem(items, source, index)]);
  }

  handleNavClick(item: NavItem, parentLabel?: string, parentIcon?: NavItem['icon']): void {
    const crumbs = [
      ...(parentLabel && parentIcon ? [{ label: parentLabel, icon: parentIcon }] : []),
      { label: item.label, icon: item.icon },
    ];
    this.openTab({
      id: item.id,
      title: item.label,
      description: item.description || `Manage and view ${item.label.toLowerCase()} information`,
      icon: item.icon,
      breadcrumbs: crumbs.map((b) => b.label),
      breadcrumbIcons: crumbs.map((b) => b.icon),
      moduleId: this.activeModule(),
    });
  }

  handleQuickActionClick(action: QuickAction): void {
    this.openTab({
      title: action.label,
      description: action.description || `Manage ${action.label.toLowerCase()} tasks`,
      icon: action.icon,
      breadcrumbs: ['Quick Actions'],
      breadcrumbIcons: [ClipboardList],
      moduleId: action.moduleId,
      path: action.path,
    });
  }

  selectModule(moduleId: ModuleId): void {
    this.registry.setActiveModule(moduleId);
    this.onModuleChange.emit(moduleId);
    this.isModuleMenuOpen.set(false);
    this.menuFilterQuery.set('');
  }

  /** MainLayoutComponent opens the tab; opening it here as well would open it twice. */
  private openTab(tab: TabRequest): void {
    this.onAddTab.emit(tab);
    if (this.isMobile()) this.onClose.emit();
  }
}

const QUICK_ACTION_CATALOG: readonly QuickAction[] = [...DEFAULT_QUICK_ACTIONS, ...ALL_AVAILABLE_ACTIONS];

/** The user's saved shortcuts, or the defaults when none are saved or storage fails. */
function loadQuickActions(): QuickAction[] {
  let saved: unknown = null;
  try {
    const raw = localStorage.getItem(QUICK_ACCESS_STORAGE_KEY);
    saved = raw === null ? null : JSON.parse(raw);
  } catch {
    saved = null; // unreadable storage or corrupt JSON
  }
  return restoreQuickActions(saved, QUICK_ACTION_CATALOG, DEFAULT_QUICK_ACTIONS, FIXED_QUICK_ACTION_IDS);
}

function saveQuickActions(items: readonly QuickAction[]): void {
  try {
    localStorage.setItem(QUICK_ACCESS_STORAGE_KEY, JSON.stringify(items.map((i) => i.id)));
  } catch {
    /* storage full or unavailable: the list still works for this session */
  }
}
