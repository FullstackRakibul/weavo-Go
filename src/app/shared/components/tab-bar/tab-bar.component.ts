import { AfterViewChecked, ChangeDetectionStrategy, Component, ElementRef, inject, signal, computed, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideAngularModule, Home, X, ChevronLeft, ChevronRight, ChevronsDown, Search } from "lucide-angular";
import { TabService } from "../../../core/services/tab.service";
import { Tab } from "../../../core/models/module.model";


@Component({
  selector: 'app-tab-bar',
  standalone: true,
  imports: [LucideAngularModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-end h-9 select-none relative overflow-visible">

      <!-- Scroll Left Button -->
      @if (canScrollLeft()) {
        <button
          (click)="scrollLeft()"
          class="shrink-0 h-full flex items-center justify-center px-1 text-muted-foreground hover:text-foreground transition-colors z-20 cursor-pointer">
          <lucide-icon [img]="ChevronLeftIcon" class="w-3.5 h-3.5"></lucide-icon>
        </button>
      }

      <!-- Tab Container -->
      <div
        #tabContainer
        (scroll)="onScroll()"
        (wheel)="onWheel($event)"
        class="flex-1 flex items-end overflow-x-auto scrollbar-none min-w-0 h-7">

        @for (tab of filteredTabs(); track tab.id; let i = $index) {
          <button
            (click)="tabService.setActiveTab(tab.id)"
            [class]="getTabClass(tab)"
            [title]="tab.title">

            <!-- Separator -->
            @if (!isActiveTab(tab) && i !== 0 && i !== activeIndex() + 1) {
              <div class="absolute left-0 top-1/4 bottom-1/4 w-px bg-border/60"></div>
            }

            <!-- Tab Icon -->
            @if (tab.icon) {
              <lucide-icon [img]="tab.icon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
            } @else if (tab.id === 'tab-home') {
              <lucide-icon [img]="HomeIcon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
            }

            <!-- Tab Title -->
            <span class="truncate text-[11px] leading-none max-w-[120px]">{{ tab.title }}</span>

            <!-- Close Button (not for Home) -->
            @if (tab.id !== 'tab-home') {
              <button
                (click)="$event.stopPropagation(); tabService.closeTab(tab.id)"
                class="ml-1 w-4 h-4 flex items-center justify-center rounded-sm opacity-0 group-hover:opacity-100 hover:bg-red-500/20 transition-all cursor-pointer shrink-0">
                <lucide-icon [img]="XIcon" class="w-3 h-3"></lucide-icon>
              </button>
            }

            <!-- Active Tab: SVG Wing Cutouts -->
            @if (isActiveTab(tab)) {
              <!-- Left wing -->
              <svg width="8" height="10" viewBox="0 0 8 8" class="absolute bottom-0 -left-[8px]" preserveAspectRatio="none">
                <path d="M 8 0 A 8 8 0 0 1 0 8 L 8 8 Z" fill="#fff" />
              </svg>
              <!-- Right wing -->
              <svg width="8" height="10" viewBox="0 0 8 8" class="absolute bottom-0 -right-[8px]" preserveAspectRatio="none">
                <path d="M 0 0 A 8 8 0 0 0 8 8 L 0 8 Z" fill="#fff" />
              </svg>
            }
          </button>
        }
      </div>

      <!-- Scroll Right Button -->
      @if (canScrollRight()) {
        <button
          (click)="scrollRight()"
          class="shrink-0 px-1 h-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors z-20 cursor-pointer">
          <lucide-icon [img]="ChevronRightIcon" class="w-3.5 h-3.5"></lucide-icon>
        </button>
      }

      <!-- More Dropdown -->
      @if (hasOverflow()) {
        <div class="relative shrink-0">
          <button
            (click)="showDropdown.set(!showDropdown())"
            class="w-7 h-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-t-md transition-colors cursor-pointer">
            <lucide-icon [img]="ChevronsDownIcon" class="w-3.5 h-3.5"></lucide-icon>
          </button>

          @if (showDropdown()) {
            <div class="fixed inset-0 z-50" (click)="showDropdown.set(false)"></div>
            <div class="absolute right-0 top-full mt-1 w-56 bg-popover border border-border rounded-lg shadow-xl z-50 py-1 max-h-64 overflow-y-auto">
              <div class="px-3 py-2 border-b border-border bg-muted/20 flex items-center gap-2">
                <lucide-icon [img]="SearchIcon" class="w-3.5 h-3.5 text-muted-foreground"></lucide-icon>
                <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="Search tabs..." class="flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground/50 text-foreground" />
                @if (filteredTabs().length > 1) {
                  <button (click)="closeAllTabs()" class="p-1 rounded-sm hover:bg-destructive/10 text-destructive">
                    <lucide-icon [img]="XIcon" class="w-3.5 h-3.5"></lucide-icon>
                  </button>
                }
              </div>
              @for (tab of filteredTabs(); track tab.id) {
                <button
                  (click)="tabService.setActiveTab(tab.id); showDropdown.set(false)"
                  class="w-full flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer"
                  [class]="tabService.activeTabId() === tab.id ? 'bg-accent text-foreground font-medium' : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'">
                  @if (tab.icon) {
                    <lucide-icon [img]="tab.icon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
                  } @else if (tab.id === 'tab-home') {
                    <lucide-icon [img]="HomeIcon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
                  }
                  <span class="truncate">{{ tab.title }}</span>
                </button>
              }
              @if (tabService.tabs().length > 1) {
                <div class="border-t border-border mt-1 pt-1">
                  <button (click)="tabService.closeAllTabs(); showDropdown.set(false)" class="w-full flex items-center gap-2 px-3 py-2 text-xs text-destructive hover:bg-destructive/10 transition-colors cursor-pointer">
                    <lucide-icon [img]="XIcon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
                    Close All Tabs
                  </button>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `:host { display: inline-flex; max-width: 100%; min-width: 0; height: 100%; }`,
    `.scrollbar-none::-webkit-scrollbar { display: none; }`,
    `.scrollbar-none { -ms-overflow-style: none; scrollbar-width: none; }`,
    `.tab-btn { overflow: visible; }`,
  ]
})
export class TabBarComponent implements AfterViewChecked {
  readonly tabService = inject(TabService);

  @ViewChild('tabContainer') tabContainerRef!: ElementRef<HTMLDivElement>;

  // Overflow signals
  readonly canScrollLeft = signal(false);
  readonly canScrollRight = signal(false);
  readonly hasOverflow = signal(false);
  readonly showDropdown = signal(false);

  // Search signals
  readonly searchQuery = signal('');
  readonly filteredTabs = computed(() => {
    const q = this.searchQuery().toLowerCase();
    if (!q) return this.tabService.tabs();
    return this.tabService.tabs().filter(t => t.title.toLowerCase().includes(q));
  });

  // Computed active index for separator logic
  readonly activeIndex = computed(() => {
    return this.filteredTabs().findIndex(t => t.id === this.tabService.activeTabId());
  });

  // Icons
  readonly HomeIcon = Home;
  readonly XIcon = X;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly ChevronsDownIcon = ChevronsDown;
  readonly SearchIcon = Search;

  ngAfterViewChecked() {
    this.checkOverflow();
  }

  onScroll() {
    this.checkOverflow();
  }

  onWheel(event: WheelEvent) {
    if (this.tabContainerRef?.nativeElement) {
      this.tabContainerRef.nativeElement.scrollLeft += event.deltaY;
    }
  }

  scrollLeft() {
    this.tabContainerRef?.nativeElement.scrollBy({ left: -200, behavior: 'smooth' });
  }

  scrollRight() {
    this.tabContainerRef?.nativeElement.scrollBy({ left: 200, behavior: 'smooth' });
  }

  isActiveTab(tab: Tab): boolean {
    return this.tabService.activeTabId() === tab.id;
  }

  getTabClass(tab: Tab): string {
    const isActive = this.isActiveTab(tab);
    const base = 'tab-btn relative group flex items-center gap-1.5 px-3 transition-all cursor-pointer whitespace-nowrap shrink-0';
    if (isActive) {
      // Active: background matches page, rounded top, elevated z-index
      return `${base} h-[calc(100%-1px)] bg-background text-foreground font-medium rounded-t-lg z-10`;
    }
    // Inactive: transparent, subtle hover highlight
    return `${base} h-[calc(100%-5px)] mb-[1px] bg-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/5 hover:rounded-t-md`;
  }

  closeAllTabs() {
    this.tabService.closeAllTabs();
    this.showDropdown.set(false);
    this.searchQuery.set('');
  }

  private checkOverflow() {
    const el = this.tabContainerRef?.nativeElement;
    if (!el) return;
    this.canScrollLeft.set(el.scrollLeft > 0);
    this.canScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    this.hasOverflow.set(el.scrollWidth > el.clientWidth);
  }
}
