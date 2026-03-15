import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AppService } from '../../services/app.service';

export interface QuickAccessItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  module: string;
  count?: number;
}

export interface Module {
  id: string;
  label: string;
  icon: string;
  description: string;
}

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent implements OnInit {
  searchQuery = '';
  launcherOpen = false;
  launcherSearch = '';
  qaPage = 0;
  QA_PER_PAGE = 4;

  quickAccess: QuickAccessItem[] = [
    { id: 'qa-1', label: 'Dashboard', icon: 'layout-dashboard', path: '/', module: 'dashboard' },
    { id: 'qa-2', label: 'Production Orders', icon: 'clipboard-list', path: '/production/orders', module: 'production', count: 127 },
    { id: 'qa-3', label: 'Bundle Tracking', icon: 'package', path: '/production/bundles', module: 'production', count: 99 },
    { id: 'qa-4', label: 'Quality Inspection', icon: 'file-check', path: '/quality/inline', module: 'quality', count: 156 },
  ];

  modules: Module[] = [
    { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', description: 'Overview & KPIs' },
    { id: 'production', label: 'Production', icon: 'factory', description: 'Orders, lines & tracking' },
    { id: 'quality', label: 'Quality', icon: 'shield-check', description: 'Inspections & audits' },
    { id: 'inventory', label: 'Inventory', icon: 'warehouse', description: 'Stock & materials' },
    { id: 'hcm', label: 'Human Capital', icon: 'user-cog', description: 'People & workforce' },
  ];

  currentModule: Module = this.modules[0];

  constructor(
    private router: Router,
    private appService: AppService
  ) {}

  ngOnInit(): void {
    // Initialize
  }

  get qaPageItems(): QuickAccessItem[] {
    const start = this.qaPage * this.QA_PER_PAGE;
    const end = start + this.QA_PER_PAGE;
    return this.quickAccess.slice(start, end);
  }

  get qaTotalPages(): number {
    return Math.max(1, Math.ceil(this.quickAccess.length / this.QA_PER_PAGE));
  }

  setQaPage(page: number): void {
    this.qaPage = page;
  }

  removeQuickAccess(id: string): void {
    this.quickAccess = this.quickAccess.filter(item => item.id !== id);
  }

  navigateToPath(path: string): void {
    this.router.navigate([path]);
  }

  selectModule(module: Module): void {
    this.currentModule = module;
    this.launcherOpen = false;
    this.launcherSearch = '';
  }

  toggleLauncher(): void {
    this.launcherOpen = !this.launcherOpen;
    if (!this.launcherOpen) {
      this.launcherSearch = '';
    }
  }

  get filteredModules(): Module[] {
    if (!this.launcherSearch.trim()) {
      return this.modules;
    }
    const query = this.launcherSearch.toLowerCase();
    return this.modules.filter(m => 
      m.label.toLowerCase().includes(query) || 
      m.description.toLowerCase().includes(query)
    );
  }

  clearSearch(): void {
    this.searchQuery = '';
  }
}
