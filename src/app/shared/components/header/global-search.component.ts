import {
    Component, ElementRef, EventEmitter, Input, Output,
    HostListener, ViewChild, ChangeDetectionStrategy, signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    LucideAngularModule, Search, Command, X, ArrowRight,
    LayoutGrid, FileText, ChevronRight
} from 'lucide-angular';
import { Module, ModuleId, Tab } from './types';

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
    <!-- Trigger Button -->
    <button
      (click)="openSearch()"
      class="relative w-7 h-7 flex items-center justify-center rounded-full border
             bg-white border-gray-200 text-gray-500 hover:text-gray-800 hover:scale-110
             shadow-sm transition-all duration-200 cursor-pointer"
      title="Search (Ctrl+K)"
    >
      <lucide-icon [img]="SearchIcon" class="w-4 h-4" [strokeWidth]="2"></lucide-icon>
    </button>

    <!-- Modal Overlay -->
    @if (isOpen()) {
      <div class="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-start justify-center pt-[15vh] px-4">
        <div
          #modalRef
          class="w-full max-w-xl bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden"
        >
          <!-- Search Input -->
          <div class="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
            <lucide-icon [img]="SearchIcon" class="w-5 h-5 text-gray-400"></lucide-icon>
            <input
              #inputRef
              type="text"
              [(ngModel)]="query"
              (ngModelChange)="onQueryChange()"
              placeholder="Search modules, pages, or tasks..."
              class="flex-1 bg-transparent border-none outline-none text-base text-gray-900 placeholder:text-gray-400"
            />
            <button
              (click)="closeSearch()"
              class="p-1 rounded-md hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
            >
              <span class="text-[10px] font-mono border border-gray-200 px-1.5 py-0.5 rounded bg-gray-50">ESC</span>
            </button>
          </div>

          <!-- Results -->
          <div class="max-h-[60vh] overflow-y-auto p-2">
            @if (!query) {
              <div class="px-4 py-8 text-center text-gray-400">
                <lucide-icon [img]="CommandIcon" class="w-10 h-10 mx-auto mb-3 opacity-20"></lucide-icon>
                <p class="text-sm">Type to search across modules and pages</p>
              </div>
            }

            @if (query && !hasResults) {
              <div class="px-4 py-8 text-center text-gray-400">
                <lucide-icon [img]="SearchIcon" class="w-10 h-10 mx-auto mb-3 opacity-20"></lucide-icon>
                <p class="text-sm">No results found for "{{ query }}"</p>
              </div>
            }

            <!-- Modules -->
            @if (filteredModules.length > 0) {
              <div class="mb-2">
                <h3 class="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Modules</h3>
                <div class="grid grid-cols-1 gap-1">
                  @for (module of filteredModules; track module.id) {
                    <button
                      (click)="selectModule(module.id)"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50
                             transition-colors text-left group w-full cursor-pointer"
                    >
                      <div class="w-8 h-8 rounded-md bg-indigo-50 flex items-center justify-center text-indigo-600
                                  group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <lucide-icon [img]="module.icon || LayoutGridIcon" class="w-4 h-4"></lucide-icon>
                      </div>
                      <div class="flex-1 min-w-0">
                        <div class="font-medium text-sm text-gray-800">{{ module.label }}</div>
                        <div class="text-xs text-gray-400 truncate">{{ module.description }}</div>
                      </div>
                      <lucide-icon [img]="ArrowRightIcon" class="w-4 h-4 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity"></lucide-icon>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Pages -->
            @if (filteredPages.length > 0) {
              <div>
                <h3 class="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Pages & Views</h3>
                <div class="grid grid-cols-1 gap-1">
                  @for (page of filteredPages; track page.id) {
                    <button
                      (click)="selectPage(page)"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50
                             transition-colors text-left group w-full cursor-pointer"
                    >
                      <div class="w-8 h-8 rounded-md bg-gray-100 flex items-center justify-center text-gray-400
                                  group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        <lucide-icon [img]="FileTextIcon" class="w-4 h-4"></lucide-icon>
                      </div>
                      <div class="flex-1 min-w-0">
                        <div class="font-medium text-sm text-gray-800">{{ page.title }}</div>
                        <div class="flex items-center gap-1.5 text-xs text-gray-400">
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
                      <span class="text-[10px] font-mono text-gray-400 border border-gray-200 px-1.5 py-0.5 rounded bg-gray-50">
                        Page
                      </span>
                    </button>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Footer -->
          <div class="px-4 py-2 bg-gray-50 border-t border-gray-100 text-[10px] text-gray-400 flex items-center justify-between">
            <div class="flex gap-3">
              <span><span class="font-semibold">↑↓</span> navigate</span>
              <span><span class="font-semibold">↵</span> select</span>
            </div>
            <div>WeavoGo Global Search</div>
          </div>
        </div>
      </div>
    }
  `,
    styles: [`:host { display: contents; }`]
})
export class GlobalSearchComponent {
    @Input() modules: Module[] = [];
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
