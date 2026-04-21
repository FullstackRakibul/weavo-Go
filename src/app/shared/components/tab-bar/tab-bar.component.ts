import {
  AfterViewChecked, ChangeDetectionStrategy, Component, ElementRef,
  signal, computed, ViewChild, input, output, inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule, LucideIconData,
  Home, X, ChevronLeft, ChevronRight, ChevronsDown, Search, FileText
} from 'lucide-angular';
import { Tab } from '../../../core/models/module.model';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-tab-bar',
  standalone: true,
  imports: [LucideAngularModule, FormsModule, CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-end h-8 select-none relative overflow-visible w-full"
         [class]="transparent() ? 'bg-transparent' : 'bg-muted'">

      <!-- Left scroll button -->
      @if (canScrollLeft()) {
        <button
          (click)="scrollLeft()"
          class="shrink-0 h-full flex items-center justify-center px-1 text-muted-foreground hover:text-foreground transition-colors z-20 cursor-pointer">
          <lucide-icon [img]="ChevronLeftIcon" [size]="14"></lucide-icon>
        </button>
      }

      <!-- Scrollable tab strip -->
      <div
        #tabContainer
        (scroll)="onScroll()"
        (wheel)="onWheel($event)"
        class="flex-1 flex bg-muted items-end overflow-x-auto scrollbar-none min-w-0 h-full">

        @for (tab of tabs(); track tab.id; let i = $index) {
          <button
            [id]="idPrefix() + 'tab-node-' + tab.id"
            (click)="tabChange.emit(tab.id)"
            [class]="getTabClass(tab)"
            [title]="tab.title">
            
            <!-- Separator between inactive tabs -->
            @if (tab.id !== activeTabId() && i !== 0 && i !== activeIndex() + 1) {
              <div class="absolute left-0 top-1/4 bottom-1/4 w-px bg-foreground/15"></div>
            }

            <div class="flex items-center gap-1.5 px-3 h-full">
              <lucide-icon [img]="getTabIcon(tab)" [size]="14" class="shrink-0"></lucide-icon>
              <span class="truncate text-[11px] leading-none max-w-30">{{ tab.title }}</span>

              @if (tab.id !== 'tab-home' && tab.title !== 'Home') {
                <button
                  (click)="$event.stopPropagation(); tabClose.emit(tab.id)"
                  class="ml-1 w-4 h-4 flex items-center justify-center rounded-sm opacity-0 group-hover:opacity-100 hover:bg-destructive/20 hover:text-destructive transition-all cursor-pointer shrink-0">
                  <lucide-icon [img]="XIcon" [size]="12"></lucide-icon>
                </button>
              }
            </div>

            <!-- SVG Wings (active tab only) -->
            @if (tab.id === activeTabId()) {
              <svg width="8" height="8" viewBox="0 0 8 8"
                   class="absolute bottom-0 -left-2 z-10 text-background"
                   preserveAspectRatio="none">
                <path d="M 8 0 A 8 8 0 0 1 0 8 L 8 8 Z" fill="currentColor" />
              </svg>
              <svg width="8" height="8" viewBox="0 0 8 8"
                   class="absolute bottom-0 -right-2 z-10 text-background"
                   preserveAspectRatio="none">
                <path d="M 0 0 A 8 8 0 0 0 8 8 L 0 8 Z" fill="currentColor" />
              </svg>
            }
          </button>
        }
      </div>

      <!-- Right scroll button -->
      @if (canScrollRight()) {
        <button
          (click)="scrollRight()"
          class="shrink-0 px-1 h-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors z-20 cursor-pointer">
          <lucide-icon [img]="ChevronRightIcon" [size]="14"></lucide-icon>
        </button>
      }

      <!-- Overflow dropdown -->
      @if (hasOverflow()) {
        <div class="relative shrink-0 flex items-center px-1 h-full">
          <button
            (click)="showDropdown.set(!showDropdown())"
            class="w-7 h-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-md transition-colors cursor-pointer">
            <lucide-icon [img]="ChevronsDownIcon" [size]="14"></lucide-icon>
          </button>

          @if (showDropdown()) {
            <div class="fixed inset-0 z-40" (click)="showDropdown.set(false)"></div>
            <div class="absolute right-0 top-full mt-1 w-64 bg-popover border border-border rounded-lg shadow-xl z-50 py-1 overflow-hidden">
              <div class="px-3 py-2 border-b border-border bg-muted/20 flex items-center gap-2">
                <lucide-icon [img]="SearchIcon" [size]="14" class="text-muted-foreground"></lucide-icon>
                <input
                  [ngModel]="searchQuery()"
                  (ngModelChange)="searchQuery.set($event)"
                  placeholder="Search tabs..."
                  class="flex-1 bg-transparent text-xs outline-none text-foreground" />
                @if (tabs().length > 1) {
                  <button
                    (click)="handleCloseAllTabs()"
                    class="p-1 rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    title="Close All">
                    <lucide-icon [img]="XIcon" [size]="12"></lucide-icon>
                  </button>
                }
              </div>
              <div class="max-h-64 overflow-y-auto">
                @for (tab of dropdownTabs(); track tab.id) {
                  <button
                    (click)="tabChange.emit(tab.id); showDropdown.set(false); searchQuery.set('')"
                    [class]="'w-full flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer ' +
                      (tab.id === activeTabId() ? 'bg-accent text-foreground font-medium' : 'hover:bg-accent text-muted-foreground')">
                    <lucide-icon [img]="getTabIcon(tab)" [size]="14" class="shrink-0"></lucide-icon>
                    <span class="truncate flex-1 text-left">{{ tab.title }}</span>
                  </button>
                }
                @if (dropdownTabs().length === 0) {
                  <div class="px-3 py-4 text-center text-xs text-muted-foreground">No tabs found</div>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .scrollbar-none::-webkit-scrollbar { display: none; }
    .scrollbar-none { -ms-overflow-style: none; scrollbar-width: none; }
    .tab-btn { overflow: visible; outline: none; }
  `]
})
export class TabBarComponent implements AfterViewChecked {
  @ViewChild('tabContainer') tabContainerRef!: ElementRef<HTMLDivElement>;

  // Inputs
  tabs = input.required<Tab[]>();
  activeTabId = input.required<string>();
  effectiveTheme = input.required<'light' | 'dark'>();
  isFooter = input(false);
  transparent = input(false);
  showHomeFixed = input(false);
  idPrefix = input('');

  // Outputs
  tabChange = output<string>();
  tabClose = output<string>();
  closeAllTabs = output<void>();

  // State
  readonly canScrollLeft = signal(false);
  readonly canScrollRight = signal(false);
  readonly hasOverflow = signal(false);
  readonly showDropdown = signal(false);
  readonly searchQuery = signal('');

  // Computed
  readonly activeIndex = computed(() =>
    this.tabs().findIndex(t => t.id === this.activeTabId())
  );

  readonly dropdownTabs = computed(() => {
    const q = this.searchQuery().toLowerCase();
    if (!q) return this.tabs();
    return this.tabs().filter(t => t.title.toLowerCase().includes(q));
  });

  // Icons
  readonly HomeIcon: LucideIconData = Home;
  readonly XIcon: LucideIconData = X;
  readonly ChevronLeftIcon: LucideIconData = ChevronLeft;
  readonly ChevronRightIcon: LucideIconData = ChevronRight;
  readonly ChevronsDownIcon: LucideIconData = ChevronsDown;
  readonly SearchIcon: LucideIconData = Search;
  readonly FileTextIcon: LucideIconData = FileText;

  ngAfterViewChecked(): void {
    this.checkOverflow();
  }

  onScroll(): void {
    this.checkOverflow();
  }

  onWheel(event: WheelEvent): void {
    if (this.tabContainerRef?.nativeElement) {
      this.tabContainerRef.nativeElement.scrollLeft += event.deltaY;
    }
  }

  scrollLeft(): void {
    this.tabContainerRef?.nativeElement.scrollBy({ left: -240, behavior: 'smooth' });
  }

  scrollRight(): void {
    this.tabContainerRef?.nativeElement.scrollBy({ left: 240, behavior: 'smooth' });
  }

  private readonly registry = inject(ModuleRegistryService);
  private readonly themeService = inject(ThemeService);

  getTabIcon(tab: Tab): LucideIconData {
    if (tab.title === 'Home' || tab.id === 'tab-home') return this.HomeIcon;
    if (tab.icon) return tab.icon;
    if (tab.moduleId) {
      const mod = this.registry.getModuleById(tab.moduleId);
      if (mod?.icon) return mod.icon;
    }
    return tab.breadcrumbIcons?.[0] || this.FileTextIcon;
  }

  getTabClass(tab: Tab): string {
    const isActive = tab.id === this.activeTabId();
    const base = 'tab-btn relative group flex items-center transition-all cursor-pointer whitespace-nowrap shrink-0';

    if (isActive) {
      return `${base} h-full bg-background text-foreground font-semibold rounded-t-lg z-30`;
    }
    return `${base} h-[calc(100%-8px)] mb-0 bg-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/10 hover:rounded-t-lg z-10`;
  }

  handleCloseAllTabs(): void {
    this.closeAllTabs.emit();
    this.showDropdown.set(false);
    this.searchQuery.set('');
  }

  private checkOverflow(): void {
    const el = this.tabContainerRef?.nativeElement;
    if (!el) return;
    this.canScrollLeft.set(el.scrollLeft > 2);
    this.canScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    this.hasOverflow.set(el.scrollWidth > el.clientWidth);
  }
}