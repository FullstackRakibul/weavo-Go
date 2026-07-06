import { Component, input, output, signal, computed, inject, ChangeDetectionStrategy, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  LayoutDashboard, Settings, PlusCircle, Command,
  Sun, Moon, Monitor, LogOut, User, BookOpen,
  Sparkles, Building2, KeyRound, ChevronRight, ChevronLeft,
  ArrowLeft, ShieldCheck, Check, Factory, Lock,
  Users, FileText, AlertCircle, Blocks, LayoutGrid, List,
  Mail, IdCard, Briefcase, Activity, Shield, History, X, ChevronDown, ChevronsUpDown,
  Bell
} from 'lucide-angular';
import { MenuItemComponent } from './menu-item.component';
import { UserProfile } from './types';
import { ThemeMode } from '../../../core/models/theme.model';
import { ModuleId } from '../../../core/models/module.model';
import { ModuleRegistryService } from '../../../core/services/module-registry.service';
import { QuickAccessStateService } from '../../../core/services/quick-access-state.service';
import { MOCK_MODULES } from '../../mocks/modules.mock';

@Component({
  selector: 'app-profile-panel',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, MenuItemComponent, forwardRef(() => SectionLabelComponent), forwardRef(() => DividerComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div
        class="
          fixed inset-0 z-100 flex flex-col bg-background/95 backdrop-blur-sm sm:backdrop-blur-none sm:bg-background animate-in fade-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200
          sm:absolute sm:inset-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96 sm:rounded-lg sm:border sm:border-border/60 sm:shadow-2xl sm:origin-top-right max-h-[calc(100vh-2rem)]
        "
      >
        <!-- Mobile Header (visible only on mobile) -->
        <div class="flex items-center justify-between px-4 py-3 border-b border-border/40 sm:hidden">
          <h2 class="text-[16px] text-foreground font-semibold">Profile</h2>
          <button
            (click)="close.emit()"
            class="p-2 rounded-full text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors cursor-pointer"
          >
            <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
          </button>
        </div>

        <!-- Session & Activity Bar - Single Line -->
        <div class="flex items-center justify-between px-3 py-2 bg-muted/10 border-b border-border/30 text-[11px] gap-2">
          <!-- Active Sessions -->
          <div class="flex items-center gap-1.5 text-muted-foreground min-w-0">
            <lucide-icon [img]="ShieldIcon" class="w-3.5 h-3.5 shrink-0 text-foreground/60"></lucide-icon>
            <span class="truncate">
              <span class="text-foreground font-semibold">{{ activeSessions() }}</span> session{{ activeSessions() !== 1 ? 's' : '' }}
            </span>
          </div>

          <!-- Recent Activity -->
          <div class="flex items-center gap-1.5 text-muted-foreground min-w-0">
            <lucide-icon [img]="ActivityIcon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
            <span class="truncate">{{ lastActivity() }}</span>
          </div>

          <!-- Logout Button -->
          <button
            (click)="logout.emit()"
            class="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 border border-border/40 hover:border-red-300 dark:hover:border-red-800/50 transition-all shadow-sm hover:shadow group shrink-0 font-medium cursor-pointer"
            title="Log Out"
          >
            <lucide-icon [img]="LogOutIcon" class="w-3 h-3 group-hover:scale-110 transition-transform"></lucide-icon>
            <span>Logout</span>
          </button>
        </div>

        <!-- User Identity Header -->
        <div class="relative">
          <div class="p-3.5 border-b border-border/40 bg-muted/20">
            <div class="flex items-start gap-3">

              <!-- Profile Picture + ID Badge -->
              <div class="shrink-0 flex flex-col items-center gap-2">
                <div class="w-16 h-16 rounded-md overflow-hidden ring-2 ring-border/40 shadow-sm bg-muted flex items-center justify-center">
                  @if (user().image) {
                    <img
                      [src]="user().image"
                      [alt]="user().name"
                      class="w-full h-full object-cover"
                      onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'"
                    />
                    <span class="text-xl font-bold text-muted-foreground hidden items-center justify-center w-full h-full">{{ user().name.charAt(0) }}</span>
                  } @else {
                    <span class="text-xl font-bold text-muted-foreground">{{ user().name.charAt(0) }}</span>
                  }
                </div>
                <div class="flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted border border-border/50">
                  <lucide-icon [img]="IdCardIcon" class="w-3 h-3 text-foreground/60 shrink-0"></lucide-icon>
                  <span class="text-[10px] text-foreground tracking-wide font-bold">{{ user().employeeId }}</span>
                </div>
              </div>

              <!-- User Details - Compact Layout -->
              <div class="flex-1 min-w-0 pt-0.5">
                <h3 class="text-[15px] text-foreground leading-tight mb-1.5 font-bold">{{ user().name }}</h3>

                <!-- Job Title & Role Row -->
                @if (user().jobTitle || user().role) {
                  <div class="flex items-center gap-1 text-[12px] text-foreground/80 mb-1.5 flex-wrap">
                    <lucide-icon [img]="BriefcaseIcon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
                    @if (user().jobTitle) {
                      <span class="leading-tight font-medium">{{ user().jobTitle }}</span>
                    }
                    @if (!hasMultipleRoles() && user().role) {
                      <span class="leading-tight">({{ user().role }})</span>
                    }
                  </div>
                }

                <!-- Email Row -->
                <div class="flex items-center gap-1.5 text-[11px] text-foreground/80 mb-2">
                  <lucide-icon [img]="MailIcon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
                  <span class="leading-tight truncate">{{ user().email }}</span>
                </div>

                <!-- Multiple Role Badge -->
                @if (hasMultipleRoles()) {
                  <button
                    (click)="showAuthModal.set(true); close.emit()"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] text-foreground bg-muted hover:bg-muted/80 border border-border/50 transition-all shadow-sm hover:shadow group whitespace-nowrap font-semibold cursor-pointer"
                  >
                    <lucide-icon [img]="ShieldCheckIcon" class="w-3.5 h-3.5 shrink-0"></lucide-icon>
                    <span class="leading-tight">Multiple Role Authorization</span>
                    <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3 opacity-60 group-hover:translate-x-0.5 transition-transform shrink-0"></lucide-icon>
                  </button>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Menu Content -->
        <div class="py-1.5 flex-1 overflow-y-auto custom-scrollbar sm:max-h-[calc(100vh-320px)]">

          <!-- Section: Modules (explicit module switch buttons) -->
          <!-- <app-section-label label="Modules" />
          <div class="px-3 pb-1 grid grid-cols-3 gap-1.5" role="group" aria-label="Switch module">
            @for (module of mockModules; track module.id) {
              @let isActiveModule = activeModuleId() === module.id;
              <button
                (click)="selectModule(module.id)"
                [attr.aria-pressed]="isActiveModule"
                [attr.title]="module.description"
                [class]="'flex flex-col items-center gap-1 px-2 py-2 rounded-md border transition-all cursor-pointer min-h-11 sm:min-h-9 ' +
                  (isActiveModule
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                    : 'bg-card text-foreground border-border hover:border-foreground/30 hover:bg-muted/40')"
              >
                <lucide-icon [img]="module.icon" class="w-4 h-4 shrink-0"></lucide-icon>
                <span class="text-[11px] font-semibold leading-none truncate max-w-full">{{ module.label }}</span>
              </button>
            }
          </div> -->

          <app-divider />

          <!-- Section: Account -->
          <app-section-label label="Account" />
          <div class="px-1.5 space-y-0.5">
            <app-menu-item [icon]="UserIcon" label="Personal Information" />
            <app-menu-item [icon]="BellIcon" label="Notification Settings" />
            <app-menu-item [icon]="LockIcon" label="Privacy & Security" />
            <app-menu-item [icon]="KeyRoundIcon" label="Change Password" />
          </div>

          <app-divider />

          <!-- Section: Help & Resources -->
          <app-section-label label="Help & Resources" />
          <div class="px-1.5 space-y-0.5">
            <app-menu-item
              [icon]="UsersIcon"
              label="Employee Directory"
              [hasArrow]="true"
              (clicked)="showEmployeeModal.set(true); close.emit()"
            />
            <app-menu-item
              [icon]="FileTextIcon"
              label="Company Policies"
              [hasArrow]="true"
              (clicked)="showPoliciesModal.set(true); close.emit()"
            />
            <app-menu-item
              [icon]="AlertCircleIcon"
              label="Report Issue"
              (clicked)="showReportModal.set(true); close.emit()"
            />
            <app-menu-item
              [icon]="BlocksIcon"
              label="Component Manager"
              (clicked)="showComponentManager.set(true); close.emit()"
            />
            <app-menu-item
              [icon]="SparklesIcon"
              label="What's New"
              badge="3"
              (clicked)="showWhatsNewModal.set(true); close.emit()"
            />
          </div>

          <app-divider />

          <!-- Section: Preferences -->
          <app-section-label label="Preferences" />
          <div class="px-1.5 space-y-0.5">

            <!-- Theme Toggle Row -->
            <div class="flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-muted/50 cursor-pointer text-[13px] text-foreground/80 transition-colors group min-h-[44px] sm:min-h-[36px]">
              <div class="flex items-center gap-2.5">
                <lucide-icon [img]="SunIcon" class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"></lucide-icon>
                <span class="leading-[1.4]">Theme</span>
              </div>
              <div class="flex items-center p-0.5 rounded-full border border-border/50 bg-muted/40">
                @for (t of themeOptions; track t) {
                  <button
                    (click)="$event.stopPropagation(); themeChange.emit(t)"
                    [class]="getThemeButtonClass(t)"
                    [title]="t.charAt(0).toUpperCase() + t.slice(1)"
                  >
                    <lucide-icon
                      [img]="getThemeIcon(t)"
                      class="w-3 h-3"
                    ></lucide-icon>
                  </button>
                }
              </div>
            </div>

            <!-- Quick Access Style Toggle (shared QuickAccessStateService signals) -->
            <div class="flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-muted/50 cursor-pointer text-[13px] text-foreground/80 transition-colors group min-h-11 sm:min-h-9">
              <div class="flex items-center gap-2.5">
                <lucide-icon [img]="LayoutDashboardIcon" class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"></lucide-icon>
                <span class="leading-[1.4]">Quick Access</span>
              </div>
              <div class="flex items-center p-0.5 rounded-full border border-border/50 bg-muted/40">
                <button
                  (click)="$event.stopPropagation(); setQuickAccessStyle('grid')"
                  [class]="getQuickAccessButtonClass('grid')"
                  title="Card View"
                  aria-label="Quick Access card view"
                >
                  <lucide-icon [img]="LayoutGridIcon" class="w-3 h-3"></lucide-icon>
                </button>
                <button
                  (click)="$event.stopPropagation(); setQuickAccessStyle('list')"
                  [class]="getQuickAccessButtonClass('list')"
                  title="List View"
                  aria-label="Quick Access list view"
                >
                  <lucide-icon [img]="ListIcon" class="w-3 h-3"></lucide-icon>
                </button>
              </div>
            </div>

            <!-- Quick Access Pagination (only when more than one page) -->
            @if (qaState.totalPages() > 1) {
              <div class="flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-muted/50 text-[13px] text-foreground/80 transition-colors group min-h-11 sm:min-h-9">
                <div class="flex items-center gap-2.5">
                  <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"></lucide-icon>
                  <span class="leading-[1.4]">Quick Access Page</span>
                </div>
                <div class="flex items-center gap-1">
                  <button
                    (click)="$event.stopPropagation(); qaState.prevPage()"
                    class="w-6 h-6 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                    aria-label="Previous Quick Access page"
                  >
                    <lucide-icon [img]="ChevronLeftIcon" class="w-3 h-3"></lucide-icon>
                  </button>
                  <div class="flex items-center gap-1.5 px-1" aria-hidden="true">
                    @for (dot of pageDots(); track $index) {
                      <div [class]="'rounded-full transition-all duration-200 ' +
                        ($index === qaState.currentPage() ? 'w-3 h-1 bg-foreground' : 'w-1 h-1 bg-muted-foreground/40')"></div>
                    }
                  </div>
                  <button
                    (click)="$event.stopPropagation(); qaState.nextPage()"
                    class="w-6 h-6 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                    aria-label="Next Quick Access page"
                  >
                    <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3"></lucide-icon>
                  </button>
                </div>
              </div>
            }

            <!-- Menu Behavior Toggle -->
            @if (menuBehavior()) {
              <div class="flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-muted/50 cursor-pointer text-[13px] text-foreground/80 transition-colors group min-h-[44px] sm:min-h-[36px]">
                <div class="flex items-center gap-2.5">
                  <lucide-icon [img]="ChevronsUpDownIcon" class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"></lucide-icon>
                  <span class="leading-[1.4]">Menu Sections</span>
                </div>
                <div class="flex items-center p-0.5 rounded-full border border-border/50 bg-muted/40">
                  <button
                    (click)="$event.stopPropagation(); menuBehaviorChange.emit('collapsible')"
                    [class]="getMenuBehaviorButtonClass('collapsible')"
                    title="Collapsible Menus"
                    class="font-medium"
                  >
                    <lucide-icon [img]="ChevronDownIcon" class="w-3 h-3"></lucide-icon>
                    <span>Fold</span>
                  </button>
                  <button
                    (click)="$event.stopPropagation(); menuBehaviorChange.emit('always-open')"
                    [class]="getMenuBehaviorButtonClass('always-open')"
                    title="Always Open Menus"
                    class="font-medium"
                  >
                    <lucide-icon [img]="ChevronsUpDownIcon" class="w-3 h-3"></lucide-icon>
                    <span>Expand</span>
                  </button>
                </div>
              </div>
            }

            <!-- Show Recently Visited Toggle -->
            @if (showRecentlyVisited() !== undefined) {
              <div
                (click)="showRecentlyVisitedChange.emit(!showRecentlyVisited())"
                class="flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-muted/50 cursor-pointer text-[13px] text-foreground/80 transition-colors group min-h-[44px] sm:min-h-[36px]"
              >
                <div class="flex items-center gap-2.5">
                  <lucide-icon [img]="HistoryIcon" class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"></lucide-icon>
                  <span class="leading-[1.4]">Recently Visited</span>
                </div>
                <div [class]="getToggleClass(showRecentlyVisited()!)">
                  <div [class]="getToggleKnobClass(showRecentlyVisited()!)"></div>
                </div>
              </div>
            }

            <!-- Pin Sidebar Row -->
            @if (sidebarPinned() !== undefined) {
              <div
                (click)="pinChange.emit(!sidebarPinned()!)"
                class="flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-muted/50 cursor-pointer text-[13px] text-foreground/80 transition-colors group min-h-[44px] sm:min-h-[36px]"
              >
                <div class="flex items-center gap-2.5">
                  <lucide-icon [img]="FactoryIcon" class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"></lucide-icon>
                  <span class="leading-[1.4]">Pin Sidebar</span>
                </div>
                <div [class]="getToggleClass(sidebarPinned()!)">
                  <div [class]="getToggleKnobClass(sidebarPinned()!)"></div>
                </div>
              </div>
            }

            <!-- Command Menu Row -->
            <app-menu-item
              [icon]="CommandIcon"
              label="Keyboard Shortcuts"
              [hasArrow]="true"
              (clicked)="showShortcutsModal.set(true); close.emit()"
            />
          </div>

        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }
  `]
})
export class ProfilePanelComponent {
  // Services
  private readonly registry = inject(ModuleRegistryService);
  /** Shared Quick Access state — consumed by SidebarComponent/QuickAccessComponent */
  readonly qaState = inject(QuickAccessStateService);

  // Inputs
  isOpen = input.required<boolean>();
  user = input.required<UserProfile>();
  theme = input.required<ThemeMode>();
  sidebarPinned = input<boolean>();
  quickAccessStyle = input<'grid' | 'list'>();
  menuBehavior = input<'collapsible' | 'always-open'>();
  showRecentlyVisited = input<boolean>();

  // Outputs
  close = output<void>();
  logout = output<void>();
  themeChange = output<ThemeMode>();
  pinChange = output<boolean>();
  quickAccessStyleChange = output<'grid' | 'list'>();
  menuBehaviorChange = output<'collapsible' | 'always-open'>();
  showRecentlyVisitedChange = output<void | boolean>();

  // Component state
  showAuthModal = signal(false);
  showEmployeeModal = signal(false);
  showPoliciesModal = signal(false);
  showReportModal = signal(false);
  showShortcutsModal = signal(false);
  showComponentManager = signal(false);
  showWhatsNewModal = signal(false);

  // Mock session and activity data
  activeSessions = signal(2);
  lastActivity = signal('2 minutes ago');

  // Icons
  readonly XIcon = X;
  readonly ShieldIcon = Shield;
  readonly ActivityIcon = Activity;
  readonly LogOutIcon = LogOut;
  readonly IdCardIcon = IdCard;
  readonly BriefcaseIcon = Briefcase;
  readonly MailIcon = Mail;
  readonly ShieldCheckIcon = ShieldCheck;
  readonly ChevronRightIcon = ChevronRight;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly UserIcon = User;
  readonly BellIcon = Bell;
  readonly LockIcon = Lock;
  readonly KeyRoundIcon = KeyRound;
  readonly UsersIcon = Users;
  readonly FileTextIcon = FileText;
  readonly AlertCircleIcon = AlertCircle;
  readonly BlocksIcon = Blocks;
  readonly SparklesIcon = Sparkles;
  readonly SunIcon = Sun;
  readonly MoonIcon = Moon;
  readonly MonitorIcon = Monitor;
  readonly LayoutDashboardIcon = LayoutDashboard;
  readonly LayoutGridIcon = LayoutGrid;
  readonly ListIcon = List;
  readonly ChevronsUpDownIcon = ChevronsUpDown;
  readonly ChevronDownIcon = ChevronDown;
  readonly HistoryIcon = History;
  readonly FactoryIcon = Factory;
  readonly CommandIcon = Command;

  // Computed
  hasMultipleRoles = computed(() => {
    const roles = this.user().roles;
    return !!roles && roles.length > 1;
  });

  themeOptions: ThemeMode[] = ['light', 'system', 'dark'];

  // Module switcher (static mock data)
  readonly mockModules = MOCK_MODULES;
  readonly activeModuleId = this.registry.activeModuleId;

  readonly pageDots = computed(() => Array.from({ length: this.qaState.totalPages() }, (_, i) => i));

  selectModule(id: ModuleId): void {
    this.registry.setActiveModule(id);
    this.close.emit();
  }

  setQuickAccessStyle(style: 'grid' | 'list'): void {
    this.qaState.setLayoutStyle(style);
    this.quickAccessStyleChange.emit(style);
  }

  getThemeIcon(t: ThemeMode): any {
    return t === 'light' ? this.SunIcon : t === 'dark' ? this.MoonIcon : this.MonitorIcon;
  }

  getThemeButtonClass(t: ThemeMode): string {
    const isActive = this.theme() === t;
    return `w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center rounded-full transition-all cursor-pointer ${isActive
        ? 'bg-background shadow-sm text-foreground border border-border/30'
        : 'text-muted-foreground hover:text-foreground'
      }`;
  }

  getQuickAccessButtonClass(style: 'grid' | 'list'): string {
    const isActive = this.qaState.layoutStyle() === style;
    return `w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center rounded-full transition-all cursor-pointer ${isActive
        ? 'bg-background shadow-sm text-foreground border border-border/30'
        : 'text-muted-foreground hover:text-foreground'
      }`;
  }

  getMenuBehaviorButtonClass(behavior: 'collapsible' | 'always-open'): string {
    const isActive = this.menuBehavior() === behavior;
    return `px-2 h-7 sm:h-6 flex items-center justify-center rounded-full transition-all text-[10px] gap-1 cursor-pointer ${isActive
        ? 'bg-background shadow-sm text-foreground border border-border/30'
        : 'text-muted-foreground hover:text-foreground'
      }`;
  }

  getToggleClass(isActive: boolean): string {
    return `w-8 h-4 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${isActive ? 'bg-foreground' : 'bg-muted border border-border/50'
      }`;
  }

  getToggleKnobClass(isActive: boolean): string {
    return `w-3 h-3 rounded-full bg-background shadow-sm transition-transform ${isActive ? 'translate-x-4' : 'translate-x-0'
      }`;
  }
}

/* ─── Sub-components ──────────────────────────────────────────────── */

@Component({
  selector: 'app-section-label',
  standalone: true,
  template: `
    <div class="px-4 pt-2 pb-1">
      <span class="text-[11px] uppercase tracking-widest text-muted-foreground/50 leading-[1.4] font-semibold">
        {{ label() }}
      </span>
    </div>
  `,
})
export class SectionLabelComponent {
  label = input.required<string>();
}

@Component({
  selector: 'app-divider',
  standalone: true,
  template: `<div class="h-px bg-border/40 mx-3 my-1.5"></div>`,
})
export class DividerComponent { }
