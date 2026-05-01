/**
 * ══════════════════════════════════════════════════════════════════
 * ADMINISTRATION — OVERVIEW PAGE
 *
 * Landing page for the Administration module.
 * Shows quick-stats from API with feature cards linking to all admin features.
 *
 * API Integration:
 *   - getOverviewStats() → fetches live data
 *   - Signals-based state management
 *   - Loading & error handling
 *   - Auto-refresh capability
 *
 * Follows the Page Header pattern:
 *   ngOnInit  → pageHeader.setHeader({ ... })
 *   ngOnDestroy → pageHeader.clearHeader()
 * ══════════════════════════════════════════════════════════════════
 */
import { Component, ChangeDetectionStrategy, inject, OnInit, OnDestroy, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Users, Shield, FileText, Zap, Activity, ArrowRight, Settings, Loader, CircleChevronRight, RefreshCcwDot } from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { TabService } from '../../../../core/services/tab.service';
import { AdministrationService } from '../../services/administration.service';
import { OverviewStats } from '../../models/administration.models';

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

interface QuickStat {
  label: string;
  value: string | number;
}

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-overview.component.html',
  styleUrl: './admin-overview.component.css',
})
export class AdminOverviewComponent implements OnInit, OnDestroy {
  private readonly pageHeader = inject(PageHeaderService);
  private readonly tabService = inject(TabService);
  private readonly administrationService = inject(AdministrationService);

  // ─── State Signals ────────────────────────────────────────────
  private loading = signal(true);
  private error = signal<string | null>(null);
  private stats = signal<OverviewStats | null>(null);

  // ─── Computed Signals ────────────────────────────────────────
  readonly isLoading = computed(() => this.loading());
  readonly hasError = computed(() => this.error());
  readonly quickStats = computed<QuickStat[]>(() => {
    const data = this.stats();
    if (!data) return [];
    return [
      { label: 'Active Users', value: data.activeUsers },
      { label: 'Total Users', value: data.totalUsers },
      { label: 'Roles Defined', value: data.rolesCount },
      { label: 'Audit Events (7d)', value: data.auditEventsLast7Days },
    ];
  });

  // ─── Icons ──────────────────────────────────────────────────
  readonly ArrowRightIcon = ArrowRight;
  readonly LoaderIcon = Loader;
  readonly SettingsIcon = Settings;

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

  constructor() {
    // Load data on component initialization
    this.loadOverviewStats();
  }

  /**
   * Load overview statistics from API
   */
  private loadOverviewStats(): void {
    this.administrationService.getOverviewStats().subscribe({
      next: (data) => {
        this.stats.set(data);
        this.error.set(null);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load admin overview stats:', err);
        this.error.set('Failed to load system statistics');
        this.loading.set(false);
      },
    });
  }

  /**
   * Manually refresh stats
   */
  onRefresh(): void {
    this.loading.set(true);
    this.error.set(null);
    this.loadOverviewStats();
  }

  // ─── Page Header & Navigation ───────────────────────────────
  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Administration',
      description: 'System settings, users, roles & security',
      buttons: [
        {
          label: '',
          icon: RefreshCcwDot,
          variant: 'ghost',
          action: () => this.onRefresh(),
        },
      ],
      badge: this.hasError()
        ? { label: 'Error Loading Stats', variant: 'danger' }
        : { label: 'All Systems Operational', variant: 'success' },
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }

  /**
   * Navigate to feature page
   */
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
