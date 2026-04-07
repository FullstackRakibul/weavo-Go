import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideAngularModule, Users, Shield, FileText, Zap, Activity, Settings
} from 'lucide-angular';

@Component({
  selector: 'app-administration',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col h-full w-full overflow-hidden">
      <!-- Top Navigation Bar -->
      <div class="border-b border-border bg-background/80 backdrop-blur-sm px-4 md:px-6 shrink-0">
        <div class="flex items-center gap-1 overflow-x-auto py-1">
          @for (nav of navItems; track nav.path) {
            <a [routerLink]="nav.path" routerLinkActive="active-nav"
              [routerLinkActiveOptions]="{ exact: nav.exact }"
              class="nav-item flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md transition-colors whitespace-nowrap">
              <lucide-icon [img]="nav.icon" class="w-4 h-4"></lucide-icon>
              {{ nav.label }}
            </a>
          }
        </div>
      </div>

      <!-- Page Content -->
      <div class="flex-1 overflow-hidden">
        <router-outlet></router-outlet>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .active-nav {
      color: hsl(var(--primary)) !important;
      background-color: hsl(var(--primary) / 0.08);
    }
  `]
})
export class AdministrationComponent {
  readonly navItems = [
    { path: 'user-mgmt', label: 'User Management', icon: Users, exact: false },
    { path: 'role-perms', label: 'Role & Permissions', icon: Shield, exact: false },
    { path: 'audit-logs', label: 'Audit Logs', icon: FileText, exact: false },
    { path: 'sessions', label: 'Sessions', icon: Zap, exact: false },
    { path: 'overview-system-status', label: 'System Status', icon: Activity, exact: false },
  ];
}
