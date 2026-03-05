import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  ElementRef,
  ViewChild,
  AfterViewChecked,
} from '@angular/core';
import {
  LucideAngularModule,
  Home,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  ChevronDown,
} from 'lucide-angular';
import { TabService } from '../../../core/services/tab.service';
import { Tab } from '../../../core/models/module.model';

@Component({
  selector: 'app-tab-bar',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex justify-center items-end h-10 select-none relative rounded-md bg-muted/20 overflow-visible"
    >
      <!-- Scroll Left Button -->
      @if (canScrollLeft()) {
        <button
          (click)="scrollLeft()"
          class="shrink-0  h-full flex items-center justify-center bg-muted/50 hover:bg-muted border-r border-border/50 text-muted-foreground hover:text-foreground transition-colors z-10 cursor-pointer"
        >
          <lucide-icon [img]="ChevronLeftIcon" class="w-3.5 h-3.5" strokeWidth="1.5"></lucide-icon>
        </button>
      }

      <!-- Tab Container -->
      <div
        #tabContainer
        (scroll)="onScroll()"
        class="flex-1 flex items-center overflow-x-auto  scrollbar-none min-w-0 h-full"
      >
        <!-- <div class=" w-0 h-2 border  bg-border mr-1"></div> -->
         <!-- <div class="h-3 w-px border-r border-border shrink-0" ></div> -->
        <lucide-icon [img]="ChevronDownIcon" class=" w-3.5 h-3.5"></lucide-icon>
        @for (tab of tabService.tabs(); track tab.id) {
          <button
            (click)="tabService.setActiveTab(tab.id)"
            [class]="getTabClass(tab)"
            [title]="tab.title"
          >
            <!-- Tab Icon -->
            @if (tab.icon) {
              <lucide-icon [img]="tab.icon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
            } @else if (tab.id === 'tab-home') {
              <lucide-icon [img]="HomeIcon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
            }

            <!-- Tab Title -->
            <span class="truncate text-[11px] leading-none max-w-[120px]">{{ tab.title }}</span>
            <!-- Downarrow button -->

            <!-- Close Button (not for Home) -->
            @if (tab.id !== 'tab-home') {
              <button
                (click)="$event.stopPropagation(); tabService.closeTab(tab.id)"
                class="ml-1 w-4 h-4 flex items-center justify-center rounded-md opacity-0 group-hover:opacity-100 hover:bg-red-500/30 transition-all cursor-pointer shrink-0"
              >
                <lucide-icon [img]="XIcon" class="w-3 h-3"></lucide-icon>
              </button>
            }

            <!-- Active Indicator -->
            @if (tabService.activeTabId() === tab.id) {
              <div class="absolute top-0 left-0 right-0 h-[2px] bg-primary rounded-t-full"></div>
            }
          </button>
        }
      </div>

      <!-- Scroll Right Button -->
      @if (canScrollRight()) {
        <button
          (click)="scrollRight()"
          class="shrink-0 w-6 h-full flex items-center justify-center bg-muted/50 hover:bg-muted border-l border-border/50 text-muted-foreground hover:text-foreground transition-colors z-10 cursor-pointer"
        >
          <lucide-icon [img]="ChevronRightIcon" class="w-3.5 h-3.5"></lucide-icon>
        </button>
      }

      <!-- More Dropdown -->
      @if (hasOverflow()) {
        <div class="relative shrink-0 ">
          <button
            (click)="showDropdown.set(!showDropdown())"
            class="w-7 h-full flex items-center justify-center border-l border-border/50 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <lucide-icon [img]="ChevronsDownIcon" class="w-3.5 h-3.5"></lucide-icon>
          </button>

          @if (showDropdown()) {
            <div class="fixed inset-0 z-50" (click)="showDropdown.set(false)"></div>
            <div
              class="absolute right-0 top-full mt-1 w-56 bg-popover border border-border rounded-lg shadow-xl z-50 py-1 max-h-64 overflow-y-auto"
            >
              @for (tab of tabService.tabs(); track tab.id) {
                <button
                  (click)="tabService.setActiveTab(tab.id); showDropdown.set(false)"
                  [class]="
                    ' w-full flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer ' +
                    (tabService.activeTabId() === tab.id
                      ? 'bg-accent text-foreground font-medium'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground')
                  "
                >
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
                  <button
                    (click)="tabService.closeAllTabs(); showDropdown.set(false)"
                    class="w-full flex items-center gap-2 px-3 py-2 text-xs text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                  >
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
    `
      :host {
        display: inline-flex;
        max-width: 100%;
        min-width: 0;
        height: 100%;
      }
      .scrollbar-none::-webkit-scrollbar {
        display: none;
      }
      .scrollbar-none {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
    `,
  ],
})
export class TabBarComponent implements AfterViewChecked {
  readonly tabService = inject(TabService);

  @ViewChild('tabContainer') tabContainerRef!: ElementRef<HTMLDivElement>;

  readonly canScrollLeft = signal(false);
  readonly canScrollRight = signal(false);
  readonly hasOverflow = signal(false);
  readonly showDropdown = signal(false);
  readonly ChevronDownIcon = ChevronDown;
  // Icons
  readonly HomeIcon = Home;
  readonly XIcon = X;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly ChevronsDownIcon = ChevronsDown;

  ngAfterViewChecked() {
    this.checkOverflow();
  }

  onScroll() {
    this.checkOverflow();
  }

  scrollLeft() {
    this.tabContainerRef?.nativeElement.scrollBy({ left: -200, behavior: 'smooth' });
  }

  scrollRight() {
    this.tabContainerRef?.nativeElement.scrollBy({ left: 200, behavior: 'smooth' });
  }

  getTabClass(tab: Tab): string {
    const isActive = this.tabService.activeTabId() === tab.id;
    const base =
      'ml-2 border-r border-border/50 relative group flex items-center gap-1.5 h-6 px-3 border-r border-border/50 transition-all cursor-pointer whitespace-nowrap shrink-0';
    if (isActive) {
      return `${base} bg-background text-foreground font-medium shadow-sm`;
    }
    return `${base} text-muted-foreground hover:text-foreground hover:bg-muted/50`;
  }

  private checkOverflow() {
    const el = this.tabContainerRef?.nativeElement;
    if (!el) return;
    this.canScrollLeft.set(el.scrollLeft > 0);
    this.canScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    this.hasOverflow.set(el.scrollWidth > el.clientWidth);
  }
}
