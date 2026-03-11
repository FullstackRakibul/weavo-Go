import { Component } from '@angular/core';
import { Router } from '@angular/router';

export interface Tab {
  id: string;
  title: string;
  path: string;
  icon: string;
  closeable: boolean;
}

@Component({
  selector: 'app-tab-bar',
  templateUrl: './tab-bar.component.html',
  styleUrls: ['./tab-bar.component.scss']
})
export class TabBarComponent {
  tabs: Tab[] = [
    { id: 'dashboard', title: 'Dashboard', path: '/', icon: 'home', closeable: false },
    { id: 'production-orders', title: 'Production Orders', path: '/production/orders', icon: 'clipboard', closeable: true },
    { id: 'quality-inline', title: 'Quality Inspection', path: '/quality/inline', icon: 'file-check', closeable: true },
  ];

  activeTabId = 'dashboard';

  constructor(private router: Router) {}

  selectTab(tab: Tab): void {
    this.activeTabId = tab.id;
    this.router.navigate([tab.path]);
  }

  closeTab(event: Event, tabId: string): void {
    event.stopPropagation();
    
    const index = this.tabs.findIndex(t => t.id === tabId);
    if (index === -1 || !this.tabs[index].closeable) return;

    this.tabs.splice(index, 1);

    // If closed tab was active, switch to last tab
    if (this.activeTabId === tabId) {
      const lastTab = this.tabs[this.tabs.length - 1];
      this.selectTab(lastTab);
    }
  }

  isActive(tabId: string): boolean {
    return this.activeTabId === tabId;
  }
}
