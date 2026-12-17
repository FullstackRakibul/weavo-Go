import { Injectable, signal } from '@angular/core';

export type QuickAccessLayout = 'grid' | 'list';

/** localStorage key for the collapsed (icons only) state: '1' collapsed, '0' open. */
export const QUICK_ACCESS_COLLAPSED_KEY = 'weavo_quick_access_collapsed';

/** Saved collapsed state; anything missing, unreadable or unknown means open. */
export function readQuickAccessCollapsed(): boolean {
  try {
    return localStorage.getItem(QUICK_ACCESS_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Shared signal-based state for the sidebar's Quick Access section.
 *
 * The layout is chosen in ProfilePanelComponent and read by SidebarComponent,
 * so the profile panel controls Quick Access without prop-drilling through
 * MainLayoutComponent. All items are always visible, so there is no paging.
 * Collapsed shows the shortcuts as one row of icons; it is saved per browser.
 */
@Injectable({ providedIn: 'root' })
export class QuickAccessStateService {
  private readonly _layoutStyle = signal<QuickAccessLayout>('grid');
  private readonly _reorderMode = signal<boolean>(false);
  private readonly _collapsed = signal<boolean>(readQuickAccessCollapsed());

  readonly layoutStyle = this._layoutStyle.asReadonly();
  readonly reorderMode = this._reorderMode.asReadonly();
  readonly collapsed = this._collapsed.asReadonly();

  setLayoutStyle(style: QuickAccessLayout): void {
    this._layoutStyle.set(style);
  }

  toggleReorderMode(): void {
    this._reorderMode.update((v) => !v);
  }

  setReorderMode(value: boolean): void {
    this._reorderMode.set(value);
  }

  /** Switch between names and icons only. Leaves edit mode, as edit always shows names. */
  toggleCollapsed(): void {
    const next = !this._collapsed();
    this._collapsed.set(next);
    this._reorderMode.set(false);
    try {
      localStorage.setItem(QUICK_ACCESS_COLLAPSED_KEY, next ? '1' : '0');
    } catch {
      /* storage full or unavailable: the state still applies for this session */
    }
  }

  reset(): void {
    this._layoutStyle.set('grid');
    this._reorderMode.set(false);
  }
}
