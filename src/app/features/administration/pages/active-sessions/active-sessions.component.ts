import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule, Monitor, Smartphone, Tablet, MapPin, Globe, Clock,
  LogOut, ShieldAlert, Zap, X, AlertTriangle
} from 'lucide-angular';
import { ActiveSessionsService } from './active-sessions.service';
import { ActiveSession } from '../../models/administration.model';

@Component({
  selector: 'app-active-sessions',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './active-sessions.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class ActiveSessionsComponent {
  private sessionsService = inject(ActiveSessionsService);

  readonly sessions = this.sessionsService.sessions;

  // Icons
  readonly MonitorIcon = Monitor;
  readonly SmartphoneIcon = Smartphone;
  readonly TabletIcon = Tablet;
  readonly MapPinIcon = MapPin;
  readonly GlobeIcon = Globe;
  readonly ClockIcon = Clock;
  readonly LogOutIcon = LogOut;
  readonly ShieldAlertIcon = ShieldAlert;
  readonly ZapIcon = Zap;
  readonly XIcon = X;
  readonly AlertTriangleIcon = AlertTriangle;

  getDeviceIcon(deviceType: string): any {
    switch (deviceType) {
      case 'desktop': return this.MonitorIcon;
      case 'mobile': return this.SmartphoneIcon;
      case 'tablet': return this.TabletIcon;
      default: return this.MonitorIcon;
    }
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'idle': return 'bg-amber-500';
      case 'inactive': return 'bg-red-500';
      default: return 'bg-muted-foreground';
    }
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800';
      case 'idle': return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800';
      case 'inactive': return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  }

  getActiveSessions(): ActiveSession[] {
    return this.sessions().filter(s => s.status === 'active');
  }

  getIdleSessions(): ActiveSession[] {
    return this.sessions().filter(s => s.status === 'idle');
  }

  revokeSession(sessionId: string): void {
    this.sessionsService.revokeSession(sessionId);
  }

  revokeAllOthers(): void {
    this.sessionsService.revokeAllExceptCurrent();
  }
}
