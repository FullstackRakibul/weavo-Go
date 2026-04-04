import { Injectable, signal, computed, inject } from '@angular/core';
import { Router, NavigationEnd, Event as RouterEvent } from '@angular/router';
import { filter } from 'rxjs/operators';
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
  constructor() {
    this.router.events.pipe(
      filter((event: RouterEvent): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.syncTabFromUrl(event.urlAfterRedirects);
    });
  }
  private router = inject(Router);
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
   * Otherwise, create a new tab, assign a path, and navigate to it.
   */
  openTab(tab: Omit<Tab, 'id'> & Partial<Pick<Tab, 'id'>>) {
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

    const newTab = {
      ...tab,
      id: tab.id ?? `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      path: tab.path ?? this.generatePath(tab as Tab)
    } as Tab;
    this._tabs.update(tabs => [...tabs, newTab]);
    this._activeTabId.set(newTab.id);
    if (newTab.path) {
      this.router.navigate([newTab.path]);
    }
  }


  private generatePath(tab: Tab): string {
    if (tab.moduleId) {
      return `/${tab.moduleId}/${tab.id}`;
    }
    return `/${tab.id}`;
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
    const tab = this._tabs().find(t => t.id === tabId);
    if (tab) {
      this._activeTabId.set(tabId);
      if (tab.path) {
        this.router.navigate([tab.path]);
      }
    }
  }

  private syncTabFromUrl(url: string): void {
    const tab = this._tabs().find(t => t.path && url.includes(t.path));
    if (tab && tab.id !== this._activeTabId()) {
      this._activeTabId.set(tab.id);
    } else if (!tab && this._activeTabId() !== HOME_TAB.id) {
      this._activeTabId.set(HOME_TAB.id);
    }
  }
}
