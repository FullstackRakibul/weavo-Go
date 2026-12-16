import { Injectable, signal } from '@angular/core';

export type QuickAccessLayout = 'grid' | 'list';

/**
 * Shared signal-based state for the sidebar's Quick Access section.
 *
 * The layout is chosen in ProfilePanelComponent and read by SidebarComponent,
 * so the profile panel controls Quick Access without prop-drilling through
 * MainLayoutComponent. All items are always visible, so there is no paging.
 */
@Injectable({ providedIn: 'root' })
export class QuickAccessStateService {
  private readonly _layoutStyle = signal<QuickAccessLayout>('grid');
  private readonly _reorderMode = signal<boolean>(false);

  readonly layoutStyle = this._layoutStyle.asReadonly();
  readonly reorderMode = this._reorderMode.asReadonly();

  setLayoutStyle(style: QuickAccessLayout): void {
    this._layoutStyle.set(style);
  }

  toggleReorderMode(): void {
    this._reorderMode.update((v) => !v);
  }

  setReorderMode(value: boolean): void {
    this._reorderMode.set(value);
  }

  reset(): void {
    this._layoutStyle.set('grid');
    this._reorderMode.set(false);
  }
}
