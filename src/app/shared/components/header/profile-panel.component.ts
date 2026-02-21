import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import {
    LucideAngularModule, LayoutDashboard, Settings, PlusCircle, Command,
    Sun, Moon, Monitor, LogOut, User, BookOpen, Sparkles, Building2,
    KeyRound, ChevronRight
} from 'lucide-angular';
import { UserProfile, Theme } from './types';
import { MenuItemComponent } from './menu-item.component';
import { MyAuthorizationsModalComponent } from './my-authorizations-modal.component';

@Component({
    selector: 'app-profile-panel',
    standalone: true,
    imports: [LucideAngularModule, MenuItemComponent, MyAuthorizationsModalComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    @if (isOpen) {
      <div class="absolute top-full right-0 mt-2 w-72 max-w-[calc(100vw-24px)] rounded-xl border border-gray-200
                  bg-white shadow-xl z-50 overflow-hidden origin-top-right">

        <!-- User Identity -->
        <div class="px-4 py-4 border-b border-gray-100">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full ring-1 ring-gray-200 shrink-0 bg-gray-100 flex items-center justify-center">
              <span class="text-sm font-bold text-gray-500">{{ user.name.charAt(0) }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <h3 class="text-[13px] font-semibold text-gray-800 truncate">{{ user.name }}</h3>
              <div class="flex flex-col gap-1 mt-1">
                @if (hasMultipleRoles) {
                  <button
                    (click)="openAuthModal()"
                    class="text-[10px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded w-fit
                           hover:underline cursor-pointer flex items-center gap-1 transition-all hover:bg-blue-100"
                  >
                    Multiple Role Authorization
                    <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3 opacity-60"></lucide-icon>
                  </button>
                } @else {
                  <span class="text-[10px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded w-fit">{{ user.role }}</span>
                }
                @if (user.jobTitle) {
                  <span class="text-[10px] text-gray-400 truncate">{{ user.jobTitle }}</span>
                }
                <span class="text-[10px] text-gray-400 font-mono">ID: {{ user.employeeId }}</span>
              </div>
              <p class="text-[10px] text-gray-400 truncate mt-1">{{ user.email }}</p>
            </div>
          </div>
        </div>

        <!-- Menu -->
        <div class="py-1.5 max-h-[calc(100vh-200px)] overflow-y-auto">
          <div class="px-4 pt-2 pb-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Account</span>
          </div>
          <div class="px-1.5 space-y-0.5">
            <app-menu-item [icon]="UserIcon" label="My Profile"></app-menu-item>
            <app-menu-item [icon]="SettingsIcon" label="Account Settings"></app-menu-item>
            <app-menu-item [icon]="KeyRoundIcon" label="Security"></app-menu-item>
          </div>

          <div class="h-px bg-gray-100 mx-3 my-1.5"></div>

          <div class="px-4 pt-2 pb-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Workspace</span>
          </div>
          <div class="px-1.5 space-y-0.5">
            <app-menu-item [icon]="LayoutDashboardIcon" label="Dashboard"></app-menu-item>
            <app-menu-item [icon]="Building2Icon" label="Organization" [hasArrow]="true"></app-menu-item>
            <app-menu-item [icon]="PlusCircleIcon" label="Create Team"></app-menu-item>
          </div>

          <div class="h-px bg-gray-100 mx-3 my-1.5"></div>

          <div class="px-4 pt-2 pb-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Preferences</span>
          </div>
          <div class="px-1.5 space-y-0.5">
            <!-- Theme Toggle -->
            <div class="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-gray-50 text-[13px] text-gray-600 transition-colors group min-h-[36px]">
              <div class="flex items-center gap-2.5">
                <lucide-icon [img]="SunIcon" class="w-4 h-4 text-gray-400 group-hover:text-gray-700 transition-colors shrink-0"></lucide-icon>
                <span>Theme</span>
              </div>
              <div class="flex items-center p-0.5 rounded-full border border-gray-200 bg-gray-50">
                @for (t of themeOptions; track t) {
                  <button
                    (click)="onThemeChange.emit(t)"
                    [class]="'w-6 h-6 flex items-center justify-center rounded-full transition-all cursor-pointer ' +
                      (theme === t ? 'bg-white shadow-sm text-gray-800 border border-gray-200' : 'text-gray-400 hover:text-gray-700')"
                    [title]="t"
                  >
                    <lucide-icon [img]="getThemeIcon(t)" class="w-3 h-3"></lucide-icon>
                  </button>
                }
              </div>
            </div>

            <!-- Command Menu -->
            <div class="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-gray-50 text-[13px] text-gray-600 transition-colors group min-h-[36px]">
              <div class="flex items-center gap-2.5">
                <lucide-icon [img]="CommandIcon" class="w-4 h-4 text-gray-400 group-hover:text-gray-700 transition-colors shrink-0"></lucide-icon>
                <span>Command Menu</span>
              </div>
              <div class="flex items-center gap-1">
                <kbd class="text-[10px] text-gray-400 font-medium bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded">Ctrl</kbd>
                <kbd class="text-[10px] text-gray-400 font-medium bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded">K</kbd>
              </div>
            </div>
          </div>

          <div class="h-px bg-gray-100 mx-3 my-1.5"></div>

          <div class="px-4 pt-2 pb-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Support</span>
          </div>
          <div class="px-1.5 space-y-0.5">
            <app-menu-item [icon]="BookOpenIcon" label="Help & Docs" [hasArrow]="true"></app-menu-item>
            <app-menu-item [icon]="SparklesIcon" label="What's New" badge="3"></app-menu-item>
          </div>

          <div class="h-px bg-gray-100 mx-3 my-1.5"></div>

          <div class="px-1.5 pb-1">
            <button
              (click)="onLogout.emit()"
              class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-gray-500
                     hover:text-red-600 hover:bg-red-50 transition-colors text-left group min-h-[36px] cursor-pointer"
            >
              <lucide-icon [img]="LogOutIcon" class="w-4 h-4 text-gray-400 group-hover:text-red-500 transition-colors shrink-0"></lucide-icon>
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
    @Input() isOpen = false;
    @Input() user: UserProfile = { name: '', role: '', email: '', image: '', employeeId: '' };
    @Input() theme: Theme = 'auto';
    @Output() onClose = new EventEmitter<void>();
    @Output() onLogout = new EventEmitter<void>();
    @Output() onThemeChange = new EventEmitter<Theme>();

    showAuthModal = false;
    themeOptions: Theme[] = ['light', 'auto', 'dark'];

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

    getThemeIcon(t: Theme): any {
        return t === 'light' ? this.SunIcon : t === 'dark' ? this.MoonIcon : this.MonitorIcon;
    }

    openAuthModal() {
        this.showAuthModal = true;
        this.onClose.emit();
    }

    closeAuthModal() {
        this.showAuthModal = false;
    }
}
