import { Injectable, signal, computed } from '@angular/core';
import { Tab, ModuleId } from '../models/module.model';
import { Home } from 'lucide-angular';

const HOME_TAB: Tab = {
  id: 'tab-home',
  title: 'Home',
  description: 'Dashboard & Module Launcher',
  icon: Home,
  breadcrumbs: [],
  moduleId: null,
};

@Injectable({ providedIn: 'root' })
export class TabService {
  // ── Private state ──────────────────────────────────
  private readonly _tabs = signal<Tab[]>([HOME_TAB]);
  private readonly _activeTabId = signal<string>('tab-home');

  // ── Public readonly signals ────────────────────────
  readonly tabs = this._tabs.asReadonly();
  readonly activeTabId = this._activeTabId.asReadonly();

  /** The currently active tab object */
  readonly activeTab = computed<Tab | undefined>(() =>
    this._tabs().find(t => t.id === this._activeTabId())
  );

  // ── Methods ────────────────────────────────────────

  /**
   * Open a tab. If a tab with the same title+moduleId exists, activate it.
   * Otherwise, create a new tab and activate it.
   */
  openTab(tab: Omit<Tab, 'id'> & { id?: string }) {
    const existing = this._tabs().find(
      t => t.title === tab.title && t.moduleId === tab.moduleId
    );
    if (existing) {
      this._activeTabId.set(existing.id);
      return;
    }
    const newTab: Tab = {
      ...tab,
      id: tab.id || `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    this._tabs.update(tabs => [...tabs, newTab]);
    this._activeTabId.set(newTab.id);
  }

  /** Close a tab. Home tab cannot be closed. Activates neighbor on close. */
  closeTab(tabId: string) {
    if (tabId === 'tab-home') return;

    const currentTabs = this._tabs();
    const idx = currentTabs.findIndex(t => t.id === tabId);
    if (idx === -1) return;

    // If closing the active tab, pick neighbor
    if (this._activeTabId() === tabId) {
      const next = currentTabs[idx + 1] ?? currentTabs[idx - 1];
      this._activeTabId.set(next?.id ?? 'tab-home');
    }

    this._tabs.update(tabs => tabs.filter(t => t.id !== tabId));
  }

  /** Close all tabs except Home */
  closeAllTabs() {
    this._tabs.update(tabs => tabs.filter(t => t.id === 'tab-home'));
    this._activeTabId.set('tab-home');
  }

  /** Close all tabs to the right of the given tab */
  closeTabsToRight(tabId: string) {
    const idx = this._tabs().findIndex(t => t.id === tabId);
    if (idx === -1) return;
    const keep = this._tabs().slice(0, idx + 1);
    this._tabs.set(keep);
    if (!keep.find(t => t.id === this._activeTabId())) {
      this._activeTabId.set(tabId);
    }
  }

  /** Set a tab as active */
  setActiveTab(tabId: string) {
    if (this._tabs().find(t => t.id === tabId)) {
      this._activeTabId.set(tabId);
    }
  }
}
