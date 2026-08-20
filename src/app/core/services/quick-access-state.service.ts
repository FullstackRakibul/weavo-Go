import { Injectable, computed, signal } from '@angular/core';

export type QuickAccessLayout = 'grid' | 'list';

/**
 * Shared signal-based state for the Quick Access section.
 *
 * Written by ProfilePanelComponent (layout style, pagination, reorder mode)
 * and consumed by SidebarComponent / QuickAccessComponent, so the profile
 * panel controls the sidebar Quick Access without prop-drilling through
 * MainLayoutComponent.
 */
@Injectable({ providedIn: 'root' })
export class QuickAccessStateService {
  static readonly ITEMS_PER_PAGE = 4;
  readonly itemsPerPage = QuickAccessStateService.ITEMS_PER_PAGE;

  private readonly _layoutStyle = signal<QuickAccessLayout>('grid');
  private readonly _currentPage = signal<number>(0);
  private readonly _reorderMode = signal<boolean>(false);
  private readonly _totalItems = signal<number>(0);

  readonly layoutStyle = this._layoutStyle.asReadonly();
  readonly currentPage = this._currentPage.asReadonly();
  readonly reorderMode = this._reorderMode.asReadonly();

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this._totalItems() / this.itemsPerPage))
  );

  setLayoutStyle(style: QuickAccessLayout): void {
    this._layoutStyle.set(style);
  }

  /** Keep the page index valid whenever the item count changes. */
  setTotalItems(count: number): void {
    this._totalItems.set(Math.max(0, count));
    const lastPage = this.totalPages() - 1;
    if (this._currentPage() > lastPage) {
      this._currentPage.set(lastPage);
    }
  }

  setPage(page: number): void {
    const clamped = Math.min(Math.max(0, page), this.totalPages() - 1);
    this._currentPage.set(clamped);
  }

  nextPage(): void {
    this._currentPage.update((p) => (p + 1) % this.totalPages());
  }

  prevPage(): void {
    this._currentPage.update((p) => (p - 1 + this.totalPages()) % this.totalPages());
  }

  toggleReorderMode(): void {
    this._reorderMode.update((v) => !v);
  }

  setReorderMode(value: boolean): void {
    this._reorderMode.set(value);
  }

  reset(): void {
    this._layoutStyle.set('grid');
    this._currentPage.set(0);
    this._reorderMode.set(false);
    this._totalItems.set(0);
  }
}
