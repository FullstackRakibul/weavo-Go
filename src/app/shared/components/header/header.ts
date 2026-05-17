import { Component, HostListener, ChangeDetectionStrategy, signal, inject, output, input, effect, computed } from '@angular/core';
import { LucideAngularModule, Star, CircleHelp, Maximize, Minimize, Bell, MessageCircle, ChevronDown, Bookmark, ShieldCheck, Menu, LayoutGrid, Grip, BookOpen, PanelLeftOpen, PanelRightOpen, MessageSquareDot, MessageSquareIcon, MessageCircleMoreIcon } from 'lucide-angular';
import { GlobalSearchComponent } from './global-search.component';
import { NotificationsPanelComponent } from './notifications-panel.component';
import { MessagesPanelComponent } from './messages-panel.component';
import { ProfilePanelComponent } from './profile-panel.component';
import { IssueTopic, UserProfile, AppNotification, Announcement } from './types';
import { ThemeService, ThemeMode } from '../../../core/services/theme.service';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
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

  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="w-full bg-muted h-9 relative z-50">
      <div class="flex items-center h-full">
        <!-- ── LEFT: Brand (mobile: incl. hamburger toggle) ── -->
        <app-header-brand
          [collapsed]="sidebarCollapsed()"
          [pinned]="sidebarPinned()"
          [isMobile]="isMobile()"
          (onToggle)="toggleSidebar.emit()"
        />

        <!-- ── CENTER: Search bar (md+ only) ── -->
        <div class="hidden md:flex flex-1 min-w-0 justify-center items-center px-3">
          <div class="w-full max-w-xl lg:max-w-2xl">
            <app-global-search
              [modules]="modules"
              [variant]="'bar'"
              (onModuleChange)="moduleChange.emit($event)"
              (onAddTab)="addTab.emit($event)"
            />
          </div>
        </div>

        <!-- Mobile spacer — pushes actions to the right when search is hidden -->
        <div class="flex-1 md:hidden"></div>

        <!-- ── RIGHT: Actions (all visible on every viewport) ── -->
        <div class="flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 shrink-0">

          <!-- Search icon trigger (mobile only) -->
          <div class="relative shrink-0 flex md:hidden items-center justify-center h-full">
            <app-global-search
              [modules]="modules"
              [variant]="'icon'"
              (onModuleChange)="moduleChange.emit($event)"
              (onAddTab)="addTab.emit($event)"
            />
          </div>

          <!-- Ask AI -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('askAI')"
              [class]="getAIButtonClass(showAskAI())"
              title="Ask AI"
              aria-label="Ask AI"
            >
              <div class="ai-icon-wrapper" [class.ai-icon-active]="showAskAI()">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16">
                  <defs>
                    <linearGradient id="aiGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#c084fc"/>
                      <stop offset="50%" stop-color="#818cf8"/>
                      <stop offset="100%" stop-color="#22d3ee"/>
                    </linearGradient>
                  </defs>
                  <path class="ai-star ai-star-lg" fill="url(#aiGrad)" d="M15 1 Q15 11 23 11 Q15 11 15 21 Q15 11 7 11 Q15 11 15 1Z"/>
                  <path class="ai-star ai-star-md" fill="url(#aiGrad)" d="M7 13 Q7 18 12 18 Q7 18 7 23 Q7 18 2 18 Q7 18 7 13Z"/>
                  <path class="ai-star ai-star-sm" fill="url(#aiGrad)" d="M4.5 7 Q4.5 9 6.5 9 Q4.5 9 4.5 11 Q4.5 9 2.5 9 Q4.5 9 4.5 7Z"/>
                </svg>
              </div>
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
              [class]="getActionButtonClass(showHelp())"
              title="Help & Resources"
              aria-label="Help & Resources"
            >
              <lucide-icon [img]="BookOpenIcon" [size]="14" [strokeWidth]="2"></lucide-icon>
            </button>
            <app-help-resources-panel
              [isOpen]="showHelp()"
              (onClose)="showHelp.set(false)"
            />
          </div>

          <!-- Resolution Board / Messages -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('messages')"
              [class]="getActionButtonClass(showMessages())"
              title="Resolution Board"
              aria-label="Resolution Board"
            >
              <lucide-icon [img]="MessageCircleMoreIcon" [size]="14"  [strokeWidth]="2"></lucide-icon>
              @if (unreadIssues() > 0) {
                <span
                  class="absolute flex items-center justify-center bg-red-600 text-white rounded-full pointer-events-none"
                  [style.top.px]="-4"
                  [style.right.px]="-4"
                  [style.minWidth.px]="13"
                  [style.height.px]="13"
                  [style.fontSize.px]="8"
                  [style.fontWeight]="600"
                  [style.letterSpacing]="'-0.02em'"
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
              [class]="getActionButtonClass(showNotifications())"
              title="Notifications"
              aria-label="Notifications"
            >
              <lucide-icon [img]="BellIcon" [size]="14" [strokeWidth]="2"></lucide-icon>
              @if (notificationCount() > 0) {
                <span
                  class="absolute flex items-center justify-center bg-red-600 text-white rounded-full pointer-events-none"
                  [style.top.px]="-4"
                  [style.right.px]="-4"
                  [style.minWidth.px]="13"
                  [style.height.px]="13"
                  [style.fontSize.px]="8"
                  [style.fontWeight]="600"
                  [style.letterSpacing]="'-0.02em'"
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
              [class]="getActionButtonClass(showModuleLauncher())"
              title="Weavo Modules"
              aria-label="Weavo Modules"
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

          <!-- Divider before profile (hidden on mobile) -->
          <div class="h-5 w-px bg-border mx-0.5 hidden sm:block"></div>

          <!-- Profile -->
          <div class="relative shrink-0 flex items-center justify-center h-full">
            <button
              (click)="$event.stopPropagation(); togglePanel('profile')"
              [class]="'flex items-center gap-2 rounded-full overflow-visible transition-all duration-200 cursor-pointer ' + (showProfile() ? 'opacity-80' : 'hover:opacity-90 hover:scale-105 active:scale-95')"
              [title]="currentUser().name"
              aria-label="Profile"
            >
              <div
                [class]="'w-7 h-7 rounded-full overflow-hidden border shrink-0 transition-all duration-200 ' + (showProfile() ? 'ring-2 ring-foreground/15 border-foreground/20' : 'border-border hover:border-foreground/20')"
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
  styles: [`
    .ai-icon-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      filter: drop-shadow(0 0 2px rgba(168, 130, 255, 0.4));
      transition: filter 0.3s ease, transform 0.3s ease;
    }
    .ai-icon-wrapper:hover {
      filter: drop-shadow(0 0 5px rgba(168, 130, 255, 0.7)) drop-shadow(0 0 10px rgba(34, 211, 238, 0.4));
      transform: scale(1.12);
    }
    .ai-icon-active {
      filter: drop-shadow(0 0 5px rgba(168, 130, 255, 0.8)) drop-shadow(0 0 12px rgba(34, 211, 238, 0.5));
      animation: aiGlow 2.5s ease-in-out infinite;
    }

    /* Individual star twinkle animations */
    .ai-star {
      transform-origin: center;
    }
    .ai-star-lg {
      animation: twinkleLg 3s ease-in-out infinite;
    }
    .ai-star-md {
      animation: twinkleMd 2.4s ease-in-out 0.6s infinite;
    }
    .ai-star-sm {
      animation: twinkleSm 2s ease-in-out 1.2s infinite;
    }

    @keyframes twinkleLg {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.85; transform: scale(0.92); }
    }
    @keyframes twinkleMd {
      0%, 100% { opacity: 0.9; transform: scale(1); }
      50% { opacity: 0.6; transform: scale(0.8); }
    }
    @keyframes twinkleSm {
      0%, 100% { opacity: 0.85; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.6); }
    }
    @keyframes aiGlow {
      0%, 100% {
        filter: drop-shadow(0 0 4px rgba(168, 130, 255, 0.6)) drop-shadow(0 0 8px rgba(34, 211, 238, 0.3));
      }
      50% {
        filter: drop-shadow(0 0 8px rgba(168, 130, 255, 0.95)) drop-shadow(0 0 16px rgba(34, 211, 238, 0.6));
        transform: scale(1.08);
      }
    }
  `]
})
export class HeaderComponent {
  /** Services */
  readonly authService = inject(AuthService);
  readonly currentUser = computed(() =>
    this.authService.currentUser() || this.getDefaultUser()
  );
  readonly themeService = inject(ThemeService);
  readonly registry = inject(ModuleRegistryService);
  readonly tabService = inject(TabService);
  readonly pageHeaderService = inject(PageHeaderService);
  readonly effectiveTheme = computed(() => this.themeService.effectiveMode());
  MessageCircleMoreIcon = MessageCircleMoreIcon;

  /**
   * Default user object for unauthenticated state
   */
  private getDefaultUser(): UserProfile {
    return {
      name: 'Guest',
      email: '',
      role: 'USER',
      roles: [],
      units: [],
      directPermissions: [],
      jobTitle: '',
      image: 'assets/images/user.png',
      employeeId: '',
    };
  }

  // Inputs
  sidebarCollapsed = input.required<boolean>();
  sidebarPinned = input.required<boolean>();
  issues = input.required<IssueTopic[]>();
  isMobile = input<boolean>(false);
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


  /** Active module from service */
  readonly activeModuleId = this.registry.activeModuleId;

  /** Modules from central service */
  get modules() {
    return this.registry.enabledModules().map(m => ({ id: m.id, label: m.label, description: m.description }));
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
    this.registry.setActiveModule(id);
    this.moduleChange.emit(id);
  }

  /**
   * Unified compact action-row button (search trigger, help, messages,
   * notifications, module launcher). Mobile keeps the same 28px footprint
   * to preserve the dense h-9 header — tighter padding instead of stacking.
   */
  getActionButtonClass(isActive: boolean): string {
    return `relative w-7 h-7 flex items-center justify-center rounded-full border transition-all duration-200 ease-out cursor-pointer ${isActive
      ? 'bg-muted border-foreground/15 text-foreground shadow-inner'
      : 'bg-background border-border text-muted-foreground shadow-sm hover:text-foreground hover:bg-muted/60 hover:border-foreground/20 hover:scale-105 active:scale-95'
      }`;
  }

  /** Kept for backward compatibility with any external caller. */
  getButtonClass(isActive: boolean): string {
    return this.getActionButtonClass(isActive);
  }

  getAIButtonClass(isActive: boolean): string {
    return `relative w-7 h-7 flex items-center justify-center rounded-full border transition-all duration-200 ease-out cursor-pointer ${isActive
      ? 'bg-purple-500/10 border-purple-400/40 text-foreground'
      : 'bg-background border-purple-400/40 shadow-sm hover:bg-purple-500/10 hover:border-purple-400/40 hover:scale-105 active:scale-95'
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
