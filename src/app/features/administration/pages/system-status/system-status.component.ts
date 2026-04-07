import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule, Activity, CheckCircle, AlertTriangle, XCircle, Wrench,
  ArrowUpRight, ArrowDownRight, Minus, Server, Gauge, RefreshCw, Clock
} from 'lucide-angular';
import { SystemStatusService, SystemMetric } from './system-status.service';
import { ServiceStatus } from '../../models/administration.model';

@Component({
  selector: 'app-system-status',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-status.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class SystemStatusComponent {
  private statusService = inject(SystemStatusService);

  readonly services = this.statusService.services;
  readonly metrics = this.statusService.metrics;

  // Icons
  readonly ActivityIcon = Activity;
  readonly CheckCircleIcon = CheckCircle;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly XCircleIcon = XCircle;
  readonly WrenchIcon = Wrench;
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly ArrowDownRightIcon = ArrowDownRight;
  readonly MinusIcon = Minus;
  readonly ServerIcon = Server;
  readonly GaugeIcon = Gauge;
  readonly RefreshCwIcon = RefreshCw;
  readonly ClockIcon = Clock;

  getOperationalCount(): number {
    return this.statusService.getOperationalCount();
  }

  getTotalCount(): number {
    return this.statusService.getTotalCount();
  }

  getStatusIcon(status: string): any {
    switch (status) {
      case 'operational': return this.CheckCircleIcon;
      case 'degraded': return this.AlertTriangleIcon;
      case 'down': return this.XCircleIcon;
      case 'maintenance': return this.WrenchIcon;
      default: return this.CheckCircleIcon;
    }
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'operational': return 'text-green-600 dark:text-green-400';
      case 'degraded': return 'text-amber-600 dark:text-amber-400';
      case 'down': return 'text-red-600 dark:text-red-400';
      case 'maintenance': return 'text-blue-600 dark:text-blue-400';
      default: return 'text-muted-foreground';
    }
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'operational': return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800';
      case 'degraded': return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800';
      case 'down': return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800';
      case 'maintenance': return 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  }

  getStatusDot(status: string): string {
    switch (status) {
      case 'operational': return 'bg-green-500';
      case 'degraded': return 'bg-amber-500';
      case 'down': return 'bg-red-500';
      case 'maintenance': return 'bg-blue-500';
      default: return 'bg-muted-foreground';
    }
  }

  getTrendIcon(trend: string): any {
    switch (trend) {
      case 'up': return this.ArrowUpRightIcon;
      case 'down': return this.ArrowDownRightIcon;
      default: return this.MinusIcon;
    }
  }

  getTrendColor(trend: string, label: string): string {
    // For error rate, "up" is bad
    if (label.toLowerCase().includes('error')) {
      return trend === 'up' ? 'text-red-500' : trend === 'down' ? 'text-green-500' : 'text-muted-foreground';
    }
    return trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground';
  }
}
