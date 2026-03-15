import { Component, HostListener, ChangeDetectionStrategy, signal, inject, output, input, effect, computed } from '@angular/core';
import { LucideAngularModule, Star, CircleHelp, Maximize, Minimize, Bell, MessageCircle, ChevronDown, Bookmark, ShieldCheck, Menu, LayoutGrid, Grip, BookOpen, PanelLeftOpen, PanelRightOpen, MessageSquareDot, Sparkles } from 'lucide-angular';
import { GlobalSearchComponent } from './global-search.component';
import { NotificationsPanelComponent } from './notifications-panel.component';
import { MessagesPanelComponent } from './messages-panel.component';
import { ProfilePanelComponent } from './profile-panel.component';
import { IssueTopic, UserProfile, AppNotification, Announcement } from './types';
import { ThemeService, ThemeMode } from '../../../core/services/theme.service';
import { ModuleService } from '../../../core/services/module.service';
import { ModuleLauncherComponent } from './module-launcher.component';
import { ModuleId } from '../../../core/models/module.model';
import { HelpResourcesPanelComponent } from './help-resources-panel.component';
import { CommonModule } from '@angular/common';
import { TabService } from '../../../core/services/tab.service';
import { PageHeaderService } from '../../../core/services/page-header.service';
import { AuthService } from '../../../core/auth/services/auth.service';
import { AskAIPanelComponent } from './ask-ai-panel.component';
import { HeaderBrandComponent } from './header-brand.component';
import { TabBarComponent } from "../tab-bar/tab-bar.component";

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    GlobalSearchComponent,
    NotificationsPanelComponent,
    MessagesPanelComponent,
    ProfilePanelComponent,
    ModuleLauncherComponent,
    HelpResourcesPanelComponent,
    AskAIPanelComponent,
    HeaderBrandComponent,
    TabBarComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="w-full bg-secondary h-10 relative z-50">
      <div class="flex items-center h-full">
        <!-- Brand Section -->
        <app-header-brand
          [collapsed]="sidebarCollapsed()"
          [pinned]="sidebarPinned()"
          (onToggle)="toggleSidebar.emit()"
        />

        <!-- TabBar Section -->
        <div class="flex-1 h-full min-w-0 overflow-visible">
          <app-tab-bar
            [tabs]="tabService.tabs()"
            [activeTabId]="tabService.activeTabId()"
            [effectiveTheme]="effectiveTheme()"
            [isFooter]="false"
            [transparent]="true"
            [showHomeFixed]="true"
            [idPrefix]="'header-'"
            (tabChange)="tabService.setActiveTab($event)"
            (tabClose)="tabService.closeTab($event)"
            (closeAllTabs)="tabService.closeAllTabs()"
          />
        </div>

        <!-- Actions Section -->
        <div class="flex items-center gap-1 sm:gap-2 px-2.5 shrink-0">
          <!-- Search Bar -->
          <div class="hidden md:flex items-center max-w-md">
            <app-global-search
              [modules]="modules"
              [variant]="'bar'"
              (onModuleChange)="moduleChange.emit($event)"
              (onAddTab)="addTab.emit($event)"
            />
          </div>

          <!-- Ask AI -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('askAI')"
              [class]="getButtonClass(showAskAI())"
              title="Ask AI"
            >
              <lucide-icon [img]="SparklesIcon" [size]="14" [strokeWidth]="2"></lucide-icon>
            </button>
            <app-ask-ai-panel
              [isOpen]="showAskAI()"
              (onClose)="showAskAI.set(false)"
            />
          </div>

          <!-- Help & Resources -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('help')"
              [class]="getButtonClass(showHelp())"
              title="Help & Resources"
            >
              <lucide-icon [img]="BookOpenIcon" [size]="14" [strokeWidth]="2"></lucide-icon>
            </button>
            <app-help-resources-panel
              [isOpen]="showHelp()"
              (onClose)="showHelp.set(false)"
            />
          </div>

          <!-- Chat / Messages -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('messages')"
              [class]="getButtonClass(showMessages())"
              title="Resolution Board"
            >
              <lucide-icon [img]="MessageSquareDotIcon" [size]="14" [strokeWidth]="2"></lucide-icon>
              @if (unreadIssues() > 0) {
                <span
                  class="absolute flex items-center justify-center bg-red-600 text-white rounded-full border-2 border-secondary pointer-events-none"
                  [style.top.px]="-5"
                  [style.right.px]="-7"
                  [style.minWidth.px]="18"
                  [style.height.px]="15"
                  [style.paddingLeft.px]="3"
                  [style.paddingRight.px]="3"
                  [style.fontSize.px]="9"
                  [style.fontWeight]="700"
                  [style.letterSpacing]="'-0.03em'"
                  [style.lineHeight]="1"
                >
                  {{ unreadIssues() > 99 ? '99+' : unreadIssues() }}
                </span>
              }
            </button>
            <app-messages-panel
              [isOpen]="showMessages()"
              [issues]="issues()"
              (onClose)="showMessages.set(false)"
            ></app-messages-panel>
          </div>

          <!-- Notifications -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('notifications')"
              [class]="getButtonClass(showNotifications())"
              title="Notifications"
            >
              <lucide-icon [img]="BellIcon" [size]="14" [strokeWidth]="2"></lucide-icon>
              @if (notificationCount() > 0) {
                <span
                  class="absolute flex items-center justify-center bg-red-600 text-white rounded-full border-2 border-secondary pointer-events-none"
                  [style.top.px]="-5"
                  [style.right.px]="-7"
                  [style.minWidth.px]="18"
                  [style.height.px]="15"
                  [style.paddingLeft.px]="3"
                  [style.paddingRight.px]="3"
                  [style.fontSize.px]="9"
                  [style.fontWeight]="700"
                  [style.letterSpacing]="'-0.03em'"
                  [style.lineHeight]="1"
                >
                  {{ notificationCount() > 99 ? '99+' : notificationCount() }}
                </span>
              }
            </button>
            <app-notifications-panel
              [isOpen]="showNotifications()"
              [notifications]="notifications"
              [announcements]="announcements"
              (onClose)="showNotifications.set(false)"
              (onUnreadCountChange)="notificationCount.set($event)"
            ></app-notifications-panel>
          </div>

          <!-- Module Launcher -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('moduleLauncher')"
              [class]="getButtonClass(showModuleLauncher())"
              title="Weavo Modules"
            >
              <lucide-icon [img]="GripIcon" [size]="14" [strokeWidth]="2"></lucide-icon>
            </button>
            <app-module-launcher
              [isOpen]="showModuleLauncher()"
              (onClose)="showModuleLauncher.set(false)"
              [activeModule]="activeModuleId()"
              (onModuleChange)="onModuleChange($event)"
              [isAdmin]="true"
            ></app-module-launcher>
          </div>

          <!-- Divider before profile -->
          <div class="h-5 w-px bg-border mx-0.5"></div>

          <!-- Profile -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('profile')"
              [class]="'flex items-center gap-2 rounded-full overflow-visible transition-all duration-150 cursor-pointer ' + (showProfile() ? 'opacity-80' : 'hover:opacity-90')"
              [title]="currentUser().name"
            >
              <div
                [class]="'w-7 h-7 rounded-full overflow-hidden border shrink-0 transition-all duration-150 ' + (showProfile() ? 'ring-2 ring-foreground/15 border-foreground/20' : 'border-border hover:border-foreground/20')"
              >
                <img
                  [src]="currentUser().image"
                  [alt]="currentUser().name"
                  class="w-full h-full object-cover"
                  onerror="this.src = 'assets/images/user.png'"
                />
              </div>
            </button>
            <app-profile-panel
              [isOpen]="showProfile()"
              [user]="currentUser()"
              [theme]="effectiveTheme()"
              [sidebarPinned]="sidebarPinned()"
              [quickAccessStyle]="quickAccessStyle()"
              [menuBehavior]="menuBehavior()"
              [showRecentlyVisited]="showRecentlyVisited()"
              (close)="showProfile.set(false)"
              (logout)="logout.emit()"
              (themeChange)="themeChange.emit($event)"
              (pinChange)="onPinChange.emit($event)"
              (quickAccessStyleChange)="quickAccessStyleChange.emit($event)"
              (menuBehaviorChange)="menuBehaviorChange.emit($event)"
              (showRecentlyVisitedChange)="showRecentlyVisitedChange.emit($event)"
            ></app-profile-panel>
          </div>
        </div>
      </div>
    </header>
  `,
  styles: []
})
export class HeaderComponent {
  /** Services */
  readonly authService = inject(AuthService);
  readonly currentUser = this.authService.currentUser;
  readonly themeService = inject(ThemeService);
  readonly moduleService = inject(ModuleService);
  readonly tabService = inject(TabService);
  readonly pageHeaderService = inject(PageHeaderService);
  readonly effectiveTheme = computed(() => this.themeService.effectiveMode());

  // Inputs
  sidebarCollapsed = input.required<boolean>();
  sidebarPinned = input.required<boolean>();
  issues = input.required<IssueTopic[]>();
  quickAccessStyle = input<'grid' | 'list'>();
  menuBehavior = input<'collapsible' | 'always-open'>();
  showRecentlyVisited = input<boolean>();

  // Outputs
  toggleSidebar = output<void>();
  moduleChange = output<ModuleId>();
  addTab = output<any>();
  logout = output<void>();
  themeChange = output<ThemeMode>();
  onPinChange = output<boolean>();
  quickAccessStyleChange = output<'grid' | 'list'>();
  menuBehaviorChange = output<'collapsible' | 'always-open'>();
  showRecentlyVisitedChange = output<any>();

  /** Panel open states */
  readonly showModuleLauncher = signal(false);
  readonly showProfile = signal(false);
  readonly showNotifications = signal(false);
  readonly showMessages = signal(false);
  readonly showHelp = signal(false);
  readonly showAskAI = signal(false);

  /** Misc state */
  readonly notificationCount = signal(100);
  readonly unreadIssues = signal(0);

  /** Icon references */
  readonly GripIcon = Grip;
  readonly BellIcon = Bell;
  readonly MessageSquareDotIcon = MessageSquareDot;
  readonly BookOpenIcon = BookOpen;
  readonly SparklesIcon = Sparkles;

  /** Active module from service */
  readonly activeModuleId = this.moduleService.activeModuleId;

  /** Modules from central service */
  get modules() {
    return this.moduleService.modules().map(m => ({ id: m.id, label: m.label, description: m.description }));
  }

  /** Data */
  readonly notifications: AppNotification[] = [
    { id: 1, title: 'LC Amendment Approval Required', description: 'LC-2024-0892 for Buyer H&M needs amendment approval. Value increased by $12,500.', time: '5m ago', timestamp: Date.now() - 300000, read: false, pinned: false, archived: false, type: 'approval', category: 'finance', actionable: true, actionTaken: null, source: 'Commercial Dept' },
    { id: 2, title: 'Fabric Inspection Failed – Lot #FBR-4421', description: 'GSM deviation detected: Expected 180 GSM, Actual 172 GSM. Lot quarantined.', time: '18m ago', timestamp: Date.now() - 1080000, read: false, pinned: true, archived: false, type: 'error', category: 'quality', actionable: false, source: 'QC Lab' },
    { id: 3, title: 'Overtime Approval Pending', description: '12 employees in Sewing Line-4 have requested OT for Saturday shift coverage.', time: '45m ago', timestamp: Date.now() - 2700000, read: false, pinned: false, archived: false, type: 'approval', category: 'hr', actionable: true, actionTaken: null, source: 'HR Module' },
    { id: 4, title: 'Shipment ETD Updated', description: 'Container MSKU-7234561 rescheduled. New ETD: Feb 28. Buyer: Primark, PO: PM-2024-1102.', time: '2h ago', timestamp: Date.now() - 7200000, read: true, pinned: false, archived: false, type: 'warning', category: 'shipping', source: 'Logistics' },
    { id: 5, title: 'Yarn Stock Below Reorder Level', description: '20/1 Combed Cotton yarn at 340 kg. Reorder point: 500 kg. Lead time: 12 days.', time: '3h ago', timestamp: Date.now() - 10800000, read: true, pinned: false, archived: false, type: 'warning', category: 'inventory', source: 'Store' },
    { id: 6, title: 'Payroll Processing Completed', description: 'February 2024 payroll for 1,247 employees processed. Total disbursed: ৳18.2M.', time: 'Yesterday', timestamp: Date.now() - 86400000, read: true, pinned: false, archived: false, type: 'success', category: 'finance', source: 'Payroll Module' },
  ];

  readonly announcements: Announcement[] = [
    { id: 1, title: 'Annual Maintenance Shutdown', content: 'Factory maintenance scheduled for March 15-17. All production lines will be halted.', date: 'Feb 20', author: 'Operations Director', type: 'alert', priority: 'high' },
    { id: 2, title: 'New ERP Module Launch', content: 'The Merchandising module goes live on March 1st. Training sessions available next week.', date: 'Feb 18', author: 'IT Department', type: 'general', priority: 'normal' },
  ];

  constructor() {
    // Update unread issues count when issues change
    effect(() => {
      const issues = this.issues();
      this.unreadIssues.set(issues.filter(i => i.unread).length);
    });
  }

  onModuleChange(id: ModuleId): void {
    this.moduleService.setActiveModule(id);
    this.moduleChange.emit(id);
  }

  getButtonClass(isActive: boolean): string {
    return `relative w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center rounded-full border transition-all duration-150 cursor-pointer ${isActive
      ? 'bg-muted border-foreground/20 text-foreground'
      : 'bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 hover:border-foreground/15'
      }`;
  }

  /** Close all panels, optionally excluding one */
  private closeAll(except?: string) {
    if (except !== 'help') this.showHelp.set(false);
    if (except !== 'notifications') this.showNotifications.set(false);
    if (except !== 'messages') this.showMessages.set(false);
    if (except !== 'profile') this.showProfile.set(false);
    if (except !== 'moduleLauncher') this.showModuleLauncher.set(false);
    if (except !== 'askAI') this.showAskAI.set(false);
  }

  togglePanel(panel: string) {
    const map: Record<string, ReturnType<typeof signal<boolean>>> = {
      help: this.showHelp,
      notifications: this.showNotifications,
      messages: this.showMessages,
      profile: this.showProfile,
      moduleLauncher: this.showModuleLauncher,
      askAI: this.showAskAI,
    };
    const current = map[panel]?.();
    this.closeAll(panel);
    map[panel]?.set(!current);
  }

  /** Close dropdowns when clicking outside the header */
  @HostListener('document:click', ['$event'])
  handleDocumentClick(event: MouseEvent) {
    const el = event.target as HTMLElement;
    if (!el.closest('app-header')) {
      this.closeAll();
    }
  }
}