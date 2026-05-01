import { Component, ChangeDetectionStrategy, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule, Activity, CheckCircle2, AlertCircle, XCircle,
  Clock, Server, Database, Globe, Shield, History, Info, Loader
} from 'lucide-angular';
import { SystemStatusService } from './system-status.service';
import { ServiceStatus, ServiceStatusType } from '../../models/administration.model';
import { PageHeaderService } from '../../../../core/services/page-header.service';

@Component({
  selector: 'app-system-status',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-status.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class SystemStatusComponent implements OnInit, OnDestroy {
  private statusService = inject(SystemStatusService);
  private readonly pageHeader = inject(PageHeaderService);

  readonly services = this.statusService.services;
  readonly isLoading = this.statusService.isLoading;
  readonly hasError = this.statusService.hasError;

  // Icons
  readonly ActivityIcon = Activity;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly AlertCircleIcon = AlertCircle;
  readonly XCircleIcon = XCircle;
  readonly ClockIcon = Clock;
  readonly ServerIcon = Server;
  readonly DatabaseIcon = Database;
  readonly GlobeIcon = Globe;
  readonly ShieldIcon = Shield;
  readonly HistoryIcon = History;
  readonly InfoIcon = Info;
  readonly LoaderIcon = Loader;

  getOperationalCount(): number {
    return this.statusService.getOperationalCount();
  }

  getTotalCount(): number {
    return this.statusService.getTotalCount();
  }

  onRefresh(): void {
    this.statusService.refresh();
  }

  getServiceIcon(iconType: string): any {
    switch (iconType) {
      case 'globe': return this.GlobeIcon;
      case 'database': return this.DatabaseIcon;
      case 'shield': return this.ShieldIcon;
      case 'server': return this.ServerIcon;
      case 'activity': return this.ActivityIcon;
      default: return this.ServerIcon;
    }
  }

  getStatusColor(status: ServiceStatusType): string {
    switch (status) {
      case 'operational': return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
      case 'degraded': return 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400 border-amber-200 dark:border-amber-800';
      case 'down': return 'text-rose-600 bg-rose-50 dark:bg-rose-900/20 dark:text-rose-400 border-rose-200 dark:border-rose-800';
      case 'maintenance': return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400 border-blue-200 dark:border-blue-800';
    }
  }

  getStatusIcon(status: ServiceStatusType): any {
    switch (status) {
      case 'operational': return this.CheckCircle2Icon;
      case 'degraded': return this.AlertCircleIcon;
      case 'down': return this.XCircleIcon;
      case 'maintenance': return this.ClockIcon;
    }
  }

  getStatusLabel(status: ServiceStatusType): string {
    switch (status) {
      case 'operational': return 'Operational';
      case 'degraded': return 'Degraded';
      case 'down': return 'Outage';
      case 'maintenance': return 'Maintenance';
    }
  }

  // ── Page Header Registration ────────────────────────────────────
  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'System Status',
      description: 'Real-time health monitoring of all services',
      buttons: [
        {
          label: 'Refresh',
          icon: this.HistoryIcon,
          variant: 'destructive',
          action: () => this.onRefresh(),
        }
      ],
      badge: {
        label: this.getOperationalCount() === this.getTotalCount()
          ? 'All Systems Operational'
          : `${this.getOperationalCount()} of ${this.getTotalCount()} Operational`,
        variant: this.getOperationalCount() === this.getTotalCount() ? 'success' : 'warning',
      },
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }
}
