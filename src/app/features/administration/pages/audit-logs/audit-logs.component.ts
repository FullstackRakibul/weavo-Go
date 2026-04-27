import { Component, ChangeDetectionStrategy, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, FileText, Download, CheckCircle,
  XCircle, AlertTriangle, Monitor
} from 'lucide-angular';
import { AuditLogsService } from './audit-logs.service';
import { AuditLog } from '../../models/administration.model';
import { PageHeaderService } from '../../../../core/services/page-header.service';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './audit-logs.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class AuditLogsComponent implements OnInit, OnDestroy {
  private auditService = inject(AuditLogsService);
  private readonly pageHeader = inject(PageHeaderService);

  // State
  searchQuery = '';
  moduleFilter = 'All';

  // Data
  readonly logs = this.auditService.logs;
  readonly modules = this.auditService.modules;

  // Icons
  readonly SearchIcon = Search;
  readonly FileTextIcon = FileText;
  readonly DownloadIcon = Download;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly MonitorIcon = Monitor;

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

    return result;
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
      case 'success': return 'text-emerald-600 dark:text-emerald-400';
      case 'failure': return 'text-rose-600 dark:text-rose-400';
      case 'warning': return 'text-amber-600 dark:text-amber-400';
      default: return 'text-muted-foreground';
    }
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'success': return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800';
      case 'failure': return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800';
      case 'warning': return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  }

  // ── Page Header Registration ────────────────────────────────────
  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'Audit Logs',
      description: 'Track all system activity and security events',
      buttons: [
        {
          label: 'Export Logs',
          icon: this.DownloadIcon,
          variant: 'secondary',
          action: () => console.log('Export audit logs'),
        }
      ],
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }
}
