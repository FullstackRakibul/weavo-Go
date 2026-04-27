/**
 * ══════════════════════════════════════════════════════════════════
 * ADMINISTRATION — OVERVIEW PAGE
 *
 * Landing page for the Administration module.
 * Shows quick-links to all admin features with live stats.
 *
 * Follows the Page Header pattern:
 *   onInit  → pageHeader.setHeader({ ... })
 *   onDestroy → pageHeader.clearHeader()
 * ══════════════════════════════════════════════════════════════════
 */
import { Component, ChangeDetectionStrategy, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Users, Shield, FileText, Zap, Activity, ArrowRight, Settings } from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { TabService } from '../../../../core/services/tab.service';

interface AdminFeatureCard {
  id: string;
  title: string;
  description: string;
  icon: any;
  stat: string;
  statLabel: string;
  gradient: string;
  path: string;
}

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-4 md:p-6 space-y-6 overflow-y-auto h-full">
      <!-- Quick Stats Bar -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        @for (stat of quickStats; track stat.label) {
          <div class="bg-background border border-border rounded-lg px-4 py-3">
            <div class="text-2xl font-bold text-foreground">{{ stat.value }}</div>
            <div class="text-xs text-muted-foreground mt-0.5">{{ stat.label }}</div>
          </div>
        }
      </div>

      <!-- Feature Cards Grid -->
      <div>
        <h2 class="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Administration Features</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (feature of features; track feature.id) {
            <button
              (click)="openFeature(feature)"
              class="group text-left bg-background border border-border rounded-xl p-4 hover:border-primary/30 hover:shadow-md transition-all duration-200 cursor-pointer">
              <!-- Icon + Title -->
              <div class="flex items-start gap-3 mb-3">
                <div [class]="'w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ' + feature.gradient">
                  <lucide-icon [img]="feature.icon" [size]="20" class="text-white"></lucide-icon>
                </div>
                <div class="flex-1 min-w-0">
                  <h3 class="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                    {{ feature.title }}
                  </h3>
                  <p class="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    {{ feature.description }}
                  </p>
                </div>
              </div>

              <!-- Stat + Arrow -->
              <div class="flex items-center justify-between pt-3 border-t border-border/50">
                <div>
                  <span class="text-lg font-bold text-foreground">{{ feature.stat }}</span>
                  <span class="text-[10px] text-muted-foreground ml-1.5">{{ feature.statLabel }}</span>
                </div>
                <lucide-icon [img]="ArrowRightIcon" [size]="16"
                  class="text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all">
                </lucide-icon>
              </div>
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `]
})
export class AdminOverviewComponent implements OnInit, OnDestroy {
  private readonly pageHeader = inject(PageHeaderService);
  private readonly tabService = inject(TabService);

  readonly ArrowRightIcon = ArrowRight;

  readonly quickStats = [
    { value: '24', label: 'Active Users' },
    { value: '8', label: 'Roles Defined' },
    { value: '156', label: 'Audit Events (7d)' },
    { value: '3', label: 'Active Sessions' },
  ];

  readonly features: AdminFeatureCard[] = [
    {
      id: 'users',
      title: 'User Management',
      description: 'Create, edit, and manage user accounts, assign roles and permissions across business units.',
      icon: Users,
      stat: '24',
      statLabel: 'total users',
      gradient: 'bg-gradient-to-br from-blue-500 to-blue-600',
      path: 'user-mgmt',
    },
    {
      id: 'roles',
      title: 'Roles & Permissions',
      description: 'Define roles with granular CRUD permissions per resource. Manage system and custom roles.',
      icon: Shield,
      stat: '8',
      statLabel: 'roles defined',
      gradient: 'bg-gradient-to-br from-violet-500 to-violet-600',
      path: 'role-perms',
    },
    {
      id: 'audit',
      title: 'Audit Logs',
      description: 'Track all system activity — user actions, permission changes, login attempts, and security events.',
      icon: FileText,
      stat: '1.2K',
      statLabel: 'total entries',
      gradient: 'bg-gradient-to-br from-amber-500 to-orange-500',
      path: 'audit-logs',
    },
    {
      id: 'sessions',
      title: 'Active Sessions',
      description: 'Monitor and manage active user sessions. Force logout suspicious or idle connections.',
      icon: Zap,
      stat: '3',
      statLabel: 'sessions live',
      gradient: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
      path: 'sessions',
    },
    {
      id: 'system-status',
      title: 'System Status',
      description: 'Real-time health monitoring of all microservices, databases, and external integrations.',
      icon: Activity,
      stat: '99.9%',
      statLabel: 'uptime',
      gradient: 'bg-gradient-to-br from-rose-500 to-pink-600',
      path: 'system-status',
    },
  ];

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Administration',
      description: 'System settings, users, roles & security',
      buttons: [
        {
          label: 'Settings',
          icon: Settings,
          variant: 'secondary',
          action: () => console.log('Open settings'),
        }
      ],
      badge: { label: 'All Systems Operational', variant: 'success' },
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }

  openFeature(feature: AdminFeatureCard): void {
    this.tabService.openTab({
      title: feature.title,
      description: feature.description,
      moduleId: 'administration',
      path: `/administration/${feature.path}`,
      breadcrumbs: ['Administration'],
    });
  }
}
