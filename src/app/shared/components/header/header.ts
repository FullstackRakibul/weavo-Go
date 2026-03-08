import { Component, HostListener, ChangeDetectionStrategy, signal, inject, Output, EventEmitter, Input } from '@angular/core';
import { LucideAngularModule, Star, CircleHelp, Maximize, Minimize, Bell, MessageCircle, ChevronDown, Bookmark, ShieldCheck, Menu, LayoutGrid, Grip, BookOpen, PanelLeftOpen, PanelRightOpen } from 'lucide-angular';
import { GlobalSearchComponent } from './global-search.component';
import { NotificationsPanelComponent } from './notifications-panel.component';
import { MessagesPanelComponent } from './messages-panel.component';
import { ProfilePanelComponent } from './profile-panel.component';
import { AppNotification, Announcement, IssueTopic, FavoritePage, UserProfile, Module } from './types';
import { ThemeService } from '../../../core/services/theme.service';
import { ThemeMode } from '../../../core/models/theme.model';
import { ModuleService } from '../../../core/services/module.service';
import { TabBarComponent } from "../tab-bar/tab-bar.component";
import { ModuleLauncherComponent } from './module-launcher.component';
import { ModuleId } from '../../../core/models/module.model';
import { HelpResourcesPanelComponent } from "./help-resources-panel.component";
import { MenuItemComponent } from './menu-item.component';
import { CommonModule } from '@angular/common';
import { TabService } from '../../../core/services/tab.service';
import { PageHeaderService } from '../../../core/services/page-header.service';
import { AuthService } from '../../../core/auth/services/auth.service';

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
    TabBarComponent,
    ModuleLauncherComponent,
    HelpResourcesPanelComponent
  ],
  templateUrl: './header.html',
  styleUrl: './header.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {

  constructor() { }
  // TODO: Add showModules signal and ModulesPanelComponent when ready
  // readonly showModules = signal(false);

  @Input() pinned = false;
  @Input() collapsed = false;
  @Input() isMobile = false;
  @Output() onToggle = new EventEmitter<void>();
  /** Sidebar toggle */
  @Output() onSidebarToggle = new EventEmitter<void>();

  readonly showModuleLauncher = signal(false);

  /** Services */
  readonly authService = inject(AuthService);
  readonly currentUser = this.authService.currentUser;





  toggleModuleLauncher(): void {
    this.closeAll('moduleLauncher');
    this.showModuleLauncher.update(v => !v);
  }

  onModuleChange(id: ModuleId): void {
    this.moduleService.setActiveModule(id);
  }


  onToggleSidebar() {
    this.onSidebarToggle.emit();
  }

  /** Services */
  readonly themeService = inject(ThemeService);
  readonly moduleService = inject(ModuleService);
  readonly tabService = inject(TabService);
  readonly pageHeaderService = inject(PageHeaderService);

  /** Icon references */
  readonly StarIcon = Star;
  readonly CircleHelpIcon = CircleHelp;
  readonly MaximizeIcon = Maximize;
  readonly MinimizeIcon = Minimize;
  readonly GripIcon = Grip;
  readonly BellIcon = Bell;
  readonly MessageCircleIcon = MessageCircle;
  readonly ChevronDownIcon = ChevronDown;
  readonly BookmarkIcon = Bookmark;
  readonly ShieldCheckIcon = ShieldCheck;
  readonly MenuIcon = Menu;
  readonly LayoutGridIcon = LayoutGrid;
  readonly BookOpenIcon = BookOpen;
  readonly PanelLeftOpenIcon = PanelLeftOpen;
  readonly PanelRightOpenIcon = PanelRightOpen;


  /** Panel open states */
  readonly showFavorites = signal(false);
  readonly showHelp = signal(false);
  readonly showNotifications = signal(false);
  readonly showMessages = signal(false);
  readonly showProfile = signal(false);

  /** Misc state */
  readonly isFullscreen = signal(false);
  readonly notificationCount = signal(99);
  readonly messageCount = signal(99);

  /** Data */
  // readonly currentUser: UserProfile = {
  //   name: 'Rabbi Admin',
  //   role: 'Super Admin',
  //   roles: ['Super Administrator', 'HR Manager', 'Payroll Approver'],
  //   units: ['Head Office', 'Unit-2 Wash Plant', 'Unit-3 Knitting'],
  //   directPermissions: ['Override Payroll Lock', 'Emergency System Shutdown', 'Audit Log Export', 'Manual Journal Entry'],
  //   jobTitle: 'Chief Technology Officer',
  //   email: 'rabbi.admin@weavogo.com',
  //   image: 'https://media.licdn.com/dms/image/v2/D5603AQG5iTd4ceH4XA/profile-displayphoto-shrink_200_200/profile-displayphoto-shrink_200_200/0/1729789521184?e=1773273600&v=beta&t=sPD8qRGq3vjsoHK0tSkAJWxafIAK8t7VIDNM-K0mP7Q',
  //   employeeId: 'EMP-0001',
  // };

  /** Modules from central service */
  get modules() {
    return this.moduleService.modules().map(m => ({ id: m.id, label: m.label, description: m.description }));
  }

  readonly favorites: FavoritePage[] = [
    { title: 'Employee Dashboard', module: 'hcm', link: '/hcm/dashboard' },
    { title: 'Attendance', module: 'hcm', link: '/hcm/attendance' },
    { title: 'Task Manager', module: 'projects', link: '/projects/tasks' },
  ];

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

  /** Active module from service */
  readonly activeModuleId = this.moduleService.activeModuleId;

  /** Close all panels, optionally excluding one */
  private closeAll(except?: string) {
    if (except !== 'favorites') this.showFavorites.set(false);
    if (except !== 'help') this.showHelp.set(false);
    if (except !== 'notifications') this.showNotifications.set(false);
    if (except !== 'messages') this.showMessages.set(false);
    if (except !== 'profile') this.showProfile.set(false);
    if (except !== 'moduleLauncher') this.showModuleLauncher.set(false);
  }

  togglePanel(panel: string) {
    const map: Record<string, ReturnType<typeof signal<boolean>>> = {
      favorites: this.showFavorites,
      help: this.showHelp,
      notifications: this.showNotifications,
      messages: this.showMessages,
      profile: this.showProfile,
      moduleLauncher: this.showModuleLauncher,
    };
    const current = map[panel]?.();
    this.closeAll(panel);
    map[panel]?.set(!current);
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      this.isFullscreen.set(true);
    } else {
      document.exitFullscreen();
      this.isFullscreen.set(false);
    }
  }

  onThemeChange(mode: ThemeMode) {
    this.themeService.setMode(mode);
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