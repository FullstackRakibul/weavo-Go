import { Component, ChangeDetectionStrategy, signal, computed, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../../shared/components/header/header';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar';
import { TabBarComponent } from '../../shared/components/tab-bar/tab-bar.component';
import { FooterComponent } from '../../shared/components/footer/footer';
import { TabService } from '../../core/services/tab.service';
import { ThemeService } from '../../core/services/theme.service';
import { ModuleRegistryService } from '../../core/services/module-registry.service';
import { ResponsiveService } from '../../core/services/responsive.service';
import { ModuleId } from '../../core/models/module.model';
import { IssueTopic } from '../../shared/components/header/types';
import { TabContentComponent } from "../../shared/components/tab-bar/tab-content.component";
import { AuthService } from '../../core/auth/services/auth.service';
import { LucideAngularModule, ChevronLeft, ChevronRight, BetweenHorizontalEnd, BetweenHorizontalStart, ArrowRightToLine, ArrowLeftToLine } from 'lucide-angular';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    SidebarComponent,
    TabBarComponent,
    FooterComponent,
    TabContentComponent,
    LucideAngularModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-screen w-screen flex flex-row overflow-hidden bg-background text-foreground">
      <!-- Sidebar -->
      <div [class]="getSidebarClass()">
        <app-sidebar
          [activeModule]="registry.activeModuleId()"
          [collapsed]="isMobile() ? false : sidebarCollapsed()"
          [pinned]="sidebarPinned()"
          [isMobile]="isMobile()"
          (onModuleChange)="handleModuleChange($event)"
          (onAddTab)="handleAddTab($event)"
          (onPinChange)="handlePinChange($event)"
          (onClose)="sidebarCollapsed.set(true)"
        ></app-sidebar>

        <!-- Sidebar Edge Toggle Button (desktop + pinned only) -->
        @if (sidebarPinned() && !isMobile() && !sidebarCollapsed()) {
          <button
            (click)="toggleSidebar()"
            class="absolute top-4.5 -translate-y-1/2 -right-3 z-50
                   w-5 h-5 rounded-full
                   flex items-center justify-center
                   shadow-md hover:shadow-lg
                   transition-all bg-primary text-primary-foreground  duration-200 cursor-pointer
                    border-primary "
            title="Collapse Sidebar"
          >
            <lucide-icon [img]="BetweenHorizontalStart" class="w-3.5 h-3.5" [strokeWidth]="2.5"></lucide-icon>
          </button>
        }

        @if (sidebarPinned() && !isMobile() && sidebarCollapsed()) {
          <button
            (click)="sidebarCollapsed.set(false)"
            class="absolute top-4.5 -translate-y-1/2 -right-4 z-50
                   w-6 h-6 rounded-full
                   flex items-center justify-center
                   shadow-md hover:shadow-lg hover:scale-110
                   transition-all duration-200 cursor-pointer
                   border-2 border-background bg-primary text-primary-foreground"
            title="Expand Sidebar"
          >
            <lucide-icon [img]="ChevronRightIcon"  class="w-3.5 h-3.5" [strokeWidth]="2.5"></lucide-icon>
          </button>
        }
      </div>

      <!-- Main Content Wrapper -->
      <div class="flex-1 flex flex-col min-w-0">
        <!-- Header -->
        <app-header
          [sidebarCollapsed]="sidebarCollapsed()"
          [sidebarPinned]="sidebarPinned()"
          [issues]="issues"
          [isMobile]="isMobile()"
          [quickAccessStyle]="quickAccessStyle()"
          [menuBehavior]="menuBehavior()"
          [showRecentlyVisited]="showRecentlyVisited()"
          (toggleSidebar)="toggleSidebar()"
          (moduleChange)="handleModuleChange($event)"
          (addTab)="handleAddTab($event)"
          (logout)="handleLogout()"
          (themeChange)="themeService.setMode($event)"
          class=" shrink-0"
        ></app-header>

        <!-- Tab Bar (desktop only) -->
        <app-tab-bar
          [tabs]="tabService.tabs()"
          [activeTabId]="tabService.activeTabId()"
          [effectiveTheme]="effectiveTheme()"
          [isFooter]="false"
          [transparent]="false"
          [showHomeFixed]="true"
          (tabChange)="tabService.setActiveTab($event)"
          (tabClose)="tabService.closeTab($event)"
          (closeAllTabs)="tabService.closeAllTabs()"
          class="z-20 shrink-0"
          [class.hidden]="isMobile()"
        ></app-tab-bar>

        <!-- Tab Content (This handles routing and display) -->
        <app-tab-content></app-tab-content>

        <!-- Main Content Area (Grows to fill remaining space) -->
        <!-- <main class="flex-1 min-h-0 overflow-y-auto bg-background">
          <router-outlet></router-outlet>
        </main> -->
      </div>
    </div>

    <!-- Footer (positioned fixed, not in flex layout) -->
    <app-footer
      [isMobile]="isMobile()"
      [sidebarCollapsed]="sidebarCollapsed()"
    ></app-footer>

    <!-- Mobile Bottom Tab Bar -->
    @if (isMobile()) {
      <div class="fixed bottom-0 left-0 right-0 z-60 bg-background border-t border-border shadow-lg">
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
        ></app-tab-bar>
      </div>
    }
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
  readonly registry = inject(ModuleRegistryService);
  private readonly authService = inject(AuthService);
  private readonly responsiveService = inject(ResponsiveService);

  // Icons
  readonly BetweenHorizontalStart = ArrowLeftToLine;
  readonly ChevronRightIcon = ArrowRightToLine;

  // State
  readonly sidebarCollapsed = signal(false);
  readonly sidebarPinned = signal(false);
  readonly quickAccessStyle = signal<'grid' | 'list'>('grid');
  readonly menuBehavior = signal<'collapsible' | 'always-open'>('always-open');
  readonly showRecentlyVisited = signal(false);

  private prevMobile = false;

  // Computed — treat both mobile & tablet as "small screen" for overlay sidebar
  readonly isMobile = computed(() => this.responsiveService.isMobile() || this.responsiveService.isTablet());
  readonly effectiveTheme = computed(() => this.themeService.effectiveMode());

  // Constants
  // Constants tailored to the Bangladeshi RMG & Export context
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
    {
      id: 4,
      orderId: 'PO-2024-1901',
      title: 'Chattogram Port Customs Block – Raw Fabric Yarn Release',
      priority: 'high',
      status: 'active',
      department: 'Commercial / Logistics',
      lastUpdate: '5m ago',
      unread: true,
      comments: [
        { id: 1, author: 'Commercial Manager', role: 'user', content: 'Imported 100% Organic Cotton Yarn container stuck at Chittagong Port due to HS Code mismatch on Bill of Lading.', timestamp: '10:12 AM' },
        { id: 2, author: 'System', role: 'system', content: 'Alert: Line 04 Cutting section will face material starvation within 12 hours.', timestamp: '10:15 AM' },
        { id: 3, author: 'C&F Agent', role: 'user', content: 'Submitted amendment application to Customs Authority. Expecting clearance by tomorrow noon.', timestamp: '11:02 AM' },
      ]
    },
    {
      id: 5,
      orderId: 'PO-2024-1888',
      title: 'Enzyme Wash Damage – Knit Fabric GSM Drop',
      priority: 'high',
      status: 'active',
      department: 'Washing Plant',
      lastUpdate: '32m ago',
      unread: true,
      comments: [
        { id: 1, author: 'Washing In-charge', role: 'user', content: 'Post-enzyme wash inspection showed heavy hairiness and a fabric strength drop. Target GSM was 180, dropped to 155.', timestamp: '08:45 AM' },
        { id: 2, author: 'System', role: 'system', content: 'Order PO-2024-1888 placed ON HOLD. Sewing Line 12 stopped.', timestamp: '08:46 AM' },
        { id: 3, author: 'Merchandiser', role: 'user', content: 'Informed buying house tech team. Sent swatches via courier for emergency tolerance approval.', timestamp: '10:30 AM' },
      ]
    },
    {
      id: 6,
      orderId: 'PO-2024-1915',
      title: 'Line Balancing Failure – Sewing Reject Rate Spike',
      priority: 'medium',
      status: 'active',
      department: 'Production IE',
      lastUpdate: '2h ago',
      unread: false,
      comments: [
        { id: 1, author: 'Floor QA', role: 'user', content: 'Puckering issue found at the armhole attachment stage on Floor 2, Line 7. Reject rate spiked to 8.5% over the past 2 hours.', timestamp: '09:00 AM' },
        { id: 2, author: 'IE Engineer', role: 'user', content: 'Machine feed dog and tension adjusted. Operator given direct cross-training on handling thin viscose single jersey.', timestamp: '11:15 AM' },
      ]
    },
    {
      id: 7,
      orderId: 'PO-2024-1811',
      title: 'BGMEA Utilization Declaration (UD) Amendment Approved',
      priority: 'low',
      status: 'resolved',
      department: 'Commercial',
      lastUpdate: '1d ago',
      unread: false,
      comments: [
        { id: 1, author: 'Commercial Executive', role: 'user', content: 'UD amendment for additional 5% wastage allowance tracking has been approved by BGMEA.', timestamp: 'Yesterday, 03:40 PM' },
        { id: 2, author: 'System', role: 'system', content: 'System updated with new yarn weight allowance limits. Auto-costing reconciled.', timestamp: 'Yesterday, 03:42 PM' },
      ]
    },
    {
      id: 8,
      orderId: 'PO-2024-1940',
      title: 'Gas Pressure Drop – Boiler Tripped Stenter Machine',
      priority: 'high',
      status: 'active',
      department: 'Maintenance / Utilities',
      lastUpdate: '15m ago',
      unread: true,
      comments: [
        { id: 1, author: 'Plant Engineer', role: 'user', content: 'TITAS gas supply line pressure dropped below 2 PSI. Boiler pressure critically low, stenter and finishing lines are currently non-operational.', timestamp: '12:50 PM' },
        { id: 2, author: 'Production Director', role: 'user', content: 'Switching to Diesel generator backup for critical lines. Re-routing finishing line shifts to night-time operation.', timestamp: '01:05 PM' },
      ]
    }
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

  // getSidebarClass(): string {
  //   if (this.isMobile()) {
  //     // Mobile: fixed full-screen overlay, hidden when collapsed
  //     return this.sidebarCollapsed()
  //       ? 'fixed inset-0 z-[70] bg-background shadow-2xl transition-transform duration-300 ease-in-out -translate-x-full pointer-events-none'
  //       : 'fixed inset-0 z-[70] bg-background shadow-2xl transition-transform duration-300 ease-in-out translate-x-0';
  //   }
  //   // Desktop: static in flex flow, relative for toggle button positioning
  //   return 'relative';
  // }

  getSidebarClass(): string {
    if (this.isMobile()) {
      // Mobile: fixed full-screen overlay, hidden when collapsed
      return this.sidebarCollapsed()
        ? 'fixed inset-0 z-[70] bg-background shadow-2xl transition-transform duration-300 ease-in-out -translate-x-full pointer-events-none'
        : 'fixed inset-0 z-[70] bg-background shadow-2xl transition-transform duration-300 ease-in-out translate-x-0';
    }

    // Desktop: Elevate the z-index to [60] so the toggle button sits ABOVE the header (z-50)
    return 'relative z-[60] shrink-0';
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update(v => !v);
  }

  handlePinChange(pinned: boolean): void {
    this.sidebarPinned.set(pinned);
    if (pinned && !this.isMobile()) {
      this.sidebarCollapsed.set(false);
    }
  }

  handleModuleChange(moduleId: ModuleId): void {
    this.registry.setActiveModule(moduleId);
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
