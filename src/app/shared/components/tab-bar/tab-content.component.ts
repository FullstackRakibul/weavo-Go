/**
 * ══════════════════════════════════════════════════════════════════
 * TAB CONTENT COMPONENT
 *
 * Renders the active tab's page header (title, breadcrumbs, buttons)
 * and the routed page content via <router-outlet>.
 *
 * Header buttons come from PageHeaderService — each page component
 * registers its own buttons via signals. Zero hardcoding here.
 * ══════════════════════════════════════════════════════════════════
 */
import {
  Component,
  ChangeDetectionStrategy,
  inject,
  computed,
  OnInit,
  OnDestroy,
  signal,
  HostListener,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { LucideAngularModule, Home, ChevronRight, HouseIcon, MoreHorizontal } from 'lucide-angular';
import { Tab } from '../../../core/models/module.model';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { TabService } from '../../../core/services/tab.service';
import { PageHeaderService } from '../../../core/services/page-header.service';

@Component({
  selector: 'app-tab-content',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (activeTab()) {
      <div class="flex-1 min-h-0 overflow-y-auto bg-background pb-6 md:pb-0">
        <div class="w-full flex flex-row gap-4 justify-between px-1 border-b border-border">
          <div class="w-5/6 shrink-0 ">
            <!-- Page Header Section -->
            <div class="px-2 py-1 bg-background/95 shrink-0 ">
              <div class="flex items-center justify-between">
                <div class="flex items-center  gap-4">
                  <h1 class="text-base md:text-lg font-semibold tracking-tight text-foreground">
                    {{ activeTab()?.title }}
                  </h1>

                  @if (activeTab()?.description) {
                    <span class="hidden md:inline text-sm text-muted-foreground/60 font-medium">—</span>
                    <p class="hidden md:block text-[11px] md:text-sm text-muted-foreground max-w-3xl">{{ activeTab()?.description }}</p>
                  }

                  <!-- Status badge from PageHeaderService -->
                  @if (pageHeader.badge()) {
                    <div [class]="getBadgeClass(pageHeader.badge()!.variant)">
                      <span
                        class="w-1.5 h-1.5 rounded-full animate-pulse"
                        [class]="getBadgeDotClass(pageHeader.badge()!.variant)"
                      ></span>
                      <span class="text-[10px] font-medium uppercase tracking-wider">
                        {{ pageHeader.badge()!.label }}
                      </span>
                    </div>
                  }

                  @if (!isRoutedTab() && !pageHeader.badge()) {
  <div class="inline-flex items-center gap-1.5 md:gap-2 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-2 md:px-3 py-0.5 md:py-1">
    <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
    <span class="text-[8px] md:text-[10px] font-medium text-amber-700 dark:text-amber-400 uppercase tracking-wider">
      Under Development
    </span>
  </div>
}
                </div>

                <!-- Dynamic Page Actions from PageHeaderService -->
                <!-- @if (pageHeader.buttons().length) {
                  <div class="flex items-center gap-2">
                    @for (btn of pageHeader.buttons(); track btn.label) {
                      <button
                        (click)="btn.action()"
                        [disabled]="btn.disabled ?? false"
                        [class]="getButtonClass(btn.variant ?? 'primary')"
                      >
                        @if (btn.icon) {
                          <lucide-icon [img]="btn.icon" [size]="14" class="shrink-0"></lucide-icon>
                        }
                        {{ btn.label }}
                      </button>
                    }
                  </div>
                } -->
              </div>
            </div>

            <!-- Breadcrumbs Section -->
            <div class="px-2 pb-1 shrink-0">
              <div class="flex items-center gap-1.5 text-[10px] md:text-xs flex-wrap">
                <lucide-icon [img]="HouseIcon" class="w-3.5 h-3.5"/>

                <lucide-icon
                  [img]="ChevronRightIcon"
                  class="w-3 h-3 text-muted-foreground/40"
                />

                <!-- Module -->
                @if (moduleName()) {
                  <div class="flex items-center gap-1.5 text-muted-foreground">
                    @if (moduleIcon()) {
                      <lucide-icon [img]="moduleIcon()" class="w-3.5 h-3.5"></lucide-icon>
                    }
                    <span class="tracking-wider">{{ moduleName() }}</span>
                  </div>
                  <lucide-icon
                    [img]="ChevronRightIcon"
                    class="w-3 h-3 text-muted-foreground/40"
                  ></lucide-icon>
                }

                <!-- Breadcrumbs -->
                @if (activeTab()?.breadcrumbs && activeTab()?.breadcrumbs?.length) {
                  @for (crumb of activeTab()?.breadcrumbs; track crumb; let last = $last) {
                    <span class="text-muted-foreground tracking-wider">{{ crumb }}</span>
                    <!-- Current Page -->
                    <!-- <span class="text-foreground font-semibold">{{ activeTab()?.title }}</span> -->
                    @if (!last) {
                      <lucide-icon
                        [img]="ChevronRightIcon"
                        class="w-3 h-3 text-muted-foreground/40"
                      ></lucide-icon>
                    }
                  }
                }

                <!-- Current Page -->
                <!-- <span class="text-foreground font-semibold">{{ activeTab()?.title }}</span> -->
              </div>
            </div>
          </div>
          @if (pageHeader.buttons().length) {
            <!-- Desktop: Show all buttons inline -->
            <div class="hidden md:flex items-center gap-2 px-2 shrink-0">
              @for (btn of pageHeader.buttons(); track btn.label) {
                <button
                  (click)="btn.action()"
                  [disabled]="btn.disabled ?? false"
                  [class]="getButtonClass(btn.variant ?? 'primary')"
                >
                  @if (btn.icon) {
                    <lucide-icon [img]="btn.icon" [size]="14" class="shrink-0"></lucide-icon>
                  }
                  {{ btn.label }}
                </button>
              }
            </div>

            <!-- Mobile: Show single button or dropdown -->
            <div #mobileMenuContainer class="flex md:hidden items-center px-2 shrink-0 relative">
              @if (pageHeader.buttons().length === 1) {
                <!-- Single button on mobile -->
                @for (btn of pageHeader.buttons(); track btn.label) {
                  <button
                    (click)="btn.action()"
                    [disabled]="btn.disabled ?? false"
                    [class]="getButtonClass(btn.variant ?? 'primary')"
                  >
                    @if (btn.icon) {
                      <lucide-icon [img]="btn.icon" [size]="14" class="shrink-0"></lucide-icon>
                    }
                    {{ btn.label }}
                  </button>
                }
              } @else {
                <!-- Multiple buttons: Show dropdown toggle -->
                <button
                  (click)="toggleMobileMenu()"
                  class="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                  [attr.aria-expanded]="isMobileMenuOpen()"
                  [attr.aria-label]="'More options'"
                >
                  <lucide-icon [img]="MoreHorizontalIcon" [size]="18" class="shrink-0"></lucide-icon>
                </button>

                <!-- Dropdown menu -->
                @if (isMobileMenuOpen()) {
                  <div
                    class="absolute top-full right-0 mt-2 w-48 bg-popover border border-border rounded-md shadow-lg z-50
                           origin-top-right animate-in fade-in slide-in-from-top-2 duration-150"
                  >
                    <div class="py-1">
                      @for (btn of pageHeader.buttons(); track btn.label) {
                        <button
                          (click)="onDropdownItemClick(btn)"
                          [disabled]="btn.disabled ?? false"
                          class="w-full px-4 py-2 text-left text-sm font-medium flex items-center gap-2
                                 text-muted-foreground hover:text-foreground hover:bg-muted/50
                                 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          @if (btn.icon) {
                            <lucide-icon [img]="btn.icon" [size]="14" class="shrink-0"></lucide-icon>
                          }
                          <span>{{ btn.label }}</span>
                        </button>
                      }
                    </div>
                  </div>
                }
              }
            </div>
          }

        </div>

        <!-- Page Content - Single Router Outlet -->
        <div class="flex-1  overflow-auto bg-background">
          <!-- Single router outlet for all routed content -->
          <router-outlet />
        </div>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex: 1;
        min-height: 0;
      }
    `,
  ],
})
export class TabContentComponent implements OnInit, OnDestroy {
  private readonly registry = inject(ModuleRegistryService);
  readonly tabService = inject(TabService);
  readonly pageHeader = inject(PageHeaderService);
  readonly router = inject(Router);
  private routeSubscription?: Subscription;

  @ViewChild('mobileMenuContainer') mobileMenuContainer?: ElementRef;

  readonly activeTab = this.tabService.activeTab;
  readonly isMobileMenuOpen = signal(false);

  readonly HomeIcon = Home;
  readonly ChevronRightIcon = ChevronRight;
  readonly HouseIcon = HouseIcon;
  readonly MoreHorizontalIcon = MoreHorizontal;
  // Determine if this tab should show routed content
  readonly isRoutedTab = computed(() => {
    const tab = this.activeTab();
    if (!tab) return false;
    if (tab.id === 'tab-home') return true;
    // Use the registry to check if the module has been implemented
    return tab.moduleId ? this.registry.isModuleImplemented(tab.moduleId) : false;
  });

  readonly moduleName = computed(() => {
    const tab = this.activeTab();
    if (!tab?.moduleId) return '';
    return this.registry.getModuleById(tab.moduleId)?.label ?? '';
  });

  readonly moduleIcon = computed(() => {
    const tab = this.activeTab();
    if (!tab?.moduleId) return null;
    return this.registry.getModuleById(tab.moduleId)?.icon ?? null;
  });

  ngOnInit() {
    // Sync URL changes to tab activation
    this.routeSubscription = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.syncActiveTabFromUrl(event.urlAfterRedirects);
      });
  }

  ngOnDestroy() {
    this.routeSubscription?.unsubscribe();
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.set(!this.isMobileMenuOpen());
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  onDropdownItemClick(btn: any): void {
    btn.action();
    this.closeMobileMenu();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isMobileMenuOpen()) return;
    const target = event.target as HTMLElement;
    const container = this.mobileMenuContainer?.nativeElement;
    if (container && !container.contains(target)) {
      this.closeMobileMenu();
    }
  }

  private syncActiveTabFromUrl(url: string): void {
    // Find which tab matches the current URL
    const matchingTab = this.tabService.tabs().find((tab) => {
      if (!tab.path) return false;
      return url.includes(tab.path);
    });

    if (matchingTab && matchingTab.id !== this.tabService.activeTabId()) {
      this.tabService.setActiveTab(matchingTab.id);
    }
  }

  /** Get CSS class for action button based on variant */
  getButtonClass(variant: string): string {
    const base =
      'inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-md transition-colors shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
    switch (variant) {
      case 'primary':
        return `${base} bg-primary text-primary-foreground hover:bg-primary/90`;
      case 'secondary':
        return `${base} bg-muted text-foreground hover:bg-muted/80 border border-border`;
      case 'destructive':
        return `${base} bg-destructive text-white hover:bg-destructive/90`;
      case 'ghost':
        return `${base} bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground shadow-none`;
      default:
        return `${base} bg-primary text-primary-foreground hover:bg-primary/90`;
    }
  }

  /** Get CSS class for badge based on variant */
  getBadgeClass(variant: string): string {
    const base = 'inline-flex items-center gap-2 rounded-full px-3 py-1';
    switch (variant) {
      case 'success':
        return `${base} bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400`;
      case 'warning':
        return `${base} bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400`;
      case 'danger':
        return `${base} bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400`;
      case 'info':
        return `${base} bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400`;
      default:
        return `${base} bg-muted border border-border text-muted-foreground`;
    }
  }

  /** Get CSS class for badge dot */
  getBadgeDotClass(variant: string): string {
    switch (variant) {
      case 'success':
        return 'bg-emerald-500';
      case 'warning':
        return 'bg-amber-500';
      case 'danger':
        return 'bg-red-500';
      case 'info':
        return 'bg-blue-500';
      default:
        return 'bg-muted-foreground';
    }
  }
}
