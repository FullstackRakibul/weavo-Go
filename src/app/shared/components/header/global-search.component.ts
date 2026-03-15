import {
  Component, ElementRef, EventEmitter, Input, Output,
  HostListener, ViewChild, ChangeDetectionStrategy, signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, Command, X, ArrowRight,
  LayoutGrid, FileText, ChevronRight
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
    <!-- Trigger: Icon or Search Bar -->
    @if (variant === 'bar') {
      <button
        (click)="openSearch()"
        class="w-full h-7 flex items-center gap-8 px-2  rounded-full border border-border bg-background hover:bg-muted/50 transition-colors group cursor-pointer"
        title="Search (⌘K)"
      >
        <lucide-icon [img]="SearchIcon" class="w-3.5 h-3.5 text-muted-foreground" [strokeWidth]="2"></lucide-icon>
        <span class="flex-1 text-left text-xs text-muted-foreground/60">Search...</span>
        <div class="flex items-center gap-0.5 text-[10px] font-mono text-muted-foreground border border-border/50 px-1.5 py-0.5 rounded-full bg-muted/30">
          <lucide-icon [img]="CommandIcon" class="w-2.5 h-2.5"></lucide-icon>
          <span>K</span>
        </div>
      </button>
    } @else {
      <button
        (click)="openSearch()"
        class="relative w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-between rounded-full border transition-all duration-200 group cursor-pointer bg-white dark:bg-background border-gray-200 dark:border-border text-black dark:text-muted-foreground dark:hover:text-foreground hover:scale-110 shadow-sm"
        title="Search (⌘K)"
      >
        <lucide-icon [img]="SearchIcon" class="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-all duration-200 group-hover:stroke-[2.5]" [strokeWidth]="2"></lucide-icon>
      </button>
    }

    <!-- Modal Overlay -->
    @if (isOpen()) {
      <div class="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-start justify-center pt-[15vh] px-4 animate-in fade-in duration-200">
        <div
          #modalRef
          class="w-full max-w-xl bg-popover border border-border rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 slide-in-from-top-4"
        >
          <!-- Search Input Header -->
          <div class="flex items-center gap-3 px-4 py-3 border-b border-border/50">
            <lucide-icon [img]="SearchIcon" class="w-5 h-5 text-muted-foreground"></lucide-icon>
            <input
              #inputRef
              type="text"
              [(ngModel)]="query"
              (ngModelChange)="onQueryChange()"
              placeholder="Search modules, pages, or tasks..."
              class="flex-1 bg-transparent border-none outline-none text-base text-foreground placeholder:text-muted-foreground/60"
            />
            <button
              (click)="closeSearch()"
              class="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <span class="text-[10px] font-mono border border-border/50 px-1.5 py-0.5 rounded bg-muted/50">ESC</span>
            </button>
          </div>

          <!-- Results Area -->
          <div class="max-h-[60vh] overflow-y-auto p-2">
            @if (!query) {
              <div class="px-4 py-8 text-center text-muted-foreground">
                <lucide-icon [img]="CommandIcon" class="w-10 h-10 mx-auto mb-3 opacity-20"></lucide-icon>
                <p class="text-sm">Type to search across modules and pages</p>
              </div>
            }

            @if (query && !hasResults) {
              <div class="px-4 py-8 text-center text-muted-foreground">
                <lucide-icon [img]="SearchIcon" class="w-10 h-10 mx-auto mb-3 opacity-20"></lucide-icon>
                <p class="text-sm">No results found for "{{ query }}"</p>
              </div>
            }

            <!-- Modules Section -->
            @if (filteredModules.length > 0) {
              <div class="mb-2">
                <h3 class="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Modules</h3>
                <div class="grid grid-cols-1 gap-1">
                  @for (module of filteredModules; track module.id) {
                    <button
                      (click)="selectModule(module.id)"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/80 transition-colors text-left group w-full cursor-pointer"
                    >
                      <div class="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <lucide-icon [img]="module.icon || LayoutGridIcon" class="w-4 h-4"></lucide-icon>
                      </div>
                      <div class="flex-1 min-w-0">
                        <div class="font-medium text-sm text-foreground">{{ module.label }}</div>
                        <div class="text-xs text-muted-foreground truncate">{{ module.description }}</div>
                      </div>
                      <lucide-icon [img]="ArrowRightIcon" class="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"></lucide-icon>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Pages Section -->
            @if (filteredPages.length > 0) {
              <div>
                <h3 class="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pages & Views</h3>
                <div class="grid grid-cols-1 gap-1">
                  @for (page of filteredPages; track page.id) {
                    <button
                      (click)="selectPage(page)"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/80 transition-colors text-left group w-full cursor-pointer"
                    >
                      <div class="w-8 h-8 rounded-md bg-muted flex items-center justify-center text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        <lucide-icon [img]="FileTextIcon" class="w-4 h-4"></lucide-icon>
                      </div>
                      <div class="flex-1 min-w-0">
                        <div class="font-medium text-sm text-foreground">{{ page.title }}</div>
                        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
                          @for (crumb of page.breadcrumbs; track crumb; let i = $index) {
                            <span class="flex items-center">
                              @if (i > 0) {
                                <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3 mx-0.5 opacity-50"></lucide-icon>
                              }
                              {{ crumb }}
                            </span>
                          }
                        </div>
                      </div>
                      <span class="text-[10px] font-mono text-muted-foreground border border-border/50 px-1.5 py-0.5 rounded bg-muted/30">
                        Page
                      </span>
                    </button>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Footer -->
          <div class="px-4 py-2 bg-muted/30 border-t border-border/50 text-[10px] text-muted-foreground flex items-center justify-between">
            <div class="flex gap-3">
              <span><span class="font-semibold">↑↓</span> to navigate</span>
              <span><span class="font-semibold">↵</span> to select</span>
            </div>
            <div>WeavoGo Global Search</div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }
  `]
})
export class GlobalSearchComponent {
  @Input() modules: Module[] = [];
  @Input() variant: 'icon' | 'bar' = 'bar';  // new input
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

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent) {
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

  @HostListener('document:mousedown', ['$event'])
  handleClickOutside(event: MouseEvent) {
    if (this.isOpen() && this.modalRef && !this.modalRef.nativeElement.contains(event.target as Node)) {
      this.closeSearch();
    }
  }

  openSearch() {
    this.isOpen.set(true);
    setTimeout(() => this.inputRef?.nativeElement?.focus(), 50);
  }

  closeSearch() {
    this.isOpen.set(false);
    this.query = '';
    this.filteredModules = [];
    this.filteredPages = [];
  }

  onQueryChange() {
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

  selectModule(moduleId: ModuleId) {
    this.onModuleChange.emit(moduleId);
    this.closeSearch();
  }

  selectPage(tab: Tab) {
    this.onAddTab.emit(tab);
    this.closeSearch();
  }
}