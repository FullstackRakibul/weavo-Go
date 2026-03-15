import { Component, ChangeDetectionStrategy, signal, computed, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../../shared/components/header/header';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar';
import { TabBarComponent } from '../../shared/components/tab-bar/tab-bar.component';
import { FooterComponent } from '../../shared/components/footer/footer';
import { TabService } from '../../core/services/tab.service';
import { ThemeService } from '../../core/services/theme.service';
import { ModuleService } from '../../core/services/module.service';
import { ResponsiveService } from '../../core/services/responsive.service';
import { ModuleId } from '../../core/models/module.model';
import { IssueTopic } from '../../shared/components/header/types';
import { AuthService } from '../../core/auth/services/auth.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    HeaderComponent,
    SidebarComponent,
    TabBarComponent,
    FooterComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="'h-dvh flex flex-col overflow-hidden ' + (effectiveTheme() === 'dark' ? 'dark' : '') + ' bg-background text-foreground'">
      <!-- Fixed Header -->
      <div class="fixed top-0 left-0 right-0 z-60">
        <app-header
          [sidebarCollapsed]="sidebarCollapsed()"
          [sidebarPinned]="sidebarPinned()"
          [issues]="issues"
          [quickAccessStyle]="quickAccessStyle()"
          [menuBehavior]="menuBehavior()"
          [showRecentlyVisited]="showRecentlyVisited()"
          (toggleSidebar)="toggleSidebar()"
          (moduleChange)="handleModuleChange($event)"
          (addTab)="handleAddTab($event)"
          (logout)="handleLogout()"
          (themeChange)="themeService.setMode($event)"
          (onPinChange)="handlePinChange($event)"
          (quickAccessStyleChange)="quickAccessStyle.set($event)"
          (menuBehaviorChange)="menuBehavior.set($event)"
          (showRecentlyVisitedChange)="showRecentlyVisited.set($event)"
        />
      </div>


      <!-- Mobile Backdrop -->
      @if (isMobile() && !sidebarCollapsed()) {
        <div
          class="fixed inset-0 z-65 bg-black/50 transition-opacity backdrop-blur-sm"
          (click)="sidebarCollapsed.set(true)"
        ></div>
      }

      <!-- Main Container -->
      <div class="flex flex-1 overflow-hidden relative pt-10 pb-8 md:pb-0">

        <!-- Sidebar Container -->
        <div [class]="getSidebarClass()">
          <app-sidebar
            [activeModule]="moduleService.activeModuleId()"
            [collapsed]="isMobile() ? false : sidebarCollapsed()"
            [pinned]="sidebarPinned()"
            (onModuleChange)="handleModuleChange($event)"
            (onAddTab)="handleAddTab($event)"
            (onPinChange)="handlePinChange($event)"
            (onClose)="sidebarCollapsed.set(true)"
          />
        </div>

        <!-- Main Content Area -->
        <div class="flex-1 flex flex-col overflow-hidden w-full relative z-0">
          <main class="flex-1 overflow-y-auto bg-background">
            <router-outlet />
          </main>
        </div>
      </div>

      <!-- Footer - Desktop Copyright -->
      <app-footer
        [isMobile]="isMobile()"
        [sidebarCollapsed]="sidebarCollapsed()"
      />

      <!-- Footer - Mobile Only Tab Bar -->
      <div class="fixed bottom-0 left-0 right-0 z-55 flex h-8 md:hidden">
        <div class="flex-1 h-full">
          <app-tab-bar
            [tabs]="tabService.tabs()"
            [activeTabId]="tabService.activeTabId()"
            [effectiveTheme]="effectiveTheme()"
            [isFooter]="true"
            [transparent]="false"
            [showHomeFixed]="true"
            (tabChange)="tabService.setActiveTab($event)"
            (tabClose)="tabService.closeTab($event)"
            (closeAllTabs)="tabService.closeAllTabs()"
          />
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100vh;
      overflow: hidden;
    }
  `]
})
export class MainLayoutComponent {
  // Services
  readonly tabService = inject(TabService);
  readonly themeService = inject(ThemeService);
  readonly moduleService = inject(ModuleService);
  private readonly authService = inject(AuthService);
  private readonly responsiveService = inject(ResponsiveService);

  // State
  readonly sidebarCollapsed = signal(false);
  readonly sidebarPinned = signal(false);
  readonly quickAccessStyle = signal<'grid' | 'list'>('grid');
  readonly menuBehavior = signal<'collapsible' | 'always-open'>('always-open');
  readonly showRecentlyVisited = signal(false);

  private prevMobile = false;

  // Computed
  readonly isMobile = computed(() => this.responsiveService.isMobile());
  readonly effectiveTheme = computed(() => this.themeService.effectiveMode());

  // Constants
  readonly issues: IssueTopic[] = [
    {
      id: 1, orderId: 'PO-2024-1847', title: 'Shade Variation – Batch Dyeing Issue', priority: 'high', status: 'active', department: 'Quality Control', lastUpdate: '10m ago', unread: true,
      comments: [
        { id: 1, author: 'QC Inspector', role: 'user', content: 'Shade mismatch detected between Lot A and Lot B. Delta E value = 1.8 (tolerance: 1.0).', timestamp: '09:15 AM' },
        { id: 2, author: 'System', role: 'system', content: 'Order PO-2024-1847 placed ON HOLD. Awaiting QC resolution.', timestamp: '09:16 AM' },
        { id: 3, author: 'Dyeing Manager', role: 'user', content: 'Re-processing Lot B with adjusted recipe. ETA: 4 hours.', timestamp: '09:45 AM' },
      ]
    },
    {
      id: 2, orderId: 'PO-2024-1832', title: 'Accessories Shortage – Zipper Delivery Delay', priority: 'medium', status: 'active', department: 'Store / Procurement', lastUpdate: '1h ago', unread: false,
      comments: [
        { id: 1, author: 'Store Keeper', role: 'user', content: 'YKK #5 metal zippers (Antique Brass) not received. Supplier ETA was Feb 18.', timestamp: '08:30 AM' },
        { id: 2, author: 'Procurement', role: 'user', content: 'Contacted YKK. Shipment delayed due to port congestion. New ETA: Feb 25.', timestamp: '10:00 AM' },
      ]
    },
    {
      id: 3, orderId: 'PO-2024-1790', title: 'Print Placement Correction Approved', priority: 'low', status: 'resolved', department: 'Merchandising', lastUpdate: '2d ago', unread: false,
      comments: [
        { id: 1, author: 'Merchandiser', role: 'user', content: 'Buyer approved revised placement for chest print. Updated tech pack attached.', timestamp: 'Feb 18, 02:00 PM' },
        { id: 2, author: 'System', role: 'system', content: 'Hold released. Production resumed.', timestamp: 'Feb 18, 02:05 PM' },
      ]
    },
  ];

  constructor() {
    // Handle responsive sidebar behavior
    effect(() => {
      const mobile = this.isMobile();
      const prevMobile = this.prevMobile;
      this.prevMobile = mobile;

      if (mobile && !prevMobile) {
        this.sidebarCollapsed.set(true);
      } else if (!mobile && prevMobile) {
        if (this.sidebarPinned()) {
          this.sidebarCollapsed.set(false);
        }
      }
    });
  }

  getSidebarClass(): string {
    const base = this.isMobile()
      ? 'fixed inset-0 z-[70] bg-background shadow-2xl transition-transform duration-300 ease-in-out'
      : 'absolute top-0 bottom-0 left-0';

    const collapse = this.isMobile() && this.sidebarCollapsed()
      ? '-translate-x-full'
      : 'translate-x-0';

    return `${base} ${collapse} lg:static lg:shadow-none lg:z-auto lg:translate-x-0`;
  }

  toggleSidebar(): void {
    if (this.sidebarPinned() && !this.isMobile()) {
      return;
    }
    this.sidebarCollapsed.update(v => !v);
  }

  handlePinChange(pinned: boolean): void {
    this.sidebarPinned.set(pinned);
    if (pinned && !this.isMobile()) {
      this.sidebarCollapsed.set(false);
    }
  }

  handleModuleChange(moduleId: ModuleId): void {
    this.moduleService.setActiveModule(moduleId);
  }

  handleAddTab(tab: any): void {
    this.tabService.openTab(tab);
    if (this.isMobile()) {
      this.sidebarCollapsed.set(true);
    }
  }

  handleLogout(): void {
    // Clear all local storage as requested
    localStorage.clear();
    // Then call logout which handles state and navigation
    this.authService.logout();
  }
}