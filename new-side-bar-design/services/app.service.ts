import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AppService {
  sidebarCollapsed = false;

  constructor() {
    // Initialize sidebar state based on screen size
    if (typeof window !== 'undefined') {
      this.sidebarCollapsed = window.innerWidth < 768;
    }
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  collapseSidebar(): void {
    this.sidebarCollapsed = true;
  }

  expandSidebar(): void {
    this.sidebarCollapsed = false;
  }
}
