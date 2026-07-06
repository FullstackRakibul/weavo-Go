import {
  Component, ElementRef, EventEmitter, Input, Output,
  HostListener, ViewChild, ChangeDetectionStrategy, signal, computed
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, Command, X, ArrowRight,
  LayoutGrid, FileText, ChevronRight, Sparkles
} from 'lucide-angular';
import { Module, Tab } from './types';
import { ModuleId } from '../sidebar/sidebar.types';

const SEARCHABLE_PAGES: Tab[] = [
  { id: 'tab-dashboard', title: 'Dashboard', description: 'Attendance & Leave Overview', breadcrumbs: ['HCM', 'Dashboard'], moduleId: 'hcm' },
  { id: 'tab-employee-db', title: 'Employee Database', description: 'Manage Employee Records', breadcrumbs: ['HCM', 'Employees'], moduleId: 'hcm' },
  { id: 'tab-approvals', title: 'Approvals', description: 'Pending Request Approvals', breadcrumbs: ['HCM', 'Approvals'], moduleId: 'hcm' },
  { id: 'tab-task-manager', title: 'Task Manager', description: 'Track & Manage Tasks', breadcrumbs: ['Project', 'Tasks'], moduleId: 'production' },
  { id: 'tab-performance', title: 'Performance', description: 'Employee Performance Metrics', breadcrumbs: ['HCM', 'Performance'], moduleId: 'hcm' },
  { id: 'tab-roles', title: 'Roles & Permissions', description: 'Manage User Roles', breadcrumbs: ['Admin', 'Roles'], moduleId: 'administration' },
  { id: 'tab-users', title: 'Users', description: 'System User Management', breadcrumbs: ['Admin', 'Users'], moduleId: 'administration' },
  { id: 'tab-audit-logs', title: 'Audit Logs', description: 'System Activity Logs', breadcrumbs: ['Admin', 'Security', 'Logs'], moduleId: 'administration' },
  { id: 'tab-active-sessions', title: 'Active Sessions', description: 'Manage Active User Sessions', breadcrumbs: ['Admin', 'Security', 'Sessions'], moduleId: 'administration' },
];

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Compact Trigger Button -->
    <button
      (click)="openSearch()"
      class="search-trigger"
      [class.search-trigger--bar]="variant === 'bar'"
      [class.search-trigger--icon]="variant === 'icon'"
      title="Search (Ctrl + K)"
      aria-label="Open search"
    >
      <lucide-icon [img]="SearchIcon" [size]="14" class="search-trigger__icon "></lucide-icon>
      @if (variant === 'bar') {
        <span class="search-trigger__label">Search...</span>
        <kbd class="search-trigger__kbd">
          <span class="search-trigger__kbd-win">Ctrl</span>
          <span>+ K</span>
        </kbd>
      }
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
                    <button
                      (click)="selectModule(module.id)"
                      class="search-module-card"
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
                    <button
                      (click)="selectPage(page)"
                      class="search-page-item"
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
       TRIGGER BUTTON
       ═══════════════════════════════════════════ */
    .search-trigger {
      display: flex;
      align-items: center;
      cursor: pointer;
      border: 1px solid hsl(var(--border));
      background: hsl(var(--background));
      color: hsl(var(--muted-foreground));
      border-radius: 9999px;
      will-change: transform, background-color, border-color, box-shadow;
      transition:
        background-color 0.2s ease-out,
        border-color 0.2s ease-out,
        color 0.2s ease-out,
        box-shadow 0.2s ease-out,
        transform 0.15s cubic-bezier(0.32, 0.72, 0, 1);
    }
    .search-trigger:hover {
      background: hsl(var(--muted) / 0.55);
      border-color: hsl(var(--foreground) / 0.18);
      color: hsl(var(--foreground));
      box-shadow: 0 1px 2px rgba(0,0,0,0.04), 0 0 0 3px hsl(var(--primary) / 0.06);
    }
    .search-trigger:focus-visible {
      outline: none;
      border-color: hsl(var(--primary) / 0.45);
      box-shadow: 0 0 0 3px hsl(var(--primary) / 0.18);
    }
    .search-trigger:active {
      transform: scale(0.985);
    }

    /* Bar variant (desktop) — fills its centered container */
    .search-trigger--bar {
      gap: 0.5rem;
      height: 1.75rem;
      padding: 0 0.625rem 0 0.75rem;
      width: 100%;
      min-width: 0;
      max-width: none;
    }
    .search-trigger--bar .search-trigger__icon {
      width: 0.85rem;
      height: 0.85rem;
      flex-shrink: 0;
      transition: transform 0.2s ease-out;
    }
    .search-trigger--bar:hover .search-trigger__icon {
      transform: scale(1.08);
    }
    .search-trigger--bar .search-trigger__label {
      flex: 1;
      text-align: left;
      font-size: 0.72rem;
      opacity: 0.6;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      letter-spacing: 0.005em;
    }

    /* Icon variant (mobile) — sits inline with the actions row */
    .search-trigger--icon {
      width: 1.75rem;
      height: 1.75rem;
      justify-content: center;
    }
    .search-trigger--icon .search-trigger__icon {
      width: 0.875rem;
      height: 0.875rem;
    }
    .search-trigger--icon:hover {
      transform: scale(1.05);
    }
    .search-trigger--icon:active {
      transform: scale(0.93);
    }

    /* KBD shortcut badge */
    .search-trigger__kbd {
      display: flex;
      align-items: center;
      gap: 2px;
      font-size: 0.6rem;
      font-family: ui-monospace, SFMono-Regular, 'Cascadia Code', monospace;
      color: hsl(var(--muted-foreground));
      border: 1px solid hsl(var(--border) / 0.6);
      padding: 1px 6px;
      border-radius: 0.375rem;
      background: hsl(var(--muted) / 0.35);
      line-height: 1.2;
      transition: background-color 0.2s ease-out, border-color 0.2s ease-out;
    }
    .search-trigger:hover .search-trigger__kbd {
      background: hsl(var(--background));
      border-color: hsl(var(--foreground) / 0.18);
    }
    .search-trigger__kbd-win {
      font-size: 0.65rem;
      font-weight: 600;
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
    .search-module-card:hover {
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
    .search-module-card:hover .search-module-card__icon {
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
    .search-module-card:hover .search-module-card__arrow {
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
    .search-page-item:hover {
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
    .search-page-item:hover .search-page-item__icon {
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
    this.isOpen.set(true);
    setTimeout(() => this.inputRef?.nativeElement?.focus(), 50);
  }

  closeSearch(): void {
    this.isOpen.set(false);
    this.query = '';
    this.filteredModules = [];
    this.filteredPages = [];
  }

  onOverlayClick(event: MouseEvent): void {
    if (this.modalRef && !this.modalRef.nativeElement.contains(event.target as Node)) {
      this.closeSearch();
    }
  }

  onQueryChange(): void {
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
