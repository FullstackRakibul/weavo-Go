import { Component } from '@angular/core';
import { AppService } from '../../services/app.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent {
  profileOpen = false;
  notificationsOpen = false;
  tasksOpen = false;
  helpOpen = false;
  notificationCount = 99;

  constructor(public appService: AppService) {}

  toggleSidebar(): void {
    this.appService.toggleSidebar();
  }

  get sidebarCollapsed(): boolean {
    return this.appService.sidebarCollapsed;
  }

  toggleProfile(): void {
    this.profileOpen = !this.profileOpen;
    this.notificationsOpen = false;
    this.tasksOpen = false;
    this.helpOpen = false;
  }

  toggleNotifications(): void {
    this.notificationsOpen = !this.notificationsOpen;
    this.profileOpen = false;
    this.tasksOpen = false;
    this.helpOpen = false;
  }

  toggleTasks(): void {
    this.tasksOpen = !this.tasksOpen;
    this.profileOpen = false;
    this.notificationsOpen = false;
    this.helpOpen = false;
  }

  toggleHelp(): void {
    this.helpOpen = !this.helpOpen;
    this.profileOpen = false;
    this.notificationsOpen = false;
    this.tasksOpen = false;
  }

  openGlobalSearch(): void {
    // Dispatch event for global search modal
    window.dispatchEvent(new Event('openGlobalSearch'));
  }
}
