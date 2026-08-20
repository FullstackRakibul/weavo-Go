import {
  AfterViewChecked, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef,
  signal, computed, ViewChild, input, output, inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule, LucideIconData,
  Home, X, ChevronLeft, ChevronRight, Search, FileText, ArrowBigDownDash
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
    <div class="flex items-end select-none relative overflow-visible w-full"
         [class]="transparent() ? 'bg-transparent' : 'bg-muted'"
         [style.height.px]="32">

      <!-- Overflow dropdown (left side, Chrome-style) -->
      <div class="relative shrink-0 flex items-center h-full z-30">
        <button
          (click)="showDropdown.set(!showDropdown())"
          [class]="'relative w-6 h-6 flex items-center justify-center rounded-full  transition-all duration-150 cursor-pointer mx-1.5 ' +
            (showDropdown() ? 'bg-muted border-foreground/20 text-foreground' : 'bg-background border-border text-muted-foreground hover:text-background hover:bg-foreground hover:border-foreground')"
          title="Show all tabs">
          <lucide-icon [img]="ArrowBigDownDash" [size]="14"></lucide-icon>
        </button>

        @if (showDropdown()) {
          <div class="fixed inset-0 z-40" (click)="showDropdown.set(false); showCloseAllConfirm.set(false)"></div>
          <div class="absolute left-0 top-full mt-0.5 w-72 bg-popover border border-border rounded-md shadow-2xl z-50 overflow-hidden chrome-dropdown">
            <!-- Search header -->
            <div class="px-3 py-2.5 border-b border-border flex items-center gap-2.5">
              <lucide-icon [img]="SearchIcon" [size]="14" class="text-muted-foreground shrink-0"></lucide-icon>
              <input
                [ngModel]="searchQuery()"
                (ngModelChange)="searchQuery.set($event)"
                placeholder="Search Tabs"
                class="flex-1 bg-transparent text-xs outline-none text-foreground placeholder:text-muted-foreground/50" />
              @if (tabs().length > 1) {
                <button
                  (click)="showCloseAllConfirm.set(true)"
                  class="p-1 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0 cursor-pointer"
                  title="Close All">
                  <lucide-icon [img]="XIcon" [size]="12"></lucide-icon>
                </button>
              }
            </div>

            <!-- Close All Confirmation -->
            @if (showCloseAllConfirm()) {
              <div class="px-3 py-2.5 border-b border-destructive/20 bg-destructive/5 flex items-center gap-2 chrome-dropdown">
                <span class="flex-1 text-xs text-destructive font-medium">Close all {{ tabs().length }} tabs?</span>
                <button
                  (click)="confirmCloseAllTabs()"
                  class="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-destructive text-white hover:bg-destructive/90 transition-colors cursor-pointer">
                  Close All
                </button>
                <button
                  (click)="showCloseAllConfirm.set(false)"
                  class="px-2.5 py-1 text-[11px] font-medium rounded-md bg-foreground/5 text-muted-foreground hover:bg-foreground/10 transition-colors cursor-pointer">
                  Cancel
                </button>
              </div>
            }

            <!-- Open Tabs section -->
            <div class="px-3 pt-2.5 pb-1">
              <span class="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider">Open Tabs</span>
            </div>
            <div class="max-h-80 overflow-y-auto pb-1">
              @for (tab of dropdownTabs(); track tab.id) {
                @let isActive = tab.id === activeTabId();
                <!-- mx-1.5 so the active border doesn't collide with the popover edge -->
                <button
                  (click)="tabChange.emit(tab.id); showDropdown.set(false); searchQuery.set('')"
                  [attr.aria-current]="isActive ? 'true' : null"
                  [attr.aria-label]="tab.title + (isActive ? ' (current tab)' : '')"
                  [class]="'flex items-center gap-2.5 px-3 py-2 text-xs transition-all duration-200 cursor-pointer group/item border rounded-md mx-1.5 w-[calc(100%-12px)] ' +
                    (isActive
                      ? 'border-primary/40 bg-primary/8 text-foreground font-medium'
                      : 'border-transparent hover:bg-foreground/5 text-muted-foreground hover:text-foreground')">
                  <div [class]="'w-6 h-6 rounded-md flex items-center justify-center shrink-0 ' +
                    (isActive ? 'bg-primary/15 text-primary' : 'bg-foreground/5 text-muted-foreground')">
                    <!-- .icon-filled duotone-fills the glyph — same technique as the sidebar's
                         active nav item. lucide-angular has no [fill] input. -->
                    <lucide-icon
                      [img]="getTabIcon(tab)"
                      [size]="13"
                      [strokeWidth]="isActive ? 2.4 : 2"
                      [class]="isActive ? 'icon-filled' : ''"></lucide-icon>
                  </div>
                  <div class="flex-1 min-w-0 text-left">
                    <div class="truncate font-medium leading-tight">{{ tab.title }}</div>
                  </div>
                  <!-- Active pulse dot. Hidden while the row is hovered so it never
                       collides with the close button sliding in. -->
                  @if (isActive) {
                    <span
                      class="active-dot w-1.5 h-1.5 rounded-full bg-primary shrink-0 transition-opacity duration-200 group-hover/item:opacity-0"
                      aria-hidden="true"></span>
                  }
                  @if (isClosable(tab)) {
                    <button
                      (click)="$event.stopPropagation(); tabClose.emit(tab.id)"
                      [attr.aria-label]="'Close ' + tab.title"
                      class="w-5 h-5 flex items-center justify-center rounded-md opacity-0 group-hover/item:opacity-100 hover:bg-destructive/15 hover:text-destructive transition-all cursor-pointer shrink-0">
                      <lucide-icon [img]="XIcon" [size]="11"></lucide-icon>
                    </button>
                  }
                </button>
              }
              @if (dropdownTabs().length === 0) {
                <div class="px-3 py-6 text-center text-xs text-muted-foreground/60">No tabs found</div>
              }
            </div>
          </div>
        }
      </div>
      <!-- @if (hasOverflow()) {
      } -->

      <!-- Left scroll fade -->
      @if (canScrollLeft()) {
        <button
          (click)="scrollLeft()"
          class="shrink-0 h-full flex items-center justify-center px-0.5 text-muted-foreground hover:text-foreground transition-colors z-20 cursor-pointer">
          <lucide-icon [img]="ChevronLeftIcon" [size]="13"></lucide-icon>
        </button>
      }

      <!-- Scrollable tab strip -->
      <div
        #tabContainer
        (scroll)="onScroll()"
        (wheel)="onWheel($event)"
        class="flex-1 flex items-end gap-px overflow-x-auto scrollbar-none min-w-0 h-full bg-muted px-0.5">

        @for (tab of tabs(); track tab.id; let i = $index) {
          <button
            [id]="idPrefix() + 'tab-node-' + tab.id"
            (click)="tabChange.emit(tab.id)"
            (auxclick)="onTabAuxClick($event, tab)"
            (mousedown)="onTabMouseDown($event, tab)"
            (mouseenter)="onTabHover(tab, $event)"
            (mouseleave)="onTabLeave()"
            [class]="getTabClass(tab)">


            <div class="flex items-center gap-1.5 px-2.5 h-full w-full min-w-0">
              <!-- Active glyph is duotone-filled, matching the dropdown and the sidebar. -->
              <lucide-icon
                [img]="getTabIcon(tab)"
                [size]="13"
                [strokeWidth]="tab.id === activeTabId() ? 2.4 : 2"
                [class]="'shrink-0 ' + (tab.id === activeTabId() ? 'icon-filled text-primary' : '')"></lucide-icon>
              <span class="flex-1 min-w-0 text-start truncate text-[11px] leading-none">{{ tab.title }}</span>

              @if (isClosable(tab)) {
                <button
                  (click)="$event.stopPropagation(); tabClose.emit(tab.id)"
                  class="ml-auto w-4 h-4 flex items-center justify-center rounded-full hover:bg-destructive/20 hover:text-destructive transition-all cursor-pointer shrink-0">
                  <lucide-icon [img]="XIcon" [size]="10"></lucide-icon>
                </button>
              }
            </div>


            <!-- Separator between inactive tabs -->
             @if (activeTabId() !== 'tab-home' && i < tabs().length - 1) {
            <div class="absolute -left-1.25 top-[30%] bottom-[30%] w-px bg-foreground/50"></div>
             }


            <!-- SVG Wings (active tab only) — Chrome trapezoid curves -->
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

            <!-- Hover preview card removed from here — rendered outside scroll container -->
          </button>
        }
      </div>

      <!-- Right scroll fade -->
      @if (canScrollRight()) {
        <button
          (click)="scrollRight()"
          class="shrink-0 px-0.5 h-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors z-20 cursor-pointer">
          <lucide-icon [img]="ChevronRightIcon" [size]="13"></lucide-icon>
        </button>
      }
    </div>

    <!-- Hover preview card (rendered outside scroll container to avoid clipping) -->
    @if (hoveredTab() && hoveredTabId()) {
      <div
        class="tab-preview-card fixed w-64 bg-popover border border-border rounded-lg shadow-2xl z-60 overflow-hidden pointer-events-none"
        [style.left.px]="previewPos().x"
        [style.top.px]="previewPos().y">
        <!-- Header -->
        <div class="flex items-center gap-2.5 px-3 py-2.5 border-b border-border/50 bg-muted/30">
          <div class="w-5 h-5 rounded flex items-center justify-center bg-primary/10 text-primary shrink-0">
            <lucide-icon [img]="getTabIcon(hoveredTab()!)" [size]="12"></lucide-icon>
          </div>
          <span class="text-xs font-semibold text-foreground truncate">{{ hoveredTab()!.title }}</span>
        </div>
        <!-- Details -->
        <div class="px-3 py-2 space-y-1.5">
          @if (getTabModuleName(hoveredTab()!)) {
            <div class="text-[10px] text-primary/80 font-medium">{{ getTabModuleName(hoveredTab()!) }}</div>
          }
          @if (hoveredTab()!.breadcrumbs && hoveredTab()!.breadcrumbs!.length > 0) {
            <div class="text-[10px] text-muted-foreground truncate">
              {{ hoveredTab()!.breadcrumbs!.join(' \u203a ') }}
            </div>
          }
          @if (hoveredTab()!.description) {
            <div class="text-[10px] text-muted-foreground/70 line-clamp-2">{{ hoveredTab()!.description }}</div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .scrollbar-none::-webkit-scrollbar { display: none; }
    .scrollbar-none { -ms-overflow-style: none; scrollbar-width: none; }
    .tab-btn { overflow: visible; outline: none; }

    .chrome-dropdown {
      animation: dropdownSlide 0.15s ease-out;
    }
    @keyframes dropdownSlide {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .tab-preview-card {
      animation: previewFadeIn 0.15s ease-out;
    }
    @keyframes previewFadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    /* Duotone fill for the active tab's glyph — mirrors the sidebar's active nav item.
       lucide-angular exposes no [fill] input, so this is applied via class. */
    :host ::ng-deep lucide-icon.icon-filled svg {
      fill: currentColor;
      fill-opacity: 0.15;
    }

    /* Glow pulse for the active-tab dot. Tailwind's animate-pulse only animates
       opacity, which gives no halo — hence the box-shadow keyframe. Colour is
       driven by --primary so it tracks the theme in both light and dark. */
    .active-dot {
      animation: activeDotGlow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    }
    @keyframes activeDotGlow {
      0%, 100% {
        box-shadow: 0 0 0 0 hsl(var(--primary) / 0.5);
        opacity: 0.75;
      }
      50% {
        box-shadow: 0 0 6px 2px hsl(var(--primary) / 0.45);
        opacity: 1;
      }
    }

    /* Respect users who ask for reduced motion — keep the dot, drop the pulse. */
    @media (prefers-reduced-motion: reduce) {
      .active-dot { animation: none; opacity: 1; }
      .chrome-dropdown, .tab-preview-card { animation: none; }
    }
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
  // readonly hasOverflow = signal(false);
  readonly showDropdown = signal(false);
  readonly searchQuery = signal('');
  readonly showCloseAllConfirm = signal(false);
  readonly hoveredTabId = signal<string | null>(null);
  readonly hoveredTab = signal<Tab | null>(null);
  readonly previewPos = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  private hoverTimer: any = null;
  private readonly cdr = inject(ChangeDetectorRef);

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
  readonly ArrowBigDownDash: LucideIconData = ArrowBigDownDash;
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
    const base = 'tab-btn relative group flex items-center transition-all duration-150 cursor-pointer shrink-0 w-36';

    if (isActive) {
      return `${base} h-[calc(100%)] mx-1 bg-background text-foreground font-semibold rounded-t-lg z-30`;
    }
    return `${base} h-[calc(100%-8px)] my-auto mx-1 bg-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/8 rounded-md z-10`;
  }

  getTabModuleName(tab: Tab): string {
    if (!tab.moduleId) return '';
    const mod = this.registry.getModuleById(tab.moduleId);
    return mod?.name || '';
  }

  onTabHover(tab: Tab, event: MouseEvent): void {
    if (tab.id === this.activeTabId()) return;
    clearTimeout(this.hoverTimer);
    const target = (event.currentTarget as HTMLElement);
    this.hoverTimer = setTimeout(() => {
      const rect = target.getBoundingClientRect();
      // Center horizontally under the tab, position below it
      const x = rect.left + rect.width / 2 - 75;
      const y = rect.bottom + 6;
      this.previewPos.set({ x, y });
      this.hoveredTab.set(tab);
      this.hoveredTabId.set(tab.id);
      this.cdr.markForCheck();
    }, 400);
  }

  onTabLeave(): void {
    clearTimeout(this.hoverTimer);
    this.hoveredTabId.set(null);
    this.hoveredTab.set(null);
  }

  /** Home is pinned — it has no close button and cannot be middle-click closed. */
  isClosable(tab: Tab): boolean {
    return tab.id !== 'tab-home' && tab.title !== 'Home';
  }

  /**
   * Middle-click to close, Chrome-style. `auxclick` only fires for non-primary
   * buttons, so the button check just excludes right-click.
   */
  onTabAuxClick(event: MouseEvent, tab: Tab): void {
    if (event.button !== 1) return;

    event.preventDefault();
    event.stopPropagation();

    if (!this.isClosable(tab)) return;

    // Drop the hover preview — the tab it describes is going away.
    this.onTabLeave();
    this.tabClose.emit(tab.id);
  }

  /**
   * Middle-click on a scrollable strip otherwise starts the browser's autoscroll.
   * Suppressing it here keeps auxclick as the single close path.
   */
  onTabMouseDown(event: MouseEvent, tab: Tab): void {
    if (event.button === 1 && this.isClosable(tab)) {
      event.preventDefault();
    }
  }

  handleCloseAllTabs(): void {
    this.showCloseAllConfirm.set(true);
  }

  confirmCloseAllTabs(): void {
    this.closeAllTabs.emit();
    this.showDropdown.set(false);
    this.searchQuery.set('');
    this.showCloseAllConfirm.set(false);
  }

  private checkOverflow(): void {
    const el = this.tabContainerRef?.nativeElement;
    if (!el) return;
    this.canScrollLeft.set(el.scrollLeft > 2);
    this.canScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    // this.hasOverflow.set(el.scrollWidth > el.clientWidth);
  }
}
