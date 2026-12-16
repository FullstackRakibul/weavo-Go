/**
 * ══════════════════════════════════════════════════════════════════
 * TAB SERVICE
 *
 * Manages the tab bar: opening/closing tabs, tracking the active
 * tab, and synchronising with the Angular Router.
 *
 * Identity: a tab's id IS its route path (see tab-identity.ts), so a
 * page is open in at most one tab, whichever control opened it.
 *
 * This service is the only place that maps the URL onto the active
 * tab. Tabs and the active tab are saved to localStorage.
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, signal, computed, inject, effect } from '@angular/core';
import { Router, NavigationEnd, Event as RouterEvent } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Tab, ModuleId } from '../models/module.model';
import { ModuleRegistryService } from './module-registry.service';
import { insertTabByModule } from './tab-order';
import {
  HOME_TAB_ID,
  LEGACY_HOME_TAB_ID,
  findTabForUrl,
  migrateSavedTabs,
  tabPathFor,
} from './tab-identity';
import { Home } from 'lucide-angular';

/** localStorage keys */
const STORAGE_KEY = 'weavo_open_tabs';
const ACTIVE_TAB_KEY = 'weavo_active_tab';
/** Key written by an older version; removed on logout. */
const LEGACY_STORAGE_KEY = 'weavo_tabs';

/** What callers pass to openTab: the id is optional, the path decides identity. */
export type TabRequest = Omit<Tab, 'id'> & Partial<Pick<Tab, 'id'>>;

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
  id: HOME_TAB_ID,
  path: HOME_TAB_ID,
  title: 'Home',
  description: 'Dashboard & Module Launcher',
  icon: Home,
  breadcrumbs: [],
  moduleId: null,
};

@Injectable({ providedIn: 'root' })
export class TabService {
  private readonly router = inject(Router);
  private readonly registry = inject(ModuleRegistryService);

  // ── Private state ──────────────────────────────────────────────
  private readonly _tabs = signal<Tab[]>([HOME_TAB]);
  private readonly _activeTabId = signal<string>(HOME_TAB_ID);

  // ── Public readonly signals ────────────────────────────────────
  readonly tabs = this._tabs.asReadonly();
  readonly activeTabId = this._activeTabId.asReadonly();

  /** The currently active tab object */
  readonly activeTab = computed<Tab | undefined>(() =>
    this._tabs().find(t => t.id === this._activeTabId())
  );

  constructor() {
    this.loadTabs();

    // Keep the active tab in step with the URL.
    this.router.events
      .pipe(filter((event: RouterEvent): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => this.syncTabFromUrl(event.urlAfterRedirects));

    // Auto-save tabs whenever they change
    effect(() => this.saveTabs(this._tabs(), this._activeTabId()));
  }

  // ══════════════════════════════════════════════════════════════
  //  PUBLIC METHODS
  // ══════════════════════════════════════════════════════════════

  /**
   * Open the tab for a page. If a tab with that path is already open it is
   * activated; otherwise a new tab is added next to its module's tabs.
   */
  openTab(tab: TabRequest): void {
    const path = tabPathFor(tab);
    const existing = this._tabs().find(t => t.id === path);
    if (existing) {
      this.activate(existing);
      return;
    }

    const newTab: Tab = { ...this.enrichTab(tab), id: path, path };
    this._tabs.update(tabs => insertTabByModule(tabs, newTab));
    this.activate(newTab);
  }

  /** Close a tab. Home cannot be closed. Closing the active tab activates a neighbour. */
  closeTab(tabId: string): void {
    if (tabId === HOME_TAB_ID) return;

    const currentTabs = this._tabs();
    const idx = currentTabs.findIndex(t => t.id === tabId);
    if (idx === -1) return;

    this._tabs.update(tabs => tabs.filter(t => t.id !== tabId));

    if (this._activeTabId() === tabId) {
      this.activate(currentTabs[idx + 1] ?? currentTabs[idx - 1] ?? HOME_TAB);
    }
  }

  /** Close all tabs except Home */
  closeAllTabs(): void {
    this._tabs.set([HOME_TAB]);
    this.activate(HOME_TAB);
  }

  /** Clear saved tabs from localStorage (call on logout) */
  clearSavedTabs(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(ACTIVE_TAB_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      /* ignore storage errors */
    }
  }

  /** Close all tabs to the right of the given tab */
  closeTabsToRight(tabId: string): void {
    const idx = this._tabs().findIndex(t => t.id === tabId);
    if (idx === -1) return;
    const keep = this._tabs().slice(0, idx + 1);
    this._tabs.set(keep);
    if (!keep.some(t => t.id === this._activeTabId())) {
      this.activate(keep[idx]);
    }
  }

  /** Set a tab as active and navigate to its route */
  setActiveTab(tabId: string): void {
    const tab = this._tabs().find(t => t.id === tabId);
    if (tab) this.activate(tab);
  }

  /**
   * Clear all persisted tab state and reset to Home.
   * Call this on logout to ensure a fresh session on next login.
   */
  clearPersistedState(): void {
    this.clearSavedTabs();
    this._tabs.set([HOME_TAB]);
    this._activeTabId.set(HOME_TAB_ID);
  }

  // ══════════════════════════════════════════════════════════════
  //  PRIVATE HELPERS
  // ══════════════════════════════════════════════════════════════

  private activate(tab: Tab): void {
    this._activeTabId.set(tab.id);
    void this.router.navigateByUrl(tab.path ?? tab.id);
  }

  /** Fill in the module's icon when the caller gave none. */
  private enrichTab(tab: TabRequest): TabRequest {
    if (!tab.moduleId || tab.icon) return tab;
    const mod = this.registry.getModuleById(tab.moduleId);
    return mod ? { ...tab, icon: mod.icon } : tab;
  }

  /** Activate the tab that owns the URL: exact path, else the longest parent path. */
  private syncTabFromUrl(url: string): void {
    const tab = findTabForUrl(this._tabs(), url);
    if (tab && tab.id !== this._activeTabId()) {
      this._activeTabId.set(tab.id);
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  PERSISTENCE
  // ══════════════════════════════════════════════════════════════

  /** Save tabs to localStorage (strips non-serializable icon refs). Home is always recreated. */
  private saveTabs(tabs: Tab[], activeTabId: string): void {
    try {
      const serializable: SerializableTab[] = tabs
        .filter(t => t.id !== HOME_TAB_ID)
        .map(t => ({
          id: t.id,
          title: t.title,
          description: t.description,
          breadcrumbs: t.breadcrumbs,
          moduleId: t.moduleId,
          path: t.path,
        }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
      localStorage.setItem(ACTIVE_TAB_KEY, activeTabId);
    } catch {
      /* ignore quota / private browsing errors */
    }
  }

  /**
   * Load saved tabs. Tabs saved by older versions (random ids, 'tab-home',
   * duplicates of one page) are rebuilt with path ids by migrateSavedTabs.
   */
  private loadTabs(): void {
    let parsed: unknown;
    let savedActiveId: string | null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      savedActiveId = localStorage.getItem(ACTIVE_TAB_KEY);
      if (!raw) return;
      parsed = JSON.parse(raw);
    } catch {
      return; // unreadable storage or corrupt JSON: start with Home only
    }

    const { tabs, activeId } = migrateSavedTabs(parsed, savedActiveId);
    const hydrated: Tab[] = tabs.map(t => {
      const mod = t.moduleId ? this.registry.getModuleById(t.moduleId) : undefined;
      return mod?.icon ? { ...t, icon: mod.icon } : t;
    });
    this._tabs.set([HOME_TAB, ...hydrated]);

    const active = activeId && activeId !== LEGACY_HOME_TAB_ID ? activeId : HOME_TAB_ID;
    if (active !== HOME_TAB_ID && hydrated.some(t => t.id === active)) {
      this._activeTabId.set(active);
      void this.router.navigateByUrl(active);
    }
  }
}
