import { inject, Injectable, signal, computed, effect } from '@angular/core';
import { ServiceStatus } from '../../models/administration.model';
import { AdministrationService } from '../../services';

@Injectable({ providedIn: 'root' })
export class SystemStatusService {
  private administrationService = inject(AdministrationService);

  // State: API call loading and error states
  private loading = signal(true);
  private error = signal<string | null>(null);

  // Transformed services display data
  private servicesSignal = signal<ServiceStatus[]>([]);
  readonly services = computed(() => this.servicesSignal());

  // Computed values
  readonly isLoading = computed(() => this.loading());
  readonly hasError = computed(() => this.error());

  constructor() {
    // Fetch data on service instantiation
    this.loadData();
  }

  /**
   * Load overview statistics from API and transform to service display model
   */
  private loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    this.administrationService.getOverviewStats().subscribe({
      next: (stats) => {
        const services = this.transformToServiceDisplay(stats);
        this.servicesSignal.set(services);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load system overview statistics:', err);
        this.error.set('Failed to load system status');
        this.loading.set(false);
      },
    });
  }

  /**
   * Transform API response into displayable service items
   * Maps: activeUsers, totalUsers, rolesCount, auditEventsLast7Days, activeSessionsCount, systemUptime
   */
  private transformToServiceDisplay(stats: { activeUsers: number; totalUsers: number; rolesCount: number; auditEventsLast7Days: number; activeSessionsCount: number; systemUptime: string }): ServiceStatus[] {
    return [
      {
        id: 'users',
        name: 'Active Users',
        status: stats.activeUsers > 0 ? 'operational' : 'degraded',
        latency: '—',
        uptime: `${stats.activeUsers}/${stats.totalUsers}`,
        iconType: 'shield',
      },
      {
        id: 'roles',
        name: 'Access Control',
        status: stats.rolesCount > 0 ? 'operational' : 'degraded',
        latency: '—',
        uptime: `${stats.rolesCount} roles`,
        iconType: 'shield',
      },
      {
        id: 'audit',
        name: 'Audit Logging',
        status: 'operational',
        latency: '—',
        uptime: `${stats.auditEventsLast7Days} events`,
        iconType: 'activity',
      },
      {
        id: 'sessions',
        name: 'Session Management',
        status: 'operational',
        latency: '—',
        uptime: `${stats.activeSessionsCount} active`,
        iconType: 'globe',
      },
      {
        id: 'system',
        name: 'System Uptime',
        status: 'operational',
        latency: '—',
        uptime: stats.systemUptime,
        iconType: 'server',
      },
    ];
  }

  /**
   * Get count of operational services
   */
  getOperationalCount(): number {
    return this.servicesSignal().filter(s => s.status === 'operational').length;
  }

  /**
   * Get total count of services
   */
  getTotalCount(): number {
    return this.servicesSignal().length;
  }

  /**
   * Manually refresh data
   */
  refresh(): void {
    this.loadData();
  }
}
