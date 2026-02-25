import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, inject } from '@angular/core';
import {
  LucideAngularModule, LayoutDashboard, Settings, PlusCircle, Command,
  Sun, Moon, Monitor, LogOut, User, BookOpen, Sparkles, Building2,
  KeyRound, ChevronRight
} from 'lucide-angular';
import { UserProfile } from './types';
import { MenuItemComponent } from './menu-item.component';
import { MyAuthorizationsModalComponent } from './my-authorizations-modal.component';
import { ThemeService } from '../../../core/services/theme.service';
import { ThemeMode } from '../../../core/models/theme.model';

@Component({
  selector: 'app-profile-panel',
  standalone: true,
  imports: [LucideAngularModule, MenuItemComponent, MyAuthorizationsModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen) {
      <div class="absolute top-full right-0 mt-2 w-72 max-w-[calc(100vw-24px)] rounded-xl border border-border
                  bg-popover text-popover-foreground shadow-xl z-50 overflow-hidden origin-top-right">

        <!-- User Identity -->
        <div class="px-4 py-4 border-b border-border">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full ring-1 ring-border shrink-0 bg-muted flex items-center justify-center overflow-hidden">
              @if (user.image) {
                <img [src]="user.image" alt="" class="w-full h-full object-cover rounded-full" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">
                <span class="text-sm font-bold text-muted-foreground hidden items-center justify-center w-full h-full">{{ user.name.charAt(0) }}</span>
              } @else {
                <span class="text-sm font-bold text-muted-foreground">{{ user.name.charAt(0) }}</span>
              }
            </div>
            <div class="min-w-0 flex-1">
              <h3 class="text-[13px] font-semibold text-foreground truncate">{{ user.name }}</h3>
              <div class="flex flex-col gap-1 mt-1">
                @if (hasMultipleRoles) {
                  <button
                    (click)="openAuthModal()"
                    class="text-[10px] font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded w-fit
                           hover:underline cursor-pointer flex items-center gap-1 transition-all hover:bg-primary/20"
                  >
                    Multiple Role Authorization
                    <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3 opacity-60"></lucide-icon>
                  </button>
                } @else {
                  <span class="text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded w-fit">{{ user.role }}</span>
                }
                @if (user.jobTitle) {
                  <span class="text-[10px] text-muted-foreground truncate">{{ user.jobTitle }}</span>
                }
                <span class="text-[10px] text-muted-foreground font-mono">ID: {{ user.employeeId }}</span>
              </div>
              <p class="text-[10px] text-muted-foreground truncate mt-1">{{ user.email }}</p>
            </div>
          </div>
        </div>

        <!-- Menu -->
        <div class="py-1.5 max-h-[calc(100vh-200px)] overflow-y-auto">
          <div class="px-4 pt-2 pb-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Account</span>
          </div>
          <div class="px-1.5 space-y-0.5">
            <app-menu-item [icon]="UserIcon" label="My Profile"></app-menu-item>
            <app-menu-item [icon]="SettingsIcon" label="Account Settings"></app-menu-item>
            <app-menu-item [icon]="KeyRoundIcon" label="Security"></app-menu-item>
          </div>

          <div class="h-px bg-border mx-3 my-1.5"></div>

          <div class="px-4 pt-2 pb-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Workspace</span>
          </div>
          <div class="px-1.5 space-y-0.5">
            <app-menu-item [icon]="LayoutDashboardIcon" label="Dashboard"></app-menu-item>
            <app-menu-item [icon]="Building2Icon" label="Organization" [hasArrow]="true"></app-menu-item>
            <app-menu-item [icon]="PlusCircleIcon" label="Create Team"></app-menu-item>
          </div>

          <div class="h-px bg-border mx-3 my-1.5"></div>

          <div class="px-4 pt-2 pb-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Preferences</span>
          </div>
          <div class="px-1.5 space-y-0.5">
            <!-- Theme Toggle -->
            <div class="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-accent text-[13px] text-foreground transition-colors group min-h-[36px]">
              <div class="flex items-center gap-2.5">
                <lucide-icon [img]="SunIcon" class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"></lucide-icon>
                <span>Theme</span>
              </div>
              <div class="flex items-center p-0.5 rounded-full border border-border bg-muted">
                @for (t of themeOptions; track t) {
                  <button
                    (click)="setTheme(t)"
                    [class]="'w-6 h-6 flex items-center justify-center rounded-full transition-all cursor-pointer ' +
                      (themeService.getTheme()().mode === t ? 'bg-background shadow-sm text-foreground border border-border' : 'text-muted-foreground hover:text-foreground')"
                    [title]="t"
                  >
                    <lucide-icon [img]="getThemeIcon(t)" class="w-3 h-3"></lucide-icon>
                  </button>
                }
              </div>
            </div>

            <!-- Command Menu -->
            <div class="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-accent text-[13px] text-foreground transition-colors group min-h-[36px]">
              <div class="flex items-center gap-2.5">
                <lucide-icon [img]="CommandIcon" class="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0"></lucide-icon>
                <span>Command Menu</span>
              </div>
              <div class="flex items-center gap-1">
                <kbd class="text-[10px] text-muted-foreground font-medium bg-muted border border-border px-1.5 py-0.5 rounded">Ctrl</kbd>
                <kbd class="text-[10px] text-muted-foreground font-medium bg-muted border border-border px-1.5 py-0.5 rounded">K</kbd>
              </div>
            </div>
          </div>

          <div class="h-px bg-border mx-3 my-1.5"></div>

          <div class="px-4 pt-2 pb-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Support</span>
          </div>
          <div class="px-1.5 space-y-0.5">
            <app-menu-item [icon]="BookOpenIcon" label="Help & Docs" [hasArrow]="true"></app-menu-item>
            <app-menu-item [icon]="SparklesIcon" label="What's New" badge="3"></app-menu-item>
          </div>

          <div class="h-px bg-border mx-3 my-1.5"></div>

          <div class="px-1.5 pb-1">
            <button
              (click)="onLogout.emit()"
              class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-muted-foreground
                     hover:text-destructive hover:bg-destructive/10 transition-colors text-left group min-h-[36px] cursor-pointer"
            >
              <lucide-icon [img]="LogOutIcon" class="w-4 h-4 text-muted-foreground group-hover:text-destructive transition-colors shrink-0"></lucide-icon>
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </div>
    }

    <app-my-authorizations-modal
      [isOpen]="showAuthModal"
      [user]="user"
      (onClose)="closeAuthModal()"
    ></app-my-authorizations-modal>
  `,
  styles: [`:host { display: contents; }`]
})
export class ProfilePanelComponent {
  readonly themeService = inject(ThemeService);

  @Input() isOpen = false;
  @Input() user: UserProfile = { name: '', role: '', email: '', image: '', employeeId: '' };
  @Output() onClose = new EventEmitter<void>();
  @Output() onLogout = new EventEmitter<void>();

  showAuthModal = false;
  themeOptions: ThemeMode[] = ['light', 'system', 'dark'];

  readonly LayoutDashboardIcon = LayoutDashboard;
  readonly SettingsIcon = Settings;
  readonly PlusCircleIcon = PlusCircle;
  readonly CommandIcon = Command;
  readonly SunIcon = Sun;
  readonly MoonIcon = Moon;
  readonly MonitorIcon = Monitor;
  readonly LogOutIcon = LogOut;
  readonly UserIcon = User;
  readonly BookOpenIcon = BookOpen;
  readonly SparklesIcon = Sparkles;
  readonly Building2Icon = Building2;
  readonly KeyRoundIcon = KeyRound;
  readonly ChevronRightIcon = ChevronRight;

  get hasMultipleRoles(): boolean {
    return !!this.user.roles && this.user.roles.length > 1;
  }

  getThemeIcon(t: ThemeMode): any {
    return t === 'light' ? this.SunIcon : t === 'dark' ? this.MoonIcon : this.MonitorIcon;
  }

  setTheme(mode: ThemeMode) {
    this.themeService.setMode(mode);
  }

  openAuthModal() {
    this.showAuthModal = true;
    this.onClose.emit();
  }

  closeAuthModal() {
    this.showAuthModal = false;
  }
}
