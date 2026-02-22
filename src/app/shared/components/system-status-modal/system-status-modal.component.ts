import { Component, Input, Output, EventEmitter, HostListener, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  CheckCircle2, AlertCircle, XCircle, Activity, Server, Database,
  Globe, Shield, Clock, X, History, Info
} from 'lucide-angular';

/**
 * Service Status Type
 */
type Status = 'operational' | 'degraded' | 'down' | 'maintenance';

/**
 * Service Status Interface
 */
interface ServiceStatus {
  id: string;
  name: string;
  status: Status;
  latency: string;
  uptime: string;
  icon: any;
}

const SERVICES: ServiceStatus[] = [
  { id: 'api', name: 'API Gateway', status: 'operational', latency: '24ms', uptime: '99.99%', icon: Globe },
  { id: 'db', name: 'Primary Database', status: 'operational', latency: '12ms', uptime: '99.99%', icon: Database },
  { id: 'auth', name: 'Authentication Services', status: 'operational', latency: '45ms', uptime: '99.95%', icon: Shield },
  { id: 'storage', name: 'Object Storage', status: 'operational', latency: '89ms', uptime: '99.99%', icon: Server },
  { id: 'workers', name: 'Background Workers', status: 'degraded', latency: '150ms', uptime: '98.50%', icon: Activity },
];

/**
 * SystemStatusModalComponent
 * Displays real‑time service health metrics and incident history.
 */
@Component({
  selector: 'app-system-status-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './system-status-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: contents;
    }
  `]
})
export class SystemStatusModalComponent {
  @Input({ required: true }) isOpen = false;
  @Output() onClose = new EventEmitter<void>();

  readonly services = SERVICES;

  // Icons used in the template
  readonly ActivityIcon = Activity;
  readonly XIcon = X;
  readonly HistoryIcon = History;
  readonly InfoIcon = Info;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly AlertCircleIcon = AlertCircle;
  readonly XCircleIcon = XCircle;
  readonly ClockIcon = Clock;

  /**
   * Closes the modal on Escape key press
   * @param event Keyboard event
   */
  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.isOpen) {
      this.onClose.emit();
    }
  }

  /**
   * Returns Tailwind classes for status indicator
   * @param status Service status
   */
  getStatusColor(status: Status): string {
    switch (status) {
      case 'operational': return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
      case 'degraded': return 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400 border-amber-200 dark:border-amber-800';
      case 'down': return 'text-rose-600 bg-rose-50 dark:bg-rose-900/20 dark:text-rose-400 border-rose-200 dark:border-rose-800';
      case 'maintenance': return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400 border-blue-200 dark:border-blue-800';
    }
  }

  /**
   * Returns Lucide icon based on status
   * @param status Service status
   */
  getStatusIcon(status: Status): any {
    switch (status) {
      case 'operational': return this.CheckCircle2Icon;
      case 'degraded': return this.AlertCircleIcon;
      case 'down': return this.XCircleIcon;
      case 'maintenance': return this.ClockIcon;
    }
  }

  /**
   * Returns human-readable label for status
   * @param status Service status
   */
  getStatusLabel(status: Status): string {
    switch (status) {
      case 'operational': return 'Operational';
      case 'degraded': return 'Degraded';
      case 'down': return 'Outage';
      case 'maintenance': return 'Maintenance';
    }
  }
}
