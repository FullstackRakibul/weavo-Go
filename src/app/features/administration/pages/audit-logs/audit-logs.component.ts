import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, FileText, Filter, Download, CheckCircle,
  XCircle, AlertTriangle, Clock, MapPin, Globe, ChevronDown, X
} from 'lucide-angular';
import { AuditLogsService } from './audit-logs.service';
import { AuditLog } from '../../models/administration.model';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './audit-logs.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class AuditLogsComponent {
  private auditService = inject(AuditLogsService);

  // State
  searchQuery = '';
  moduleFilter = 'All';
  statusFilter = 'All';
  readonly expandedLogId = signal<string | null>(null);

  // Data
  readonly logs = this.auditService.logs;
  readonly modules = this.auditService.modules;
  readonly statuses = this.auditService.statuses;

  // Icons
  readonly SearchIcon = Search;
  readonly FileTextIcon = FileText;
  readonly FilterIcon = Filter;
  readonly DownloadIcon = Download;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly ClockIcon = Clock;
  readonly MapPinIcon = MapPin;
  readonly GlobeIcon = Globe;
  readonly ChevronDownIcon = ChevronDown;
  readonly XIcon = X;

  filteredLogs(): AuditLog[] {
    let result = this.logs();
    const query = this.searchQuery.toLowerCase();

    if (query) {
      result = result.filter(log =>
        log.user.name.toLowerCase().includes(query) ||
        log.action.toLowerCase().includes(query) ||
        log.resource.toLowerCase().includes(query) ||
        log.details.toLowerCase().includes(query)
      );
    }

    if (this.moduleFilter !== 'All') {
      result = result.filter(log => log.module === this.moduleFilter);
    }

    if (this.statusFilter !== 'All') {
      result = result.filter(log => log.status === this.statusFilter);
    }

    return result;
  }

  toggleExpand(logId: string): void {
    this.expandedLogId.set(this.expandedLogId() === logId ? null : logId);
  }

  getStatusIcon(status: string): any {
    switch (status) {
      case 'success': return this.CheckCircleIcon;
      case 'failure': return this.XCircleIcon;
      case 'warning': return this.AlertTriangleIcon;
      default: return this.CheckCircleIcon;
    }
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'success': return 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800';
      case 'failure': return 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800';
      case 'warning': return 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800';
      default: return 'text-muted-foreground bg-muted border-border';
    }
  }

  getActionColor(action: string): string {
    const lower = action.toLowerCase();
    if (lower.includes('create')) return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    if (lower.includes('update')) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
    if (lower.includes('delete')) return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    if (lower.includes('export')) return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
    if (lower.includes('login')) return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
    return 'bg-muted text-muted-foreground';
  }
}
