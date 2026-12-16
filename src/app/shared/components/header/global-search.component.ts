import {
  Component, ElementRef, EventEmitter, Input, Output,
  HostListener, ViewChild, ChangeDetectionStrategy, signal, computed
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, Command, X, ArrowRight,
  LayoutGrid, FileText, ChevronRight, Sparkles
} from 'lucide-angular';
import { Module } from './types';
import { ModuleId, Tab } from '../sidebar/sidebar.types';

/** Pages the search can open. The id is the route path, as for every tab. */
const SEARCHABLE_PAGES: Tab[] = [
  { id: '/hcm/attendance', path: '/hcm/attendance', title: 'Dashboard', description: 'Attendance & Leave Overview', breadcrumbs: ['HCM', 'Dashboard'], moduleId: 'hcm' },
  { id: '/hcm/employees', path: '/hcm/employees', title: 'Employee Database', description: 'Manage Employee Records', breadcrumbs: ['HCM', 'Employees'], moduleId: 'hcm' },
  { id: '/approvals', path: '/approvals', title: 'Approvals', description: 'Pending Request Approvals', breadcrumbs: ['Quick Actions', 'Approvals'], moduleId: null },
  { id: '/projects/task-manager', path: '/projects/task-manager', title: 'Task Manager', description: 'Track & Manage Tasks', breadcrumbs: ['Project', 'Tasks'], moduleId: 'projects' },
  { id: '/hcm/performance', path: '/hcm/performance', title: 'Performance', description: 'Employee Performance Metrics', breadcrumbs: ['HCM', 'Performance'], moduleId: 'hcm' },
  { id: '/administration/role-perms', path: '/administration/role-perms', title: 'Roles & Permissions', description: 'Manage User Roles', breadcrumbs: ['Admin', 'Roles'], moduleId: 'administration' },
  { id: '/administration/user-mgmt', path: '/administration/user-mgmt', title: 'Users', description: 'System User Management', breadcrumbs: ['Admin', 'Users'], moduleId: 'administration' },
  { id: '/administration/audit-logs', path: '/administration/audit-logs', title: 'Audit Logs', description: 'System Activity Logs', breadcrumbs: ['Admin', 'Security', 'Logs'], moduleId: 'administration' },
  { id: '/administration/sessions', path: '/administration/sessions', title: 'Active Sessions', description: 'Manage Active User Sessions', breadcrumbs: ['Admin', 'Security', 'Sessions'], moduleId: 'administration' },
];

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Trigger: a field-like button at ≥768px, an icon button below -->
    <button
      #triggerRef
      type="button"
      (click)="openSearch()"
      class="search-trigger"
      [class.search-trigger--icon]="variant === 'icon'"
      title="Search (Ctrl + K)"
      aria-label="Open search"
      aria-haspopup="dialog"
      [attr.aria-expanded]="isOpen()"
    >
      <lucide-icon [img]="SearchIcon" [size]="16" [strokeWidth]="1.75" class="search-trigger__icon"></lucide-icon>
      <span class="search-trigger__label">Search</span>
      <kbd class="search-trigger__kbd">Ctrl K</kbd>
    </button>

    <!-- Command Palette Modal Overlay -->
    @if (isOpen()) {
      <div
        class="search-overlay"
        (click)="onOverlayClick($event)"
        role="dialog"
        aria-modal="true"
        aria-label="Search modules and pages"
      >
        <div
          #modalRef
          class="search-modal"
          (click)="$event.stopPropagation()"
        >
          <!-- Search Input Header -->
          <div class="search-modal__header">
            <lucide-icon [img]="SearchIcon" [size]="16" class="search-modal__header-icon" [strokeWidth]="2"></lucide-icon>
            <input
              #inputRef
              type="text"
              [(ngModel)]="query"
              (ngModelChange)="onQueryChange()"
              (keydown)="onInputKey($event)"
              placeholder="Search modules, pages, or tasks..."
              class="search-modal__input"
              autocomplete="off"
              spellcheck="false"
            />
            <button
              (click)="closeSearch()"
              class="search-modal__close"
              aria-label="Close search"
            >
              <span class="search-modal__close-kbd">ESC</span>
            </button>
          </div>

          <!-- Results Area -->
          <div class="search-modal__body">
            <!-- Modules Section (always visible, filtered by query) -->
            @if (displayModules.length > 0) {
              <div class="search-modal__section">
                <h3 class="search-modal__section-title">
                  <lucide-icon [img]="LayoutGridIcon" class="w-3 h-3 opacity-50"></lucide-icon>
                  Modules
                  <span class="search-modal__section-count">{{ displayModules.length }}</span>
                </h3>
                <div class="search-modal__grid">
                  @for (module of displayModules; track module.id) {
                    @let mi = $index;
                    <button
                      (click)="selectModule(module.id)"
                      (mouseenter)="activeIndex.set(mi)"
                      class="search-module-card"
                      [class.is-active]="activeIndex() === mi"
                      [attr.data-result]="mi"
                    >
                      <div class="search-module-card__icon">
                        <lucide-icon [img]="module.icon || LayoutGridIcon" class="w-4 h-4"></lucide-icon>
                      </div>
                      <div class="search-module-card__info">
                        <div class="search-module-card__name">{{ module.label }}</div>
                        <div class="search-module-card__desc">{{ module.description }}</div>
                      </div>
                      <lucide-icon [img]="ArrowRightIcon" class="search-module-card__arrow"></lucide-icon>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Pages Section (shown when query typed) -->
            @if (filteredPages.length > 0) {
              <div class="search-modal__section">
                <h3 class="search-modal__section-title">
                  <lucide-icon [img]="FileTextIcon" class="w-3 h-3 opacity-50"></lucide-icon>
                  Pages & Views
                  <span class="search-modal__section-count">{{ filteredPages.length }}</span>
                </h3>
                <div class="search-modal__list">
                  @for (page of filteredPages; track page.id) {
                    @let pi = displayModules.length + $index;
                    <button
                      (click)="selectPage(page)"
                      (mouseenter)="activeIndex.set(pi)"
                      class="search-page-item"
                      [class.is-active]="activeIndex() === pi"
                      [attr.data-result]="pi"
                    >
                      <div class="search-page-item__icon">
                        <lucide-icon [img]="FileTextIcon" class="w-3.5 h-3.5"></lucide-icon>
                      </div>
                      <div class="search-page-item__info">
                        <div class="search-page-item__title">{{ page.title }}</div>
                        <div class="search-page-item__breadcrumbs">
                          @for (crumb of page.breadcrumbs; track crumb; let i = $index) {
                            @if (i > 0) {
                              <lucide-icon [img]="ChevronRightIcon" class="w-2.5 h-2.5 opacity-40"></lucide-icon>
                            }
                            <span>{{ crumb }}</span>
                          }
                        </div>
                      </div>
                      <span class="search-page-item__badge">Page</span>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- No Results -->
            @if (query && !hasResults) {
              <div class="search-modal__empty">
                <lucide-icon [img]="SearchIcon" class="w-8 h-8 opacity-15"></lucide-icon>
                <p>No results for "<strong>{{ query }}</strong>"</p>
                <span class="text-xs opacity-60">Try a different search term</span>
              </div>
            }
          </div>

          <!-- Footer -->
          <div class="search-modal__footer">
            <div class="search-modal__footer-hints">
              <span><kbd>↑↓</kbd> navigate</span>
              <span><kbd>↵</kbd> select</span>
              <span><kbd>esc</kbd> close</span>
            </div>
            <div class="search-modal__footer-brand">
              <lucide-icon [img]="SparklesIcon" class="w-3 h-3 opacity-40"></lucide-icon>
              WeavoGo
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }

    /* ═══════════════════════════════════════════
       TRIGGER BUTTON (shell style: grey, no border)
       ═══════════════════════════════════════════ */
    .search-trigger {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: none;
      width: clamp(170px, 22vw, 280px);
      height: 30px;
      padding: 0 5px 0 10px;
      border-radius: 8px;
      background: hsl(var(--shell-hover));
      color: hsl(var(--shell-label));
      font-size: 13px;
      cursor: pointer;
      transition: background-color 140ms, color 140ms;
    }
    .search-trigger:hover,
    .search-trigger[aria-expanded='true'] {
      background: hsl(var(--shell-active));
      color: hsl(var(--foreground));
    }
    .search-trigger:focus-visible {
      outline: 2px solid hsl(var(--foreground) / 0.55);
      outline-offset: -2px;
    }
    .search-trigger__icon { flex: none; display: flex; }
    .search-trigger__label { flex: 1; text-align: left; white-space: nowrap; }
    .search-trigger__kbd {
      padding: 0 5px;
      border-radius: 6px;
      background: hsl(var(--shell));
      color: hsl(var(--shell-label));
      font: 500 11px/20px "Ubuntu Sans", sans-serif;
      white-space: nowrap;
    }

    /* Icon form: the shared 30px icon button (44px for touch below 1024px) */
    .search-trigger--icon {
      width: 30px;
      padding: 0;
      justify-content: center;
      background: none;
      color: hsl(var(--shell-foreground));
    }
    .search-trigger--icon .search-trigger__label,
    .search-trigger--icon .search-trigger__kbd { display: none; }
    @media (max-width: 767px) {
      .search-trigger {
        width: 30px;
        padding: 0;
        justify-content: center;
        background: none;
        color: hsl(var(--shell-foreground));
      }
      .search-trigger__label,
      .search-trigger__kbd { display: none; }
    }
    @media (max-width: 1023px) {
      .search-trigger { height: 44px; }
      .search-trigger--icon { width: 44px; }
    }
    @media (max-width: 767px) {
      .search-trigger { width: 44px; }
    }

    /* ═══════════════════════════════════════════
       OVERLAY
       ═══════════════════════════════════════════ */
    .search-overlay {
      position: fixed;
      inset: 0;
      z-index: 200;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding-top: 12vh;
      padding-left: 1rem;
      padding-right: 1rem;
      background: hsl(var(--background) / 0.75);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      animation: overlayFadeIn 0.15s ease-out;
    }

    /* ═══════════════════════════════════════════
       MODAL
       ═══════════════════════════════════════════ */
    .search-modal {
      width: 100%;
      max-width: 38rem;
      background: hsl(var(--popover));
      border: 1px solid hsl(var(--border));
      border-radius: 0.75rem;
      box-shadow:
        0 20px 60px -10px rgba(0,0,0,0.15),
        0 8px 20px -6px rgba(0,0,0,0.08);
      overflow: hidden;
      animation: modalSlideIn 0.2s ease-out;
    }

    /* Header */
    .search-modal__header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid hsl(var(--border) / 0.5);
    }
    .search-modal__header-icon {
      width: 1.125rem;
      height: 1.125rem;
      color: hsl(var(--muted-foreground));
      flex-shrink: 0;
    }
    .search-modal__input {
      flex: 1;
      background: transparent;
      border: none;
      outline: none;
      font-size: 0.9375rem;
      color: hsl(var(--foreground));
      font-family: inherit;
    }
    .search-modal__input::placeholder {
      color: hsl(var(--muted-foreground) / 0.5);
    }
    .search-modal__close {
      padding: 0.125rem;
      border-radius: 0.375rem;
      cursor: pointer;
      transition: all 0.15s;
      background: transparent;
      border: none;
    }
    .search-modal__close:hover {
      background: hsl(var(--muted));
    }
    .search-modal__close-kbd {
      font-size: 0.625rem;
      font-family: ui-monospace, SFMono-Regular, monospace;
      color: hsl(var(--muted-foreground));
      border: 1px solid hsl(var(--border) / 0.5);
      padding: 2px 6px;
      border-radius: 0.25rem;
      background: hsl(var(--muted) / 0.4);
    }

    /* Body */
    .search-modal__body {
      max-height: 55vh;
      overflow-y: auto;
      padding: 0.5rem;
    }

    /* Section */
    .search-modal__section {
      margin-bottom: 0.25rem;
    }
    .search-modal__section-title {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.375rem 0.625rem;
      font-size: 0.65rem;
      font-weight: 600;
      color: hsl(var(--muted-foreground));
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .search-modal__section-count {
      font-size: 0.6rem;
      background: hsl(var(--muted) / 0.6);
      color: hsl(var(--muted-foreground));
      padding: 0 0.375rem;
      border-radius: 9999px;
      font-weight: 500;
    }

    /* Module grid */
    .search-modal__grid {
      display: grid;
      grid-template-columns: repeat(1, 1fr);
      gap: 2px;
    }

    /* Module card */
    .search-module-card {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.5rem 0.625rem;
      border-radius: 0.5rem;
      border: none;
      background: transparent;
      cursor: pointer;
      transition: all 0.15s ease;
      text-align: left;
      width: 100%;
    }
    .search-module-card:hover,
    .search-module-card.is-active {
      background: hsl(var(--muted) / 0.7);
    }
    .search-module-card__icon {
      width: 2rem;
      height: 2rem;
      border-radius: 0.375rem;
      display: flex;
      align-items: center;
      justify-content: center;
      color: hsl(var(--primary));
      background: hsl(var(--primary) / 0.08);
      flex-shrink: 0;
      transition: all 0.15s;
    }
    .search-module-card:hover .search-module-card__icon,
    .search-module-card.is-active .search-module-card__icon {
      background: hsl(var(--primary));
      color: hsl(var(--primary-foreground));
    }
    .search-module-card__info {
      flex: 1;
      min-width: 0;
    }
    .search-module-card__name {
      font-size: 0.8125rem;
      font-weight: 500;
      color: hsl(var(--foreground));
      line-height: 1.3;
    }
    .search-module-card__desc {
      font-size: 0.6875rem;
      color: hsl(var(--muted-foreground));
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .search-module-card__arrow {
      width: 0.875rem;
      height: 0.875rem;
      color: hsl(var(--muted-foreground));
      opacity: 0;
      transition: opacity 0.15s;
      flex-shrink: 0;
    }
    .search-module-card:hover .search-module-card__arrow,
    .search-module-card.is-active .search-module-card__arrow {
      opacity: 1;
    }

    /* Page list */
    .search-modal__list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .search-page-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.5rem 0.625rem;
      border-radius: 0.5rem;
      border: none;
      background: transparent;
      cursor: pointer;
      transition: all 0.15s ease;
      text-align: left;
      width: 100%;
    }
    .search-page-item:hover,
    .search-page-item.is-active {
      background: hsl(var(--muted) / 0.7);
    }
    .search-page-item__icon {
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 0.375rem;
      display: flex;
      align-items: center;
      justify-content: center;
      color: hsl(var(--muted-foreground));
      background: hsl(var(--muted));
      flex-shrink: 0;
      transition: all 0.15s;
    }
    .search-page-item:hover .search-page-item__icon,
    .search-page-item.is-active .search-page-item__icon {
      color: hsl(var(--primary));
      background: hsl(var(--primary) / 0.08);
    }
    .search-page-item__info {
      flex: 1;
      min-width: 0;
    }
    .search-page-item__title {
      font-size: 0.8125rem;
      font-weight: 500;
      color: hsl(var(--foreground));
      line-height: 1.3;
    }
    .search-page-item__breadcrumbs {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      font-size: 0.6875rem;
      color: hsl(var(--muted-foreground));
    }
    .search-page-item__badge {
      font-size: 0.5625rem;
      font-family: ui-monospace, SFMono-Regular, monospace;
      color: hsl(var(--muted-foreground));
      border: 1px solid hsl(var(--border) / 0.5);
      padding: 1px 6px;
      border-radius: 0.25rem;
      background: hsl(var(--muted) / 0.3);
      flex-shrink: 0;
    }

    /* Empty state */
    .search-modal__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      padding: 2rem 1rem;
      color: hsl(var(--muted-foreground));
      font-size: 0.8125rem;
    }

    /* Footer */
    .search-modal__footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.5rem 1rem;
      border-top: 1px solid hsl(var(--border) / 0.5);
      background: hsl(var(--muted) / 0.2);
    }
    .search-modal__footer-hints {
      display: flex;
      gap: 0.75rem;
      font-size: 0.625rem;
      color: hsl(var(--muted-foreground) / 0.7);
    }
    .search-modal__footer-hints kbd {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-weight: 600;
      font-size: 0.625rem;
    }
    .search-modal__footer-brand {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      font-size: 0.625rem;
      color: hsl(var(--muted-foreground) / 0.5);
      font-weight: 500;
    }

    /* ═══════════════════════════════════════════
       ANIMATIONS
       ═══════════════════════════════════════════ */
    @keyframes overlayFadeIn {
      from { opacity: 0; backdrop-filter: blur(0); }
      to { opacity: 1; backdrop-filter: blur(8px); }
    }
    @keyframes modalSlideIn {
      0% {
        opacity: 0;
        transform: translateY(-12px) scale(0.96);
      }
      60% {
        opacity: 1;
      }
      100% {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
    .search-overlay { animation: overlayFadeIn 0.18s ease-out; }
    .search-modal {
      animation: modalSlideIn 0.24s cubic-bezier(0.32, 0.72, 0, 1);
    }

    /* ═══════════════════════════════════════════
       RESPONSIVE
       ═══════════════════════════════════════════ */
    @media (max-width: 639px) {
      .search-overlay {
        padding-top: 2rem;
        padding-left: 0.5rem;
        padding-right: 0.5rem;
      }
      .search-modal {
        max-width: 100%;
        border-radius: 0.625rem;
      }
      .search-modal__body {
        max-height: 65vh;
      }
      .search-modal__footer-hints {
        gap: 0.5rem;
      }
    }

    @media (min-width: 1024px) {
      .search-modal__grid {
        grid-template-columns: repeat(1, 1fr);
      }
    }
  `]
})
export class GlobalSearchComponent {
  @Input() modules: Module[] = [];
  @Input() variant: 'icon' | 'bar' = 'bar';
  @Output() onModuleChange = new EventEmitter<ModuleId>();
  @Output() onAddTab = new EventEmitter<Tab>();

  @ViewChild('inputRef') inputRef!: ElementRef<HTMLInputElement>;
  @ViewChild('modalRef') modalRef!: ElementRef<HTMLDivElement>;
  @ViewChild('triggerRef') triggerRef?: ElementRef<HTMLButtonElement>;

  /** Highlighted result: modules first, then pages. The first one starts highlighted. */
  readonly activeIndex = signal(0);
  /** Element focused before the palette opened; focus returns there on close. */
  private returnFocus: HTMLElement | null = null;

  readonly isOpen = signal(false);
  query = '';
  filteredModules: Module[] = [];
  filteredPages: Tab[] = [];

  readonly SearchIcon = Search;
  readonly CommandIcon = Command;
  readonly XIcon = X;
  readonly ArrowRightIcon = ArrowRight;
  readonly LayoutGridIcon = LayoutGrid;
  readonly FileTextIcon = FileText;
  readonly ChevronRightIcon = ChevronRight;
  readonly SparklesIcon = Sparkles;

  /** All modules visible by default (when no query) */
  get displayModules(): Module[] {
    return this.query ? this.filteredModules : this.modules;
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent) {
    // Support both Ctrl+K and Win+K (metaKey covers Windows key on some browsers)
    if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
      event.preventDefault();
      if (this.isOpen()) {
        this.closeSearch();
      } else {
        this.openSearch();
      }
    }
    if (event.key === 'Escape' && this.isOpen()) {
      this.closeSearch();
    }
  }

  openSearch(): void {
    if (this.isOpen()) return;
    const active = document.activeElement;
    this.returnFocus = active instanceof HTMLElement ? active : this.triggerRef?.nativeElement ?? null;
    this.activeIndex.set(0);
    this.isOpen.set(true);
    setTimeout(() => this.inputRef?.nativeElement?.focus(), 50);
  }

  closeSearch(): void {
    this.isOpen.set(false);
    this.query = '';
    this.filteredModules = [];
    this.filteredPages = [];
    const target = this.returnFocus;
    this.returnFocus = null;
    setTimeout(() => target?.focus());
  }

  /** ↑↓ move the highlight, ↵ opens it. */
  onInputKey(event: KeyboardEvent): void {
    const total = this.displayModules.length + this.filteredPages.length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!total) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      this.activeIndex.set((this.activeIndex() + step + total) % total);
      this.modalRef?.nativeElement
        .querySelector(`[data-result="${this.activeIndex()}"]`)
        ?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      this.openActive();
    }
  }

  private openActive(): void {
    const i = this.activeIndex();
    const modules = this.displayModules;
    if (i < modules.length) {
      this.selectModule(modules[i].id);
      return;
    }
    const page = this.filteredPages[i - modules.length];
    if (page) this.selectPage(page);
  }

  onOverlayClick(event: MouseEvent): void {
    if (this.modalRef && !this.modalRef.nativeElement.contains(event.target as Node)) {
      this.closeSearch();
    }
  }

  onQueryChange(): void {
    this.activeIndex.set(0);
    if (!this.query) {
      this.filteredModules = [];
      this.filteredPages = [];
      return;
    }
    const q = this.query.toLowerCase();
    this.filteredModules = this.modules.filter(m =>
      m.label.toLowerCase().includes(q) || m.description?.toLowerCase().includes(q)
    );
    this.filteredPages = SEARCHABLE_PAGES.filter(p =>
      p.title.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)
    );
  }

  get hasResults(): boolean {
    return this.filteredModules.length > 0 || this.filteredPages.length > 0;
  }

  selectModule(moduleId: ModuleId): void {
    this.onModuleChange.emit(moduleId);
    this.closeSearch();
  }

  selectPage(tab: Tab): void {
    this.onAddTab.emit(tab);
    this.closeSearch();
  }
}
