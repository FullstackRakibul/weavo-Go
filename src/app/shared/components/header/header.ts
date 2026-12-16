import {
  Component, ElementRef, HostListener, ChangeDetectionStrategy,
  signal, inject, output, input, effect, computed, viewChild,
} from '@angular/core';
import { LucideAngularModule, Bell, BookOpen, Grip, Home, Menu, MessageCircleMore, Sparkles } from 'lucide-angular';
import { GlobalSearchComponent } from './global-search.component';
import { NotificationsPanelComponent } from './notifications-panel.component';
import { MessagesPanelComponent } from './messages-panel.component';
import { ProfilePanelComponent } from './profile-panel.component';
import { IssueTopic, UserProfile, AppNotification, Announcement } from './types';
import { ThemeService, ThemeMode } from '../../../core/services/theme.service';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { ModuleLauncherComponent } from './module-launcher.component';
import { ModuleId, Tab } from '../../../core/models/module.model';
import { HelpResourcesPanelComponent } from './help-resources-panel.component';
import { AuthService } from '../../../core/auth/services/auth.service';
import { AskAIPanelComponent } from './ask-ai-panel.component';
import { MOCK_USER } from '../../mocks/user.mock';

/**
 * Top bar. Left: menu button (sidebar closed only), then the open module.
 * Right: search, Ask AI, Help, Resolution Board, Notifications, All modules, avatar.
 * The panels themselves are separate components and keep their own design.
 */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    LucideAngularModule,
    GlobalSearchComponent,
    NotificationsPanelComponent,
    MessagesPanelComponent,
    ProfilePanelComponent,
    ModuleLauncherComponent,
    HelpResourcesPanelComponent,
    AskAIPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="hd shell-scope" [class.hd-closed]="sidebarCollapsed()">
      <!-- ── LEFT: menu button + where you are ── -->
      @if (sidebarCollapsed()) {
        <button
          #menuButton
          type="button"
          class="shell-ib hd-menu"
          aria-label="Open sidebar"
          title="Open sidebar"
          [attr.aria-expanded]="false"
          (click)="toggleSidebar.emit()"
        >
          <lucide-icon [img]="MenuIcon" [size]="16" [strokeWidth]="1.75" />
        </button>
      }

      @let mod = registry.activeModule();
      <div class="hd-where">
        <span class="hd-square shell-solid" aria-hidden="true">
          <lucide-icon [img]="mod?.icon ?? HomeIcon" [size]="14" [strokeWidth]="1.75" />
        </span>
        <b>{{ mod?.label ?? 'Home' }}</b>
        @if (mod?.description) {
          <i>{{ mod?.description }}</i>
        }
      </div>

      <!-- ── RIGHT: actions ── -->
      <div class="hd-actions">
        <app-global-search
          [modules]="modules()"
          (onModuleChange)="moduleChange.emit($event)"
          (onAddTab)="addTab.emit($event)"
        />

        <!-- Ask AI -->
        <div class="hd-slot">
          <button
            type="button"
            class="shell-ib"
            title="Ask AI"
            aria-label="Ask AI"
            [attr.aria-expanded]="showAskAI()"
            (click)="$event.stopPropagation(); togglePanel('askAI')"
          >
            <lucide-icon [img]="SparklesIcon" [size]="16" [strokeWidth]="1.75" />
          </button>
          <app-ask-ai-panel [isOpen]="showAskAI()" (onClose)="showAskAI.set(false)" />
        </div>

        <!-- Help & Resources (button hidden on phones; the profile panel has a Help row) -->
        <div class="hd-slot">
          <button
            type="button"
            class="shell-ib max-md:hidden"
            title="Help & Resources"
            aria-label="Help & Resources"
            [attr.aria-expanded]="showHelp()"
            (click)="$event.stopPropagation(); togglePanel('help')"
          >
            <lucide-icon [img]="BookOpenIcon" [size]="16" [strokeWidth]="1.75" />
          </button>
          <app-help-resources-panel [isOpen]="showHelp()" (onClose)="showHelp.set(false)" />
        </div>

        <!-- Resolution Board / Messages -->
        <div class="hd-slot">
          <button
            type="button"
            class="shell-ib"
            title="Resolution Board"
            [attr.aria-label]="badgeLabel('Resolution Board', unreadIssues(), 'unread')"
            [attr.aria-expanded]="showMessages()"
            (click)="$event.stopPropagation(); togglePanel('messages')"
          >
            <lucide-icon [img]="MessageCircleMoreIcon" [size]="16" [strokeWidth]="1.75" />
            @if (unreadIssues() > 0) {
              <span class="shell-badge" aria-hidden="true">{{ badgeText(unreadIssues()) }}</span>
            }
          </button>
          <app-messages-panel
            [isOpen]="showMessages()"
            [issues]="issues()"
            (onClose)="showMessages.set(false)"
          ></app-messages-panel>
        </div>

        <!-- Notifications -->
        <div class="hd-slot">
          <button
            type="button"
            class="shell-ib"
            title="Notifications"
            [attr.aria-label]="badgeLabel('Notifications', notificationCount(), 'unread')"
            [attr.aria-expanded]="showNotifications()"
            (click)="$event.stopPropagation(); togglePanel('notifications')"
          >
            <lucide-icon [img]="BellIcon" [size]="16" [strokeWidth]="1.75" />
            @if (notificationCount() > 0) {
              <span class="shell-badge" aria-hidden="true">{{ badgeText(notificationCount()) }}</span>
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

        <!-- All modules (phones use the sidebar's module changer instead) -->
        <div class="hd-slot max-md:hidden">
          <button
            type="button"
            class="shell-ib"
            title="All modules"
            aria-label="All modules"
            [attr.aria-expanded]="showModuleLauncher()"
            (click)="$event.stopPropagation(); togglePanel('moduleLauncher')"
          >
            <lucide-icon [img]="GripIcon" [size]="16" [strokeWidth]="1.75" />
          </button>
          <app-module-launcher
            [isOpen]="showModuleLauncher()"
            [activeModule]="activeModuleId()"
            [isAdmin]="true"
            (onClose)="showModuleLauncher.set(false)"
            (onModuleChange)="onModuleChange($event)"
          ></app-module-launcher>
        </div>

        <!-- Profile -->
        <div class="hd-slot">
          <button
            type="button"
            class="hd-avatar"
            [title]="currentUser().name"
            aria-label="Profile"
            [attr.aria-expanded]="showProfile()"
            (click)="$event.stopPropagation(); togglePanel('profile')"
          >
            <img
              [src]="currentUser().image"
              [alt]="currentUser().name"
              onerror="this.src = 'assets/images/user.png'"
            />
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
            (helpOpen)="togglePanel('help')"
          ></app-profile-panel>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .hd {
      position: relative; z-index: 50;
      display: flex; align-items: center; gap: 2px;
      width: 100%; height: 44px; padding: 0 10px 0 16px;
      background: hsl(var(--shell));
    }
    .hd.hd-closed { padding-left: 8px; }
    .hd-menu { margin-right: 10px; background: hsl(var(--shell-active)); color: hsl(var(--foreground)); }

    .hd-where {
      flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px;
      white-space: nowrap; font-size: 13px;
    }
    .hd-square { display: grid; place-items: center; flex: none; width: 24px; height: 24px; border-radius: 7px; }
    .hd-where b { font-size: 14px; font-weight: 600; color: hsl(var(--foreground)); }
    .hd-where i {
      min-width: 0; overflow: hidden; text-overflow: ellipsis;
      font-style: normal; color: hsl(var(--shell-label));
    }
    .hd-where i::before {
      content: ''; display: inline-block; width: 4px; height: 4px; margin-right: 8px;
      border-radius: 50%; background: currentColor; vertical-align: middle;
    }

    .hd-actions { display: flex; align-items: center; gap: 2px; flex: none; }
    .hd-actions app-global-search { margin-right: 6px; }
    .hd-slot { position: relative; display: flex; align-items: center; }

    .hd-avatar {
      width: 28px; height: 28px; margin-left: 6px; flex: none;
      border-radius: 8px; overflow: hidden; cursor: pointer;
      background: hsl(var(--shell-active));
      transition: box-shadow 140ms;
    }
    .hd-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .hd-avatar:hover, .hd-avatar[aria-expanded='true'] { box-shadow: 0 0 0 2px hsl(var(--shell-active)); }

    @media (max-width: 1023px) {
      .hd { height: 52px; padding-left: 8px; }
    }
    @media (max-width: 767px) {
      .hd { gap: 0; padding: 0 8px; }
      .hd-menu { margin-right: 8px; }
      .hd-where i { display: none; }
      .hd-actions { gap: 0; }
      .hd-actions app-global-search { margin-right: 0; }
    }
  `],
})
export class HeaderComponent {
  /** Services */
  readonly authService = inject(AuthService);
  readonly currentUser = computed(() =>
    this.authService.currentUser() || this.getDefaultUser()
  );
  readonly themeService = inject(ThemeService);
  readonly registry = inject(ModuleRegistryService);
  readonly effectiveTheme = computed(() => this.themeService.effectiveMode());

  /**
   * Default user object for unauthenticated state (static mock data)
   */
  private getDefaultUser(): UserProfile {
    return MOCK_USER;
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
  addTab = output<Tab>();
  logout = output<void>();
  themeChange = output<ThemeMode>();
  onPinChange = output<boolean>();
  quickAccessStyleChange = output<'grid' | 'list'>();
  menuBehaviorChange = output<'collapsible' | 'always-open'>();
  showRecentlyVisitedChange = output<void | boolean>();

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
  readonly BookOpenIcon = BookOpen;
  readonly HomeIcon = Home;
  readonly MenuIcon = Menu;
  readonly MessageCircleMoreIcon = MessageCircleMore;
  readonly SparklesIcon = Sparkles;

  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly search = viewChild(GlobalSearchComponent);


  /** Active module from service */
  readonly activeModuleId = this.registry.activeModuleId;

  /** Modules from central service, in the shape the search palette expects */
  readonly modules = computed(() =>
    this.registry.enabledModules().map(m => ({ id: m.id, label: m.label, description: m.description }))
  );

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

  /** Open the search palette (used by the tab strip's + button). */
  openSearch(): void {
    this.search()?.openSearch();
  }

  /** Focus the menu button that reopens the sidebar. */
  focusMenuButton(): void {
    this.menuButton()?.nativeElement.focus();
  }

  badgeText(count: number): string {
    return count > 99 ? '99+' : String(count);
  }

  badgeLabel(name: string, count: number, noun: string): string {
    return count > 0 ? `${name}, ${count} ${noun}` : name;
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
