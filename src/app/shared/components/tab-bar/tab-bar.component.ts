import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  computed,
  effect,
  ElementRef,
  ViewChild,
  AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ChevronDown, Search, Trash2, X, Circle, Home, FileText,
  LucideAngularModule, LucideIconData
} from 'lucide-angular';
import { Tab } from '../../../core/models/module.model';
import { TabItemComponent } from './tab-item.component';
import { MODULES } from '../sidebar/sidebar.constants';

@Component({
  selector: 'app-tab-bar',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, TabItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="h-full w-full flex items-stretch relative"
      [style.backgroundColor]="transparent() ? 'transparent' : 'var(--muted)'"
    >
      <!-- Dropdown Chevron -->
      <div class="relative shrink-0 h-full flex items-center z-20 px-1">
        <button
          (click)="toggleSearchDropdown()"
          [class]="'flex items-center justify-center transition-colors w-[24px] h-[24px] rounded ' + (showSearchDropdown() ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5')"
          title="Search Tabs"
        >
          <lucide-icon [img]="iconChevronDown" [size]="12"></lucide-icon>
        </button>

        <!-- Search Dropdown -->
        @if (showSearchDropdown()) {
          <div class="absolute left-0 top-full mt-1 w-72 rounded-md shadow-lg border z-50 bg-popover border-border overflow-hidden">
            <div class="px-3 py-2 border-b border-border bg-muted/20">
              <div class="flex items-center gap-2">
                <lucide-icon [img]="iconSearch" [size]="12" class="text-muted-foreground shrink-0"></lucide-icon>
                <input
                  #searchInput
                  type="text"
                  [value]="searchQuery()"
                  (input)="searchQuery.set($any($event.target).value)"
                  placeholder="Search tabs..."
                  class="flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground/50 text-foreground"
                />
                <div class="flex items-center gap-1">
                  <span class="text-[10px] text-muted-foreground">{{ filteredTabs().length }} tab{{ filteredTabs().length !== 1 ? 's' : '' }}</span>
                  @if (tabs().length > 1) {
                    <button
                      (click)="handleCloseAllTabs()"
                      class="p-1 rounded-sm transition-colors text-muted-foreground hover:bg-muted hover:text-foreground"
                      title="Close All Tabs"
                    >
                      <lucide-icon [img]="iconTrash2" [size]="12"></lucide-icon>
                    </button>
                  }
                </div>
              </div>
            </div>
            <div class="max-h-64 overflow-y-auto ">
              @if (filteredTabs().length === 0) {
                <div class="px-3 py-4 text-center text-xs text-muted-foreground">
                  No tabs found
                </div>
              } @else {
                @for (tab of filteredTabs(); track tab.id) {
                  <div
                    [class]="'flex items-center justify-between px-3 py-2 cursor-pointer transition-colors ' + (tab.id === activeTabId() ? 'bg-muted text-foreground' : 'hover:bg-muted text-muted-foreground')"
                    (click)="handleTabChangeFromDropdown(tab.id)"
                  >
                    <div class="flex items-center gap-2 flex-1 min-w-0">
                      <lucide-icon [img]="getTabIcon(tab)" [size]="14" class="shrink-0"></lucide-icon>
                      <span class="text-xs truncate">{{ tab.title }}</span>
                      @if (tab.id === activeTabId()) {
                        <lucide-icon [img]="iconCircle" [size]="6" class="fill-current text-foreground ml-2"></lucide-icon>
                      }
                    </div>
                    @if (tabs().length > 1 && tab.title !== 'Home' && tab.id !== 'tab-home') {
                      <button
                        (click)="handleTabCloseFromDropdown($event, tab.id)"
                        class="ml-2 p-1 rounded-sm transition-colors hover:bg-muted text-muted-foreground hover:text-foreground"
                      >
                        <lucide-icon [img]="iconX" [size]="12"></lucide-icon>
                      </button>
                    }
                  </div>
                }
              }
            </div>
          </div>
        }
      </div>

      <!-- Fixed Home Tab -->
      @if (showHomeFixed() && homeTab()) {
        <div class="shrink-0 h-full flex items-stretch">
          <app-tab-item
            [tab]="homeTab()!"
            [isActive]="homeTab()!.id === activeTabId()"
            [isFixedHome]="true"
            [globalIndex]="0"
            [activeIndex]="activeIndex()"
            [idPrefix]="idPrefix()"
            (tabClick)="tabChange.emit($event)"
            (tabClose)="tabClose.emit($event)"
          />
        </div>
      }

      <!-- Scrollable tab strip -->
      <div
        #tabsContainer
        (wheel)="handleWheel($event)"
        class="flex items-stretch overflow-x-auto flex-1 h-full min-w-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']"
      >
        @if (showHomeFixed()) {
          @for (tab of scrollableTabs(); track tab.id; let i = $index) {
            <app-tab-item
              [tab]="tab"
              [isActive]="tab.id === activeTabId()"
              [isFixedHome]="false"
              [globalIndex]="allTabsOrdered().findIndex(t => t.id === tab.id)"
              [activeIndex]="activeIndex()"
              [idPrefix]="idPrefix()"
              (tabClick)="tabChange.emit($event)"
              (tabClose)="tabClose.emit($event)"
            />
          }
        } @else {
          @for (tab of tabs(); track tab.id; let i = $index) {
            <app-tab-item
              [tab]="tab"
              [isActive]="tab.id === activeTabId()"
              [isFixedHome]="false"
              [globalIndex]="i"
              [activeIndex]="activeIndex()"
              [idPrefix]="idPrefix()"
              (tabClick)="tabChange.emit($event)"
              (tabClose)="tabClose.emit($event)"
            />
          }
        }
      </div>
    </div>
  `,
  styles: [
    `:host { display: block; height: 100%; }`,
  ]
})
export class TabBarComponent implements AfterViewInit {
  @ViewChild('tabsContainer') tabsContainerRef?: ElementRef<HTMLDivElement>;
  @ViewChild('searchInput') searchInputRef?: ElementRef<HTMLInputElement>;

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
  showSearchDropdown = signal(false);
  searchQuery = signal('');
  isOverflowing = signal(false);

  // Icons
  readonly iconChevronDown: LucideIconData = ChevronDown;
  readonly iconSearch: LucideIconData = Search;
  readonly iconTrash2: LucideIconData = Trash2;
  readonly iconX: LucideIconData = X;
  readonly iconCircle: LucideIconData = Circle;
  readonly iconHome: LucideIconData = Home;
  readonly iconFileText: LucideIconData = FileText;

  // Computed
  scrollableTabs = computed(() => {
    if (!this.showHomeFixed()) return this.tabs();
    return this.tabs().filter(t => t.title !== 'Home');
  });

  homeTab = computed(() => {
    return this.tabs().find(t => t.title === 'Home');
  });

  allTabsOrdered = computed(() => {
    if (!this.showHomeFixed()) return this.tabs();
    const home = this.homeTab();
    const scrollable = this.scrollableTabs();
    return home ? [home, ...scrollable] : scrollable;
  });

  activeIndex = computed(() => {
    return this.allTabsOrdered().findIndex(t => t.id === this.activeTabId());
  });

  filteredTabs = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return this.tabs();
    return this.tabs().filter(tab =>
      tab.title.toLowerCase().includes(query)
    );
  });

  constructor() {
    // Scroll active tab into view when it changes
    effect(() => {
      const activeId = this.activeTabId();
      const idPrefix = this.idPrefix();
      if (activeId && this.tabsContainerRef) {
        setTimeout(() => {
          const activeTabElement = document.getElementById(`${idPrefix}tab-node-${activeId}`);
          if (activeTabElement) {
            activeTabElement.scrollIntoView({
              behavior: 'smooth',
              block: 'nearest',
              inline: 'nearest'
            });
          }
        }, 0);
      }
    });

    // Focus search input when dropdown opens
    effect(() => {
      if (this.showSearchDropdown() && this.searchInputRef) {
        setTimeout(() => this.searchInputRef?.nativeElement.focus(), 50);
      }
    });
  }

  ngAfterViewInit(): void {
    this.checkOverflow();

    if (this.tabsContainerRef) {
      const resizeObserver = new ResizeObserver(() => this.checkOverflow());
      resizeObserver.observe(this.tabsContainerRef.nativeElement);
    }
  }

  private checkOverflow(): void {
    if (this.tabsContainerRef) {
      const container = this.tabsContainerRef.nativeElement;
      this.isOverflowing.set(container.scrollWidth > container.clientWidth + 1);
    }
  }

  toggleSearchDropdown(): void {
    this.showSearchDropdown.set(!this.showSearchDropdown());
    if (!this.showSearchDropdown()) {
      this.searchQuery.set('');
    }
  }

  handleWheel(event: WheelEvent): void {
    if (this.tabsContainerRef) {
      this.tabsContainerRef.nativeElement.scrollLeft += event.deltaY;
    }
  }

  handleTabChangeFromDropdown(tabId: string): void {
    this.tabChange.emit(tabId);
    this.showSearchDropdown.set(false);
    this.searchQuery.set('');
  }

  handleTabCloseFromDropdown(event: Event, tabId: string): void {
    event.stopPropagation();
    this.tabClose.emit(tabId);
  }

  handleCloseAllTabs(): void {
    this.closeAllTabs.emit();
    this.showSearchDropdown.set(false);
    this.searchQuery.set('');
  }

  getTabIcon(tab: Tab): LucideIconData {
    if (tab.title === 'Home') return this.iconHome;
    if (tab.moduleId) {
      const moduleInfo = MODULES.find(m => m.id === tab.moduleId);
      if (moduleInfo?.icon) return moduleInfo.icon;
    }
    return tab.breadcrumbIcons?.[0] || tab.icon || this.iconFileText;
  }
}
