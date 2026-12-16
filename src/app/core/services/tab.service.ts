/**
 * ══════════════════════════════════════════════════════════════════
 * TAB SERVICE
 *
 * Manages the tab bar: opening/closing tabs, tracking the active
 * tab, and synchronising with the Angular Router.
 *
 * Enhanced: Uses ModuleRegistryService to enrich tab metadata
 * (icon, module info) and to determine if a module is routable.
 *
 * Tab Persistence: Automatically saves and restores tab state
 * to/from localStorage so tabs survive browser close/refresh.
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, signal, computed, inject, effect } from '@angular/core';
import { Router, NavigationEnd, Event as RouterEvent } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Tab, ModuleId } from '../models/module.model';
import { ModuleRegistryService } from './module-registry.service';
import { insertTabByModule } from './tab-order';
import { Home } from 'lucide-angular';

/** Key used for localStorage persistence */
const STORAGE_KEY = 'weavo_open_tabs';
const ACTIVE_TAB_KEY = 'weavo_active_tab';

/** Serializable version of Tab (no icon references — those can't be JSON-stringified) */
interface SerializableTab {
  id: string;
  title: string;
  description?: string;
  breadcrumbs?: string[];
  moduleId: ModuleId | null;
  path?: string;
}

const HOME_TAB: Tab = {
  id: 'tab-home',
  title: 'Home',
  description: 'Dashboard & Module Launcher',
  icon: Home,
  breadcrumbs: [],
  moduleId: null,
};

/**
 * Serializable subset of a Tab — excludes non-JSON-safe fields
 * like `icon` and `breadcrumbIcons` (Lucide component references).
 */
interface PersistedTab {
  id: string;
  title: string;
  description?: string;
  breadcrumbs?: string[];
  moduleId: ModuleId | null;
  path?: string;
}

/** localStorage keys */
const STORAGE_KEY_TABS = 'weavo_tabs';
const STORAGE_KEY_ACTIVE = 'weavo_active_tab';

@Injectable({ providedIn: 'root' })
export class TabService {
  private readonly router = inject(Router);
  private readonly registry = inject(ModuleRegistryService);

  // ── Private state ──────────────────────────────────────────────
  private readonly _tabs = signal<Tab[]>([HOME_TAB]);
  private readonly _activeTabId = signal<string>('tab-home');

  /** Flag to prevent persistence during initial restoration */
  private _restoringState = false;

  // ── Public readonly signals ────────────────────────────────────
  readonly tabs = this._tabs.asReadonly();
  readonly activeTabId = this._activeTabId.asReadonly();

  /** The currently active tab object */
  readonly activeTab = computed<Tab | undefined>(() =>
    this._tabs().find(t => t.id === this._activeTabId())
  );

  constructor() {
    // Restore saved tabs from localStorage
    this.loadTabs();

    // Listen to router navigations and keep the active tab in sync
    this.router.events.pipe(
      filter((event: RouterEvent): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.syncTabFromUrl(event.urlAfterRedirects);
    });

    // Auto-save tabs whenever they change
    effect(() => {
      const tabs = this._tabs();
      const activeId = this._activeTabId();
      this.saveTabs(tabs, activeId);
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  PUBLIC METHODS
  // ══════════════════════════════════════════════════════════════

  /**
   * Open a tab. If a tab with the same title+moduleId exists, activate it.
   * Otherwise, create a new tab (enriched with module metadata) and navigate.
   */
  openTab(tab: Omit<Tab, 'id'> & Partial<Pick<Tab, 'id'>>): void {
    const existing = this._tabs().find(
      t => t.title === tab.title && t.moduleId === tab.moduleId
    );
    if (existing) {
      this._activeTabId.set(existing.id);
      if (existing.path) {
        this.router.navigate([existing.path]);
      }
      return;
    }

    // Enrich with module metadata if available
    const enriched = this.enrichTab(tab);

    const newTab: Tab = {
      ...enriched,
      id: tab.id ?? `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      path: enriched.path ?? this.generatePath(enriched as Tab),
    };
    // Keep a module's tabs together: insert after its last open tab.
    this._tabs.update(tabs => insertTabByModule(tabs, newTab));
    this._activeTabId.set(newTab.id);
    if (newTab.path) {
      this.router.navigate([newTab.path]);
    }
  }

  /** Close a tab. Home tab cannot be closed. Activates neighbor on close. */
  closeTab(tabId: string): void {
    if (tabId === 'tab-home') return;

    const currentTabs = this._tabs();
    const idx = currentTabs.findIndex(t => t.id === tabId);
    if (idx === -1) return;

    // If closing the active tab, pick neighbor
    if (this._activeTabId() === tabId) {
      const next = currentTabs[idx + 1] ?? currentTabs[idx - 1];
      const nextId = next?.id ?? 'tab-home';
      this._activeTabId.set(nextId);
      const nextTab = currentTabs.find(t => t.id === nextId);
      if (nextTab?.path) {
        this.router.navigate([nextTab.path]);
      } else {
        this.router.navigate(['/']);
      }
    }

    this._tabs.update(tabs => tabs.filter(t => t.id !== tabId));
  }

  /** Close all tabs except Home */
  closeAllTabs(): void {
    this._tabs.update(tabs => tabs.filter(t => t.id === 'tab-home'));
    this._activeTabId.set('tab-home');
    this.router.navigate(['/']);
  }

  /** Clear saved tabs from localStorage (call on logout) */
  clearSavedTabs(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(ACTIVE_TAB_KEY);
    } catch { /* ignore storage errors */ }
  }

  /** Close all tabs to the right of the given tab */
  closeTabsToRight(tabId: string): void {
    const idx = this._tabs().findIndex(t => t.id === tabId);
    if (idx === -1) return;
    const keep = this._tabs().slice(0, idx + 1);
    this._tabs.set(keep);
    if (!keep.find(t => t.id === this._activeTabId())) {
      this._activeTabId.set(tabId);
    }
  }

  /** Set a tab as active and navigate to its route */
  setActiveTab(tabId: string): void {
    const tab = this._tabs().find(t => t.id === tabId);
    if (tab) {
      this._activeTabId.set(tabId);
      if (tab.path) {
        this.router.navigate([tab.path]);
      } else if (tabId === 'tab-home') {
        this.router.navigate(['/']);
      }
    }
  }

  /**
   * Clear all persisted tab state.
   * Call this on logout to ensure a fresh session on next login.
   */
  clearPersistedState(): void {
    localStorage.removeItem(STORAGE_KEY_TABS);
    localStorage.removeItem(STORAGE_KEY_ACTIVE);
    this._tabs.set([HOME_TAB]);
    this._activeTabId.set('tab-home');
  }

  // ══════════════════════════════════════════════════════════════
  //  PERSISTENCE
  // ══════════════════════════════════════════════════════════════

  /**
   * Save current tab state to localStorage.
   * Only serializable fields are persisted (no Lucide icon refs).
   */
  private persistState(tabs: Tab[], activeTabId: string): void {
    try {
      const serializable: PersistedTab[] = tabs
        .filter(t => t.id !== 'tab-home') // Home tab is always recreated
        .map(t => ({
          id: t.id,
          title: t.title,
          description: t.description,
          breadcrumbs: t.breadcrumbs,
          moduleId: t.moduleId,
          path: t.path,
        }));

      localStorage.setItem(STORAGE_KEY_TABS, JSON.stringify(serializable));
      localStorage.setItem(STORAGE_KEY_ACTIVE, activeTabId);
    } catch {
      // localStorage may be full or unavailable — fail silently
      console.warn('[TabService] Failed to persist tab state');
    }
  }

  /**
   * Restore tab state from localStorage on app startup.
   * Re-enriches each tab with Lucide icon refs from the ModuleRegistry.
   */
  private restoreState(): void {
    try {
      const tabsJson = localStorage.getItem(STORAGE_KEY_TABS);
      const activeId = localStorage.getItem(STORAGE_KEY_ACTIVE);

      if (!tabsJson) return;

      const persisted: PersistedTab[] = JSON.parse(tabsJson);
      if (!Array.isArray(persisted) || persisted.length === 0) return;

      this._restoringState = true;

      // Re-hydrate each persisted tab with icon from module registry
      const restoredTabs: Tab[] = persisted.map(pt => {
        const enriched: Tab = {
          id: pt.id,
          title: pt.title,
          description: pt.description,
          breadcrumbs: pt.breadcrumbs,
          moduleId: pt.moduleId,
          path: pt.path,
        };

        // Restore icon from module registry
        if (pt.moduleId) {
          const mod = this.registry.getModuleById(pt.moduleId);
          if (mod?.icon) {
            enriched.icon = mod.icon;
          }
        }

        return enriched;
      });

      // Set state: Home tab always first + restored tabs
      this._tabs.set([HOME_TAB, ...restoredTabs]);

      // Restore active tab (validate it still exists)
      if (activeId) {
        const exists = [HOME_TAB, ...restoredTabs].some(t => t.id === activeId);
        if (exists) {
          this._activeTabId.set(activeId);
        }
      }

      this._restoringState = false;
    } catch {
      // Corrupted data — start fresh
      console.warn('[TabService] Failed to restore tab state, starting fresh');
      localStorage.removeItem(STORAGE_KEY_TABS);
      localStorage.removeItem(STORAGE_KEY_ACTIVE);
      this._restoringState = false;
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  PRIVATE HELPERS
  // ══════════════════════════════════════════════════════════════

  /**
   * Enrich a tab with module metadata from the registry.
   * Fills in icon from the module if not provided.
   */
  private enrichTab(tab: Omit<Tab, 'id'> & Partial<Pick<Tab, 'id'>>): Omit<Tab, 'id'> & Partial<Pick<Tab, 'id'>> {
    if (!tab.moduleId) return tab;

    const mod = this.registry.getModuleById(tab.moduleId);
    if (!mod) return tab;

    return {
      ...tab,
      icon: tab.icon ?? mod.icon,
    };
  }

  /** Generate a route path for a tab based on its module and id */
  private generatePath(tab: Tab): string {
    if (tab.moduleId) {
      return `/${tab.moduleId}/${tab.id}`;
    }
    return `/${tab.id}`;
  }

  /** Match the current URL to an existing tab and sync the active tab */
  private syncTabFromUrl(url: string): void {
    const tab = this._tabs().find(t => t.path && url.includes(t.path));
    if (tab && tab.id !== this._activeTabId()) {
      this._activeTabId.set(tab.id);
    } else if (!tab && (url === '/' || url === '' || url === '#/')) {
      this._activeTabId.set(HOME_TAB.id);
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  PERSISTENCE
  // ══════════════════════════════════════════════════════════════

  /** Save tabs to localStorage (strips non-serializable icon refs) */
  private saveTabs(tabs: Tab[], activeTabId: string): void {
    try {
      const serializable: SerializableTab[] = tabs.map(t => ({
        id: t.id,
        title: t.title,
        description: t.description,
        breadcrumbs: t.breadcrumbs,
        moduleId: t.moduleId,
        path: t.path,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
      localStorage.setItem(ACTIVE_TAB_KEY, activeTabId);
    } catch { /* ignore quota / private browsing errors */ }
  }

  /** Load tabs from localStorage and re-hydrate icon references */
  private loadTabs(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const savedActiveId = localStorage.getItem(ACTIVE_TAB_KEY);
      if (!raw) return;

      const saved: SerializableTab[] = JSON.parse(raw);
      if (!Array.isArray(saved) || saved.length === 0) return;

      // Re-hydrate tabs with icon references from the registry
      const hydrated: Tab[] = saved.map(s => {
        // Home tab is special — always use the constant
        if (s.id === 'tab-home') return { ...HOME_TAB };

        // Re-attach module icon from registry
        const mod = s.moduleId ? this.registry.getModuleById(s.moduleId) : null;
        return {
          ...s,
          icon: mod?.icon ?? undefined,
          breadcrumbIcons: undefined, // breadcrumbIcons can't be restored, not critical
        } as Tab;
      });

      // Ensure Home tab is always first
      if (!hydrated.find(t => t.id === 'tab-home')) {
        hydrated.unshift({ ...HOME_TAB });
      }

      this._tabs.set(hydrated);

      // Restore active tab
      if (savedActiveId && hydrated.find(t => t.id === savedActiveId)) {
        this._activeTabId.set(savedActiveId);
        const activeTab = hydrated.find(t => t.id === savedActiveId);
        if (activeTab?.path) {
          this.router.navigate([activeTab.path]);
        }
      }
    } catch { /* ignore parse / storage errors */ }
  }
}
