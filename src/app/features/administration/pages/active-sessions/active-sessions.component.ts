import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, Smartphone, Laptop, Tablet, Ban,
  Clock, Globe, User, Activity
} from 'lucide-angular';
import { ActiveSessionsService } from './active-sessions.service';
import { ActiveSession } from '../../models/administration.model';

@Component({
  selector: 'app-active-sessions',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './active-sessions.component.html',
  styles: [`:host { display: block; height: 100%; }`]
})
export class ActiveSessionsComponent {
  private sessionsService = inject(ActiveSessionsService);

  searchQuery = '';
  readonly sessions = this.sessionsService.sessions;

  // Icons
  readonly SearchIcon = Search;
  readonly SmartphoneIcon = Smartphone;
  readonly LaptopIcon = Laptop;
  readonly TabletIcon = Tablet;
  readonly BanIcon = Ban;
  readonly ClockIcon = Clock;
  readonly GlobeIcon = Globe;
  readonly UserIcon = User;
  readonly ActivityIcon = Activity;

  getDeviceIcon(deviceType: string): any {
    switch (deviceType) {
      case 'mobile': return this.SmartphoneIcon;
      case 'tablet': return this.TabletIcon;
      default: return this.LaptopIcon;
    }
  }

  filteredSessions(): ActiveSession[] {
    const query = this.searchQuery.toLowerCase();
    let result = this.sessions();

    if (query) {
      result = result.filter(session =>
        session.user.name.toLowerCase().includes(query) ||
        session.user.email.toLowerCase().includes(query) ||
        session.ipAddress.includes(query)
      );
    }

    // Sort: Current > Active > Idle > Inactive
    return [...result].sort((a, b) => {
      if (a.isCurrent) return -1;
      if (b.isCurrent) return 1;
      const statusOrder: Record<string, number> = { active: 0, idle: 1, inactive: 2 };
      return (statusOrder[a.status] ?? 3) - (statusOrder[b.status] ?? 3);
    });
  }

  revokeSession(sessionId: string): void {
    this.sessionsService.revokeSession(sessionId);
  }
}
